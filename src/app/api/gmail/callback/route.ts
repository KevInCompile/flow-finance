import { NextResponse } from 'next/server'
import { getSession } from '../../session'
import { upsertGmailTokens } from '@/lib/gmail/connections'
import {
  exchangeCodeForTokens,
  fetchGmailProfileEmail,
  STATE_COOKIE,
  tokenExpiryFromExpiresIn,
} from '@/lib/gmail/oauth'

function settingsRedirect(origin: string, params: Record<string, string>) {
  const url = new URL('/private/settings', origin)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  return url
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const origin = url.origin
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
  const stateCookie = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${STATE_COOKIE}=`))
    ?.slice(STATE_COOKIE.length + 1)

  if (!code || !state || !stateCookie || stateCookie !== state) {
    return clearState(
      NextResponse.redirect(settingsRedirect(origin, { gmail: 'error', reason: 'invalid_state' })),
    )
  }

  try {
    const tokens = await exchangeCodeForTokens(origin, code)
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
    const reason = error instanceof Error ? error.message.slice(0, 80) : 'callback_failed'
    return clearState(
      NextResponse.redirect(settingsRedirect(origin, { gmail: 'error', reason })),
    )
  }
}
