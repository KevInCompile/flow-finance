import { NextResponse } from 'next/server'
import { z } from 'zod'
import { updatePendingMovement } from '@/lib/pending-movements'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'
import { getSession } from '../../session'
import { handleError } from '../../utils/handleError'
import { parseOrThrow, pendingMovementUpdateSchema } from '../../utils/validation'

const idSchema = z.coerce.number().int().positive()

export async function PATCH(
  request: Request,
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
    const body = await request.json().catch(() => null)
    const patch = parseOrThrow(pendingMovementUpdateSchema, body)
    const item = await updatePendingMovement(idParsed.data, userId, patch)
    return NextResponse.json({ item })
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'Not found') {
        return NextResponse.json({ error: 'Not found' }, { status: 404 })
      }
      if (error.message === 'Account not found' || error.message === 'Category not found') {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
      if (error.message.startsWith('Validation failed')) {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
    }
    console.error('[pending-movements] PATCH failed', error)
    return handleError(error)
  }
}
