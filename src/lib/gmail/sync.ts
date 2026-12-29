import {
  createNotification,
  gmailErrorDedupeKey,
} from '@/lib/notifications'
import {
  AI_CATEGORY_CALLS_PER_SYNC,
  stagePendingMovement,
} from '@/lib/pending-movements'
import {
  getGmailConnection,
  listEnabledGmailConnections,
  updateGmailAccessToken,
  updateGmailSyncResult,
  type GmailConnection,
} from './connections'
import { fetchGmailProfileEmail, refreshAccessToken, tokenExpiryFromExpiresIn } from './oauth'
import { parseBankEmail } from './parser'

const BANK_QUERY =
  '(from:davivienda OR from:nequi OR from:bancolombia OR subject:davivienda OR subject:nequi OR subject:bancolombia OR subject:Bre-B OR subject:"pago PSE" OR subject:compra OR subject:abono OR subject:transferencia)'

const MAX_MESSAGES = 50

export type SyncResult = {
  imported: number
  skipped: number
  failed: number
  errors: string[]
}

type GmailListResponse = {
  messages?: { id: string; threadId: string }[]
  error?: { message?: string }
}

type GmailMessage = {
  id: string
  internalDate?: string
  payload?: {
    headers?: { name: string; value: string }[]
    mimeType?: string
    body?: { data?: string }
    parts?: GmailMessagePart[]
  }
  error?: { message?: string }
}

type GmailMessagePart = {
  mimeType?: string
  filename?: string
  body?: { data?: string }
  parts?: GmailMessagePart[]
}

async function ensureFreshAccessToken(connection: GmailConnection): Promise<string> {
  const expiresSoon =
    connection.tokenExpiry != null && connection.tokenExpiry.getTime() <= Date.now() + 60_000

  if (!expiresSoon) return connection.accessToken

  const refreshed = await refreshAccessToken(connection.refreshToken)
  const expiry = tokenExpiryFromExpiresIn(refreshed.expires_in)
  await updateGmailAccessToken(connection.userId, refreshed.access_token, expiry)
  return refreshed.access_token
}

function headerValue(message: GmailMessage, name: string) {
  const headers = message.payload?.headers || []
  const found = headers.find((h) => h.name.toLowerCase() === name.toLowerCase())
  return found?.value || ''
}

function decodeBase64Url(data: string) {
  const normalized = data.replace(/-/g, '+').replace(/_/g, '/')
  return Buffer.from(normalized, 'base64').toString('utf8')
}

function collectBodies(part: GmailMessagePart | undefined, bags: { text: string[]; html: string[] }) {
  if (!part) return
  if (part.body?.data) {
    const decoded = decodeBase64Url(part.body.data)
    if ((part.mimeType || '').includes('text/html')) bags.html.push(decoded)
    else bags.text.push(decoded)
  }
  for (const child of part.parts || []) collectBodies(child, bags)
}

function extractMessageBody(message: GmailMessage) {
  const bags = { text: [] as string[], html: [] as string[] }
  collectBodies(message.payload, bags)
  if (bags.text.length) return bags.text.join('\n')
  if (bags.html.length) return bags.html.join('\n')
  return ''
}

