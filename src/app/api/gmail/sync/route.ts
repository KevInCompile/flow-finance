import { NextResponse } from 'next/server'
import { authMiddleware } from '../../middleware/auth'
import { syncGmailForUser } from '@/lib/gmail/sync'

export const POST = authMiddleware(async (_request, session) => {
  if (!session.user?.id) return NextResponse.json({ error: 'Forbidden' }, { status: 401 })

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
