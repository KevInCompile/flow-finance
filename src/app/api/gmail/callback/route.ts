import { NextResponse } from 'next/server'
import { getSession } from '../../session'
import { upsertGmailTokens } from '@/lib/gmail/connections'
import {
  exchangeCodeForTokens,
  fetchGmailProfileEmail,
  STATE_COOKIE,
  tokenExpiryFromExpiresIn,
  trustedAppOrigin,
  verifyOAuthState,
} from '@/lib/gmail/oauth'

function settingsRedirect(origin: string, params: Record<string, string>) {
  const url = new URL('/private/settings', origin)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  return url
}

export async function GET(request: Request) {
  let origin: string
  try {
    origin = trustedAppOrigin()
  } catch (error) {
    console.error('[gmail/callback] missing trusted origin', error)
    return NextResponse.json({ error: 'Misconfigured OAuth redirect' }, { status: 500 })
  }

  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const oauthError = url.searchParams.get('error')

  const clearState = (response: NextResponse) => {
    response.cookies.set(STATE_COOKIE, '', {
      httpOnly: true,
      path: '/',
      maxAge: 0,
    })
    return response
  }

  if (oauthError) {
    return clearState(
      NextResponse.redirect(settingsRedirect(origin, { gmail: 'error', reason: oauthError })),
    )
  }

  const session = await getSession()
  if (!session?.user?.id) {
    return clearState(NextResponse.redirect(new URL('/', origin)))
  }

  const cookieHeader = request.headers.get('cookie') || ''
  const rawStateCookie = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${STATE_COOKIE}=`))
    ?.slice(STATE_COOKIE.length + 1)
  const stateCookie = rawStateCookie ? decodeURIComponent(rawStateCookie) : undefined

  const stateValid =
    !!code &&
    !!state &&
    !!stateCookie &&
    stateCookie === state &&
    verifyOAuthState(state, session.user.id)

  if (!stateValid) {
    return clearState(
      NextResponse.redirect(settingsRedirect(origin, { gmail: 'error', reason: 'invalid_state' })),
    )
  }

  try {
    const tokens = await exchangeCodeForTokens(code!, origin)
    if (!tokens.refresh_token) {
      return clearState(
        NextResponse.redirect(
          settingsRedirect(origin, { gmail: 'error', reason: 'missing_refresh_token' }),
        ),
      )
    }

    const gmailEmail = await fetchGmailProfileEmail(tokens.access_token)
    await upsertGmailTokens({
      userId: session.user.id,
      gmailEmail,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      tokenExpiry: tokenExpiryFromExpiresIn(tokens.expires_in),
    })

    return clearState(NextResponse.redirect(settingsRedirect(origin, { gmail: 'connected' })))
  } catch (error) {
    console.error('[gmail/callback]', error)
    return clearState(
      NextResponse.redirect(settingsRedirect(origin, { gmail: 'error', reason: 'callback_failed' })),
    )
  }
}
