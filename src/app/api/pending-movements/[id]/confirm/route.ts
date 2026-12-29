import { NextResponse } from 'next/server'
import { z } from 'zod'
import { confirmPendingMovement } from '@/lib/pending-movements'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'
import { getSession } from '../../../session'
import { parseOrThrow, pendingMovementConfirmSchema } from '../../../utils/validation'

const idSchema = z.coerce.number().int().positive()

const NO_STORE = {
  'Cache-Control': 'no-store, private',
}

export async function POST(
  request: Request,
  context: { params: { id: string } },
) {
  const session = await getSession()
  const userId = session?.user?.id
  if (!session || !userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 401, headers: NO_STORE })
  }

  const limited = checkRateLimit({
    key: `pending-movements:${userId}`,
    ...RATE_LIMITS.pendingMovements,
  })
  if (limited) {
    limited.headers.set('Cache-Control', 'no-store, private')
    return limited
  }

  const idParsed = idSchema.safeParse(context.params.id)
  if (!idParsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400, headers: NO_STORE })
  }

  const rawBody = await request.text()
  let patch: {
    amount?: number
    description?: string
    movementDate?: string
    accountId?: number
    categoryId?: number | null
    merchant?: string | null
    acceptPossibleDuplicate?: boolean
  } = {}

  if (rawBody.trim()) {
    let json: unknown
    try {
      json = JSON.parse(rawBody)
    } catch {
      return NextResponse.json({ error: 'Validation failed' }, { status: 400, headers: NO_STORE })
    }
    if (!json || typeof json !== 'object' || Array.isArray(json)) {
      return NextResponse.json({ error: 'Validation failed' }, { status: 400, headers: NO_STORE })
    }
    const body = json as Record<string, unknown>
    const { user_id: _a, userId: _b, ...safeBody } = body
    try {
      patch = parseOrThrow(pendingMovementConfirmSchema, safeBody)
    } catch {
      return NextResponse.json({ error: 'Validation failed' }, { status: 400, headers: NO_STORE })
    }
  }

  try {
    const item = await confirmPendingMovement(idParsed.data, userId, patch)
    return NextResponse.json({ item }, { headers: NO_STORE })
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'Not found') {
        return NextResponse.json({ error: 'Not found' }, { status: 404, headers: NO_STORE })
      }
      if (error.message === 'already_resolved') {
        return NextResponse.json({ error: 'already_resolved' }, { status: 409, headers: NO_STORE })
      }
      if (error.message === 'Validation failed: possible_duplicate') {
        return NextResponse.json(
          { error: 'possible_duplicate' },
          { status: 409, headers: NO_STORE },
        )
      }
      if (
        error.message === 'Account not found' ||
        error.message === 'Category not found' ||
        error.message.startsWith('Validation failed')
      ) {
        return NextResponse.json({ error: error.message }, { status: 400, headers: NO_STORE })
      }
    }
    console.error('[pending-movements/confirm] POST failed', error)
    return NextResponse.json(
      { error: 'Failed to confirm movement' },
      { status: 500, headers: NO_STORE },
    )
  }
}
