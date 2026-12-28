import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getSession } from '../../session'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'
import { setNotificationRead } from '@/lib/notifications'

const bodySchema = z.object({
  read: z.boolean(),
})

const idSchema = z.coerce.number().int().positive()

export async function PATCH(
  request: Request,
  context: { params: { id: string } },
) {
  const session = await getSession()
  const userId = session?.user?.id
  if (!session || !userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 401 })
  }

  const limited = checkRateLimit({
    key: `notifications:${userId}`,
    ...RATE_LIMITS.notifications,
  })
  if (limited) return limited

  const idParsed = idSchema.safeParse(context.params.id)
  if (!idParsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  }

  const json = await request.json().catch(() => null)
  const bodyParsed = bodySchema.safeParse(json)
  if (!bodyParsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  }

  try {
    const row = await setNotificationRead(userId, idParsed.data, bodyParsed.data.read)
    if (!row) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }
    return NextResponse.json(row)
  } catch (error) {
    console.error('[notifications] PATCH failed', error)
    return NextResponse.json(
      { error: 'Error interno al procesar notificaciones' },
      { status: 500 },
    )
  }
}
