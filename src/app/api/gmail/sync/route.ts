import { NextResponse } from 'next/server'
import { authMiddleware } from '../../middleware/auth'
import { syncGmailForUser } from '@/lib/gmail/sync'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'

export const POST = authMiddleware(async (_request, session) => {
  const limited = checkRateLimit({
    key: `gmail-sync:${session.user.id}`,
    ...RATE_LIMITS.gmailSync,
  })
  if (limited) return limited

  try {
    const result = await syncGmailForUser(session.user.id)
    return NextResponse.json({
      message: 'Sincronización completada',
      result,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo sincronizar'
    return NextResponse.json({ error: message }, { status: 400 })
  }
})
