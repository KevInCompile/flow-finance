import { NextResponse } from 'next/server'
import { authMiddleware } from '../../middleware/auth'
import { listFixedExpenseRuns } from '@/lib/fixed-expenses/service'

export const GET = authMiddleware(async (request, session) => {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || undefined
    const limitRaw = searchParams.get('limit')
    let limit: number | undefined
    if (limitRaw != null && limitRaw !== '') {
      const parsed = Number(limitRaw)
      if (!Number.isInteger(parsed) || parsed < 1) {
        return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
      }
      limit = parsed
    }

    if (
      status &&
      !['charged', 'pending', 'skipped', 'missed', 'failed'].includes(status)
    ) {
      return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
    }

    const result = await listFixedExpenseRuns(session.user.id, { status, limit })
    return NextResponse.json({ result }, { status: 200 })
  } catch (error) {
    console.error('[fixed-expenses/runs] GET failed', error)
    return NextResponse.json({ error: 'Failed to list runs' }, { status: 500 })
  }
})
