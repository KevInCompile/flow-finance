import { NextResponse } from 'next/server'
import { authMiddleware } from '../../middleware/auth'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'
import { markAllNotificationsRead } from '@/lib/notifications'

export const POST = authMiddleware(async (_request, session) => {
  const limited = checkRateLimit({
    key: `notifications:${session.user.id}`,
    ...RATE_LIMITS.notifications,
  })
  if (limited) return limited

  try {
    const updatedCount = await markAllNotificationsRead(session.user.id)
    return NextResponse.json({ updatedCount })
  } catch (error) {
    console.error('[notifications] read-all failed', error)
    return NextResponse.json(
      { error: 'Error interno al procesar notificaciones' },
      { status: 500 },
    )
  }
})
