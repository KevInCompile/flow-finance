import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getSession } from '../../../../session'
import { skipFixedExpenseRun } from '@/lib/fixed-expenses/service'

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

  const idParsed = idSchema.safeParse(context.params.id)
  if (!idParsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  }

  try {
    const result = await skipFixedExpenseRun(idParsed.data, userId)
    return NextResponse.json({ message: 'Run skipped', result }, { status: 200 })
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
    }
    console.error('[fixed-expenses/skip] POST failed', error)
    return NextResponse.json({ error: 'Failed to skip run' }, { status: 500 })
  }
}
