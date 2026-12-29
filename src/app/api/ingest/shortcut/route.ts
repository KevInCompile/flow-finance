import { NextResponse } from 'next/server'
import { bogotaDateFromInstant } from '@/lib/gmail/parser/date'
import { parseColombianAmount } from '@/lib/gmail/parser/amount'
import {
  authenticatePersonalApiToken,
  stagePendingMovement,
} from '@/lib/pending-movements'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'
import { sql } from '@/lib/db'
import { parseOrThrow, shortcutIngestSchema } from '../../utils/validation'

export async function POST(request: Request) {
  const auth = await authenticatePersonalApiToken(request.headers.get('authorization'))
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const limited = checkRateLimit({
    key: `shortcut-ingest:${auth.userId}`,
    ...RATE_LIMITS.shortcutIngest,
  })
  if (limited) return limited

  const json = await request.json().catch(() => null)
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  }

  let parsed
  try {
    parsed = parseOrThrow(shortcutIngestSchema, json)
  } catch {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  }

  const amount =
    typeof parsed.amount === 'number'
      ? parsed.amount
      : parseColombianAmount(String(parsed.amount))
  if (amount == null || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: 'Validation failed: invalid amount' }, { status: 400 })
  }

  const movementDate =
    parsed.date && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)
      ? parsed.date
      : bogotaDateFromInstant(new Date())

  const accounts = await sql`
    SELECT id FROM accounts
    WHERE user_id = ${auth.userId}
    ORDER BY id ASC
    LIMIT 1
  `
  const accountId = accounts.rows[0] ? Number(accounts.rows[0].id) : null

  const cardHint = parsed.card ? String(parsed.card).trim().slice(0, 32) : null
  const merchant = parsed.merchant.trim().slice(0, 100)

  try {
    const staged = await stagePendingMovement({
      userId: auth.userId,
      direction: 'expense',
      amount,
      description: merchant,
      merchant,
      movementDate,
      accountId,
      source: 'shortcut',
      externalId: null,
      cardHint,
    })

    if (staged.kind === 'skipped') {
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
