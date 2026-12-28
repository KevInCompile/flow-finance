import { NextResponse } from 'next/server'
import { authMiddleware } from '../../middleware/auth'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'
import { processFixedExpensesForUser } from '@/lib/fixed-expenses/processor'

export const POST = authMiddleware(async (_request, session) => {
  const limited = checkRateLimit({
    key: `fixed-expenses-process:${session.user.id}`,
    ...RATE_LIMITS.fixedExpensesProcess,
  })
  if (limited) return limited

  try {
    const result = await processFixedExpensesForUser(session.user.id)
    return NextResponse.json({
      message: 'Fixed expenses processed',
      result,
    })
  } catch (error) {
    console.error('[fixed-expenses/process]', error)
    return NextResponse.json({ error: 'Failed to process fixed expenses' }, { status: 500 })
  }
})
