import { NextResponse } from 'next/server'
import { assertCronAuth } from '@/lib/cron-auth'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'
import { processAllFixedExpenses } from '@/lib/fixed-expenses/processor'

export async function GET(request: Request) {
  const unauthorized = assertCronAuth(request)
  if (unauthorized) return unauthorized

  const limited = checkRateLimit({
    key: 'cron:fixed-expenses',
    ...RATE_LIMITS.cron,
  })
  if (limited) return limited

  try {
    const summary = await processAllFixedExpenses()
    return NextResponse.json({
      message: 'Fixed expenses cron completed',
      ...summary,
    })
  } catch (error) {
    console.error('[cron/fixed-expenses]', error)
    return NextResponse.json({ error: 'Cron failed' }, { status: 500 })
  }
}
