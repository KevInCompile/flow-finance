import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getSession } from '../../../../session'
import { fixedExpenseConfirmSchema, parseOrThrow } from '../../../../utils/validation'
import { confirmFixedExpenseRun } from '@/lib/fixed-expenses/service'

const idSchema = z.coerce.number().int().positive()

export async function POST(
  request: Request,
  context: { params: { id: string } },
) {
  const session = await getSession()
  const userId = session?.user?.id
  if (!session || !userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 401 })
  }

  const idParsed = idSchema.safeParse(context.params.id)
  if (!idParsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  }

  let amount: number | undefined
  const json = await request.json().catch(() => ({}))
  if (json && typeof json === 'object' && !Array.isArray(json)) {
    const body = json as Record<string, unknown>
    const { user_id: _a, userId: _b, ...safeBody } = body
    try {
      const parsed = parseOrThrow(fixedExpenseConfirmSchema, safeBody)
      amount = parsed.amount
    } catch {
      return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
    }
  }

  try {
    const result = await confirmFixedExpenseRun(idParsed.data, userId, amount)
    return NextResponse.json({ message: 'Run confirmed', result }, { status: 200 })
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'Not found') {
        return NextResponse.json({ error: 'Not found' }, { status: 404 })
      }
      if (error.message === 'Validation failed: grace_window_expired') {
        return NextResponse.json(
          { error: 'Validation failed: grace_window_expired' },
          { status: 409 },
        )
      }
      if (error.message.startsWith('Validation failed')) {
        return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
      }
      if (error.message === 'Account not found' || error.message === 'Category not found') {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
    }
    console.error('[fixed-expenses/confirm] POST failed', error)
    return NextResponse.json({ error: 'Failed to confirm run' }, { status: 500 })
  }
}
