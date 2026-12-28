import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authMiddleware } from '../middleware/auth'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'
import {
  listNotifications,
  materializeUpcomingDebtNotifications,
} from '@/lib/notifications'

const querySchema = z.object({
  unreadOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value === 'true'),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
})

function notificationsRateLimit(userId: string) {
  return checkRateLimit({
    key: `notifications:${userId}`,
    ...RATE_LIMITS.notifications,
  })
}

export const GET = authMiddleware(async (request, session) => {
  const limited = notificationsRateLimit(session.user.id)
  if (limited) return limited

  const { searchParams } = new URL(request.url)
  const parsed = querySchema.safeParse({
    unreadOnly: searchParams.get('unreadOnly') ?? undefined,
    limit: searchParams.get('limit') ?? undefined,
  })

  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  }

  await materializeUpcomingDebtNotifications(session.user.id).catch(() => undefined)

  try {
    const data = await listNotifications(session.user.id, {
      unreadOnly: parsed.data.unreadOnly,
      limit: parsed.data.limit,
    })
    return NextResponse.json(data)
  } catch (error) {
    console.error('[notifications] GET failed', error)
    return NextResponse.json(
      { error: 'Error interno al procesar notificaciones' },
      { status: 500 },
    )
  }
})
