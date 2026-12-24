import { NextResponse } from 'next/server'
import { authMiddleware } from '../../middleware/auth'
import {
  buildGmailAuthUrl,
  createOAuthState,
  STATE_COOKIE,
  stateCookieOptions,
} from '@/lib/gmail/oauth'

export const GET = authMiddleware(async (request) => {
  try {
    const url = new URL(request.url)
    const state = createOAuthState()
    const authUrl = buildGmailAuthUrl(url.origin, state)
    const response = NextResponse.redirect(authUrl)
    response.cookies.set(STATE_COOKIE, state, stateCookieOptions(url.protocol === 'https:'))
    return response
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo iniciar la conexión'
    return NextResponse.json({ error: message }, { status: 500 })
  }
})
