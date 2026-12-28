import { sql } from '@/lib/db'
import {
  createNotification,
  gmailErrorDedupeKey,
} from '@/lib/notifications'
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

async function alreadyImported(userId: string, externalId: string) {
  const expense = await sql`
    SELECT id FROM expenses
    WHERE user_id = ${userId} AND external_id = ${externalId}
    LIMIT 1
  `
  if (expense.rows[0]) return true
  const income = await sql`
    SELECT id FROM incomes
    WHERE user_id = ${userId} AND external_id = ${externalId}
    LIMIT 1
  `
  return Boolean(income.rows[0])
}

async function insertParsedMovement(
  connection: GmailConnection,
  externalId: string,
  parsed: NonNullable<ReturnType<typeof parseBankEmail>>,
) {
  const accountId = connection.defaultAccountId
  const categoryId = connection.defaultCategoryId
  if (accountId == null) throw new Error('Configura una cuenta por defecto para importar')

  const value = parsed.amount

  if (parsed.direction === 'expense') {
    if (categoryId == null) throw new Error('Configura una categoría por defecto para gastos')
    const description = parsed.description.slice(0, 100)
    await sql`
      INSERT INTO expenses (account_id, category_id, user_id, description, value, date_register, external_id)
      VALUES (
        ${accountId},
        ${categoryId},
        ${connection.userId},
        ${description},
        ${value},
        ${parsed.date},
        ${externalId}
      )
    `
    await sql`
      UPDATE accounts
      SET value = value - ${value}
      WHERE id = ${accountId} AND user_id = ${connection.userId}
    `
    return
  }

  const incomeType = parsed.description.slice(0, 50)
  await sql`
    INSERT INTO incomes (user_id, type_income, account_id, value, date, external_id)
    VALUES (
      ${connection.userId},
      ${incomeType},
      ${accountId},
      ${value},
      ${parsed.date},
      ${externalId}
    )
  `
  await sql`
    UPDATE accounts
    SET value = value + ${value}
    WHERE id = ${accountId} AND user_id = ${connection.userId}
  `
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
    // Keep email fresh if Google returns it
    try {
      const email = await fetchGmailProfileEmail(accessToken)
      if (email && email !== connection.gmailEmail) {
        connection.gmailEmail = email
      }
    } catch {
      // non-fatal
    }

    const messages = await fetchRecentMessages(accessToken)

    for (const message of messages) {
      try {
        if (await alreadyImported(userId, message.id)) {
          result.skipped += 1
          continue
        }

        const from = headerValue(message, 'From')
        const subject = headerValue(message, 'Subject')
        const body = extractMessageBody(message)
        const parsed = parseBankEmail({ from, subject, body })
        if (!parsed) {
          result.skipped += 1
          continue
        }

        if (parsed.direction === 'expense' && connection.defaultCategoryId == null) {
          result.failed += 1
          result.errors.push('Falta categoría por defecto para importar gastos')
          continue
        }

        await insertParsedMovement(connection, message.id, parsed)
        result.imported += 1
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
            ? 'Se importó 1 movimiento desde Gmail.'
            : `Se importaron ${result.imported} movimientos desde Gmail.`
        await createNotification({
          userId,
          type: 'gmail_sync',
          title: 'Gmail sincronizado',
          body: label,
          href: '/private/profile',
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
