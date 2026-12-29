import { NextResponse } from 'next/server'
import { bogotaDateFromInstant } from '@/lib/gmail/parser/date'
import { parseColombianAmount } from '@/lib/gmail/parser/amount'
import {
  authenticatePersonalApiToken,
  countPendingMovements,
  MAX_PENDING_PER_USER,
  stagePendingMovement,
} from '@/lib/pending-movements'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/request-ip'
import { sql } from '@/lib/db'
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

  // Explicit policy: negative text/number amounts are rejected with 400.
  // parseColombianAmount (shared with Gmail) strips the sign and returns a positive
  // magnitude, so we detect leading "-" ourselves and do not change that helper.
  if (typeof parsed.amount === 'number' && parsed.amount < 0) {
    return NextResponse.json({ error: 'Validation failed: invalid amount' }, { status: 400 })
  }
  if (typeof parsed.amount === 'string') {
    const signedProbe = parsed.amount
      .replace(/[\u00A0\u202F\u2007]/g, ' ')
      .replace(/COP|USD|\$/gi, '')
      .replace(/\s/g, '')
    if (signedProbe.startsWith('-')) {
      return NextResponse.json({ error: 'Validation failed: invalid amount' }, { status: 400 })
    }
  }

  const amount =
    typeof parsed.amount === 'number'
      ? parsed.amount
      : parseColombianAmount(String(parsed.amount))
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

    const accounts = await sql`
      SELECT id FROM accounts
      WHERE user_id = ${auth.userId}
      ORDER BY id ASC
      LIMIT 1
    `
    const accountId = accounts.rows[0] ? Number(accounts.rows[0].id) : null

    const cardHint = parsed.card ? String(parsed.card).trim().slice(0, 32) : null
    const merchant = parsed.merchant.trim().slice(0, 100)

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
