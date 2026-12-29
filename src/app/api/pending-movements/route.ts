import { NextResponse } from 'next/server'
import { countPendingMovements, listPendingMovements } from '@/lib/pending-movements'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'
import { authMiddleware } from '../middleware/auth'
import { handleError } from '../utils/handleError'

export const GET = authMiddleware(async (request, session) => {
  const limited = checkRateLimit({
    key: `pending-movements:${session.user.id}`,
    ...RATE_LIMITS.pendingMovements,
  })
  if (limited) return limited

  try {
    const { searchParams } = new URL(request.url)
    if (searchParams.get('countOnly') === '1') {
      const count = await countPendingMovements(session.user.id)
      return NextResponse.json({ count })
    }
    const statusParam = searchParams.get('status')
    const status = statusParam === 'all' ? 'all' : 'pending'
    const items = await listPendingMovements(session.user.id, { status })
    return NextResponse.json({ items, count: items.length })
  } catch (error) {
    console.error('[pending-movements] GET failed', error)
    return handleError(error)
  }
})
