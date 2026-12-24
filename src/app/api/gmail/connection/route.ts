import { NextResponse } from 'next/server'
import { authMiddleware } from '../../middleware/auth'
import {
  deleteGmailConnection,
  getGmailConnection,
  getGmailConnectionPublic,
  updateGmailSettings,
} from '@/lib/gmail/connections'
import { revokeGoogleToken } from '@/lib/gmail/oauth'

export const GET = authMiddleware(async (_request, session) => {
  if (!session.user?.id) return NextResponse.json({ error: 'Forbidden' }, { status: 401 })
  try {
    const connection = await getGmailConnectionPublic(session.user.id)
    return NextResponse.json(connection)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo leer la conexión'
    return NextResponse.json({ error: message }, { status: 500 })
  }
})

export const PATCH = authMiddleware(async (request, session) => {
  if (!session.user?.id) return NextResponse.json({ error: 'Forbidden' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const defaultAccountId =
    body?.defaultAccountId === null || body?.defaultAccountId === ''
      ? null
      : body?.defaultAccountId != null
        ? Number(body.defaultAccountId)
        : undefined
  const defaultCategoryId =
    body?.defaultCategoryId === null || body?.defaultCategoryId === ''
      ? null
      : body?.defaultCategoryId != null
        ? Number(body.defaultCategoryId)
        : undefined
  const enabled = typeof body?.enabled === 'boolean' ? body.enabled : undefined

  if (defaultAccountId !== undefined && defaultAccountId !== null && !Number.isFinite(defaultAccountId)) {
    return NextResponse.json({ error: 'Cuenta inválida' }, { status: 400 })
  }
  if (
    defaultCategoryId !== undefined &&
    defaultCategoryId !== null &&
    !Number.isFinite(defaultCategoryId)
  ) {
    return NextResponse.json({ error: 'Categoría inválida' }, { status: 400 })
  }

  try {
    await updateGmailSettings(session.user.id, {
      defaultAccountId,
      defaultCategoryId,
      enabled,
    })
    const connection = await getGmailConnectionPublic(session.user.id)
    return NextResponse.json(connection)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo guardar'
    return NextResponse.json({ error: message }, { status: 400 })
  }
})

export const DELETE = authMiddleware(async (_request, session) => {
  if (!session.user?.id) return NextResponse.json({ error: 'Forbidden' }, { status: 401 })
  try {
    const connection = await getGmailConnection(session.user.id)
    if (connection) {
      await revokeGoogleToken(connection.accessToken)
      if (connection.refreshToken) await revokeGoogleToken(connection.refreshToken)
      await deleteGmailConnection(session.user.id)
    }
    return NextResponse.json({ connected: false })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo desconectar'
    return NextResponse.json({ error: message }, { status: 500 })
  }
})
