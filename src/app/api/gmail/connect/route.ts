import { NextResponse } from 'next/server'
import { authMiddleware } from '../../middleware/auth'
import {
  buildGmailAuthUrl,
  createOAuthState,
  STATE_COOKIE,
  stateCookieOptions,
  trustedAppOrigin,
} from '@/lib/gmail/oauth'
import { handleError } from '../../utils/handleError'

export const GET = authMiddleware(async (_request, session) => {
  try {
    const userId = session.user?.id
    if (!userId) return handleError('Unauthorized', 401)

    const origin = trustedAppOrigin()
    const state = createOAuthState(userId)
    const authUrl = buildGmailAuthUrl(state, origin)
    const response = NextResponse.redirect(authUrl)
    response.cookies.set(
      STATE_COOKIE,
      state,
      stateCookieOptions(origin.startsWith('https:')),
    )
    return response
  } catch (error) {
    console.error('[gmail/connect]', error)
    return NextResponse.json({ error: 'No se pudo iniciar la conexión' }, { status: 500 })
  }
})
