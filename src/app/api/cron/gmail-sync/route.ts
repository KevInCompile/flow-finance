import { NextResponse } from 'next/server'
import { assertCronAuth } from '@/lib/cron-auth'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'
import { syncAllEnabledGmailUsers } from '@/lib/gmail/sync'

export async function GET(request: Request) {
  const unauthorized = assertCronAuth(request)
  if (unauthorized) return unauthorized

  const limited = checkRateLimit({
    key: 'cron:gmail-sync',
    ...RATE_LIMITS.cron,
  })
  if (limited) return limited

  try {
    const summary = await syncAllEnabledGmailUsers()
    return NextResponse.json({
      message: 'Gmail sync cron completed',
      ...summary,
    })
  } catch (error) {
    console.error('[cron/gmail-sync]', error)
    return NextResponse.json({ error: 'Cron failed' }, { status: 500 })
  }
}
