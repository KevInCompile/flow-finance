import { NextResponse } from 'next/server'
import { authMiddleware } from '../../middleware/auth'
import {
  buildGmailAuthUrl,
  createOAuthState,
  STATE_COOKIE,
  stateCookieOptions,
  trustedAppOrigin,
} from '@/lib/gmail/oauth'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'

export const GET = authMiddleware(async (_request, session) => {
  const limited = checkRateLimit({
    key: `gmail-connect:${session.user.id}`,
    ...RATE_LIMITS.gmailConnect,
  })
  if (limited) return limited

  try {
    const userId = session.user.id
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
