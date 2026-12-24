import { NextResponse } from 'next/server'
import { assertCronAuth } from '@/lib/cron-auth'
import { syncAllEnabledGmailUsers } from '@/lib/gmail/sync'

export async function GET(request: Request) {
  const unauthorized = assertCronAuth(request)
  if (unauthorized) return unauthorized

  try {
    const summary = await syncAllEnabledGmailUsers()
    return NextResponse.json({
      message: 'Gmail sync cron completed',
      ...summary,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Cron failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
