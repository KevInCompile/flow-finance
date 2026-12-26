import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('gmail oauth state signing', () => {
  beforeEach(() => {
    vi.resetModules()
    process.env.NEXTAUTH_SECRET = 'test-secret-for-hmac'
    process.env.NEXTAUTH_URL = 'https://app.example.com'
    delete process.env.APP_URL
  })

  afterEach(() => {
    delete process.env.NEXTAUTH_SECRET
    delete process.env.NEXTAUTH_URL
    delete process.env.APP_URL
  })

  it('creates a verifiable HMAC state bound to userId and expiry', async () => {
    const { createOAuthState, verifyOAuthState } = await import('./oauth')
    const state = createOAuthState('user-123')
    expect(verifyOAuthState(state, 'user-123')).toBe(true)
    expect(verifyOAuthState(state, 'other-user')).toBe(false)
  })

  it('rejects tampered signatures with timing-safe compare', async () => {
    const { createOAuthState, verifyOAuthState } = await import('./oauth')
    const state = createOAuthState('user-123')
    const parts = state.split('.')
    parts[3] = '0'.repeat(parts[3].length)
    expect(verifyOAuthState(parts.join('.'), 'user-123')).toBe(false)
  })

  it('rejects expired state', async () => {
    const { createOAuthState, verifyOAuthState } = await import('./oauth')
    vi.useFakeTimers()
    const state = createOAuthState('user-123')
    vi.advanceTimersByTime(11 * 60 * 1000)
    expect(verifyOAuthState(state, 'user-123')).toBe(false)
    vi.useRealTimers()
  })

  it('anchors redirect_uri to APP_URL / NEXTAUTH_URL', async () => {
    process.env.APP_URL = 'https://trusted.example.com/'
    const { gmailRedirectUri, trustedAppOrigin } = await import('./oauth')
    expect(trustedAppOrigin()).toBe('https://trusted.example.com')
    expect(gmailRedirectUri()).toBe('https://trusted.example.com/api/gmail/callback')
  })
})