async function fetchRecentMessages(accessToken: string) {
  const params = new URLSearchParams({
    q: BANK_QUERY,
    maxResults: String(MAX_MESSAGES),
  })
  const listResponse = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?${params}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )
  const listData = (await listResponse.json()) as GmailListResponse
  if (!listResponse.ok) {
    throw new Error(listData.error?.message || 'No se pudieron listar mensajes de Gmail')
  }

  const messages: GmailMessage[] = []
  for (const item of listData.messages || []) {
    const detailResponse = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${item.id}?format=full`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    )
    const detail = (await detailResponse.json()) as GmailMessage
    if (!detailResponse.ok) continue
    messages.push(detail)
  }
  return messages
}

export async function syncGmailForUser(userId: string): Promise<SyncResult> {
  const connection = await getGmailConnection(userId)
  if (!connection) throw new Error('No hay una cuenta de Gmail conectada')
  if (!connection.enabled) throw new Error('La sincronización de Gmail está desactivada')
  if (connection.defaultAccountId == null) {
    throw new Error('Elige una cuenta por defecto en Configuración antes de sincronizar')
  }

  const result: SyncResult = { imported: 0, skipped: 0, failed: 0, errors: [] }

  try {
    const accessToken = await ensureFreshAccessToken(connection)
    try {
      const email = await fetchGmailProfileEmail(accessToken)
      if (email && email !== connection.gmailEmail) {
        connection.gmailEmail = email
      }
    } catch {
      // non-fatal
    }

    const messages = await fetchRecentMessages(accessToken)
    const aiBudget = { remaining: AI_CATEGORY_CALLS_PER_SYNC }

    for (const message of messages) {
      try {
        const from = headerValue(message, 'From')
        const subject = headerValue(message, 'Subject')
        const body = extractMessageBody(message)
        const parsed = parseBankEmail({ from, subject, body })
        if (!parsed) {
          result.skipped += 1
          continue
        }

        const staged = await stagePendingMovement({
          userId,
          direction: parsed.direction,
          amount: parsed.amount,
          description: parsed.description.slice(0, 100),
          merchant: parsed.merchant,
          movementDate: parsed.date,
          accountId: connection.defaultAccountId,
          defaultCategoryId: connection.defaultCategoryId,
          source: 'gmail',
          externalId: message.id,
          aiBudget,
        })

        if (staged.kind === 'created' || staged.kind === 'duplicate_flagged') {
          result.imported += 1
        } else if (staged.kind === 'skipped' && staged.reason === 'pending_limit') {
          result.failed += 1
          if (result.errors.length < 5) {
            result.errors.push('Límite de movimientos pendientes alcanzado')
          }
        } else {
          result.skipped += 1
        }
      } catch (error) {
        result.failed += 1
        const messageText = error instanceof Error ? error.message : 'Error al importar mensaje'
        if (result.errors.length < 5) result.errors.push(messageText)
      }
    }

    const status =
      result.failed > 0 && result.imported === 0
        ? 'error'
        : result.failed > 0
          ? 'partial'
          : 'ok'
    await updateGmailSyncResult(
      userId,
      status,
      result.errors[0] ?? null,
    )

    if (result.imported >= 1) {
      try {
        const label =
          result.imported === 1
            ? 'Se detectó 1 movimiento desde Gmail. Revísalo en Por revisar.'
            : `Se detectaron ${result.imported} movimientos desde Gmail. Revísalos en Por revisar.`
        await createNotification({
          userId,
          type: 'gmail_sync',
          title: 'Movimientos por revisar',
          body: label,
          href: '/private/review',
        })
      } catch {}
    } else if (status === 'error') {
      try {
        await createNotification({
          userId,
          type: 'gmail_error',
          title: 'Error al sincronizar Gmail',
          body: 'No se pudo sincronizar Gmail. Revisa la conexión en Configuración.',
          href: '/private/settings',
          dedupeKey: gmailErrorDedupeKey(),
        })
      } catch {}
    }

    return result
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error de sincronización'
    console.error('[gmail/sync] sync failed', message)
    await updateGmailSyncResult(userId, 'error', message)
    try {
      await createNotification({
        userId,
        type: 'gmail_error',
        title: 'Error al sincronizar Gmail',
        body: 'No se pudo sincronizar Gmail. Revisa la conexión en Configuración.',
        href: '/private/settings',
        dedupeKey: gmailErrorDedupeKey(),
      })
    } catch {}
    throw error
  }
}

export async function syncAllEnabledGmailUsers() {
  const connections = await listEnabledGmailConnections()
  let synced = 0
  let failed = 0

  for (const connection of connections) {
    try {
      await syncGmailForUser(connection.userId)
      synced += 1
    } catch {
      failed += 1
    }
  }

  return {
    total: connections.length,
    synced,
    failed,
  }
}
