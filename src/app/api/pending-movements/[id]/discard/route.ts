import { NextResponse } from 'next/server'
import { z } from 'zod'
import { discardPendingMovement } from '@/lib/pending-movements'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'
import { getSession } from '../../../session'

const idSchema = z.coerce.number().int().positive()

export async function POST(
  _request: Request,
  context: { params: { id: string } },
) {
  const session = await getSession()
  const userId = session?.user?.id
  if (!session || !userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 401 })
  }

  const limited = checkRateLimit({
    key: `pending-movements:${userId}`,
    ...RATE_LIMITS.pendingMovements,
  })
  if (limited) return limited

  const idParsed = idSchema.safeParse(context.params.id)
  if (!idParsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  }

  try {
    const item = await discardPendingMovement(idParsed.data, userId)
    return NextResponse.json({ item })
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'Not found') {
        return NextResponse.json({ error: 'Not found' }, { status: 404 })
      }
      if (error.message === 'already_resolved') {
        return NextResponse.json({ error: 'already_resolved' }, { status: 409 })
      }
      if (error.message.startsWith('Validation failed')) {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
    }
    console.error('[pending-movements/discard] POST failed', error)
    return NextResponse.json({ error: 'Failed to discard movement' }, { status: 500 })
  }
}
