import { NextResponse } from 'next/server'
import { bogotaDateFromInstant } from '@/lib/gmail/parser/date'
import { notifyShortcutPendingMovement } from '@/lib/notifications'
import {
  authenticatePersonalApiToken,
  countPendingMovements,
  MAX_PENDING_PER_USER,
  parseWalletCopAmountText,
  resolveShortcutAccountId,
  stagePendingMovement,
} from '@/lib/pending-movements'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/request-ip'
import {
  parseOrThrow,
  pendingAmountSchema,
  shortcutIngestSchema,
} from '../../utils/validation'

const MAX_BODY_BYTES = 8_192

export async function POST(request: Request) {
  const ip = getClientIp(request)
  const ipLimited = checkRateLimit({
    key: `shortcut-ingest-ip:${ip}`,
    ...RATE_LIMITS.shortcutIngestIp,
  })
  if (ipLimited) return ipLimited

  const auth = await authenticatePersonalApiToken(request.headers.get('authorization'))
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const limited = checkRateLimit({
    key: `shortcut-ingest:${auth.userId}`,
    ...RATE_LIMITS.shortcutIngest,
  })
  if (limited) return limited

  const contentLength = Number(request.headers.get('content-length') || 0)
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  }

  const rawBody = await request.text()
  if (rawBody.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  }

  let json: unknown
  try {
    json = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  }
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  }

  let parsed
  try {
    parsed = parseOrThrow(shortcutIngestSchema, json)
  } catch {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  }

  let amount: number | null = null
  if (typeof parsed.amount === 'number') {
    if (parsed.amount < 0) {
      return NextResponse.json({ error: 'Validation failed: invalid amount' }, { status: 400 })
    }
    amount = parsed.amount
  } else {
    amount = parseWalletCopAmountText(String(parsed.amount))
  }
  const amountParsed = pendingAmountSchema.safeParse(amount)
  if (!amountParsed.success) {
    return NextResponse.json({ error: 'Validation failed: invalid amount' }, { status: 400 })
  }

  const movementDate =
    parsed.date && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)
      ? parsed.date
      : bogotaDateFromInstant(new Date())

  try {
    const pendingCount = await countPendingMovements(auth.userId)
    if (pendingCount >= MAX_PENDING_PER_USER) {
      return NextResponse.json(
        { error: 'Too many pending movements', reason: 'pending_limit' },
        { status: 429 },
      )
    }

    const cardHint = parsed.card ? String(parsed.card).trim().slice(0, 32) : null
    const merchant = parsed.merchant.trim().slice(0, 100)
    const accountId = await resolveShortcutAccountId(auth.userId, cardHint)

    const staged = await stagePendingMovement({
      userId: auth.userId,
      direction: 'expense',
      amount: amountParsed.data,
      description: merchant,
      merchant,
      movementDate,
      accountId,
      source: 'shortcut',
      externalId: null,
      cardHint,
    })

    if (staged.kind === 'skipped') {
      if (staged.reason === 'pending_limit') {
        return NextResponse.json(
          { error: 'Too many pending movements', reason: 'pending_limit' },
          { status: 429 },
        )
      }
      return NextResponse.json(
        { message: 'skipped', reason: staged.reason },
        { status: 200 },
      )
    }

    await notifyShortcutPendingMovement({
      userId: auth.userId,
      movementId: staged.row.id,
      merchant: staged.row.merchant ?? merchant,
      amount: Number(staged.row.amount),
    })

    return NextResponse.json(
      {
        message: staged.kind === 'duplicate_flagged' ? 'possible_duplicate' : 'pending',
        item: {
          id: staged.row.id,
          amount: Number(staged.row.amount),
          merchant: staged.row.merchant,
          movementDate: staged.row.movement_date,
          status: staged.row.status,
          possibleDuplicateOf: staged.row.possible_duplicate_of,
        },
      },
      { status: 201 },
    )
  } catch (error) {
    console.error('[ingest/shortcut] POST failed', error)
    return NextResponse.json({ error: 'Failed to ingest' }, { status: 500 })
  }
}
