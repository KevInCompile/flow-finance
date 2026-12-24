import { randomBytes } from 'crypto'

const GMAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly'
const STATE_COOKIE = 'gmail_oauth_state'
const STATE_MAX_AGE = 60 * 10

export { GMAIL_SCOPE, STATE_COOKIE, STATE_MAX_AGE }

function requireGoogleCreds() {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    throw new Error('Faltan GOOGLE_CLIENT_ID o GOOGLE_CLIENT_SECRET')
  }
  return { clientId, clientSecret }
}

export function gmailRedirectUri(origin: string) {
  return `${origin.replace(/\/$/, '')}/api/gmail/callback`
}

export function createOAuthState() {
  return randomBytes(24).toString('hex')
}

export function buildGmailAuthUrl(origin: string, state: string) {
  const { clientId } = requireGoogleCreds()
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: gmailRedirectUri(origin),
    response_type: 'code',
    scope: GMAIL_SCOPE,
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
}

export type GoogleTokenResponse = {
  access_token: string
  refresh_token?: string
  expires_in?: number
  scope?: string
  token_type?: string
}

export async function exchangeCodeForTokens(origin: string, code: string): Promise<GoogleTokenResponse> {
  const { clientId, clientSecret } = requireGoogleCreds()
  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: gmailRedirectUri(origin),
    grant_type: 'authorization_code',
  })

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  const data = (await response.json()) as GoogleTokenResponse & { error?: string; error_description?: string }
  if (!response.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || 'No se pudo obtener el token de Gmail')
  }
  return data
}

export async function refreshAccessToken(refreshToken: string): Promise<GoogleTokenResponse> {
  const { clientId, clientSecret } = requireGoogleCreds()
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  })

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  const data = (await response.json()) as GoogleTokenResponse & { error?: string; error_description?: string }
  if (!response.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || 'No se pudo renovar el token de Gmail')
  }
  return data
}

export async function revokeGoogleToken(token: string) {
  try {
    await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })
  } catch {
    // Best-effort revoke; local delete still proceeds
  }
}

export async function fetchGmailProfileEmail(accessToken: string) {
  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  const data = (await response.json()) as { emailAddress?: string; error?: { message?: string } }
  if (!response.ok || !data.emailAddress) {
    throw new Error(data.error?.message || 'No se pudo leer el perfil de Gmail')
  }
  return data.emailAddress
}

export function tokenExpiryFromExpiresIn(expiresIn?: number) {
  if (!expiresIn || !Number.isFinite(expiresIn)) return null
  return new Date(Date.now() + expiresIn * 1000)
}

export function stateCookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure,
    path: '/',
    maxAge: STATE_MAX_AGE,
  }
}
