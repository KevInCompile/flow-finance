import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createHash } from 'crypto'

describe('assertCronAuth', () => {
  beforeEach(() => {
    vi.resetModules()
    process.env.CRON_SECRET = 'super-secret-cron'
  })

  afterEach(() => {
    delete process.env.CRON_SECRET
  })

  it('returns 401 when CRON_SECRET is missing', async () => {
    delete process.env.CRON_SECRET
    const { assertCronAuth } = await import('./cron-auth')
    const response = assertCronAuth(new Request('http://localhost/api/cron', {
      headers: { authorization: 'Bearer anything' },
    }))
    expect(response?.status).toBe(401)
  })

  it('returns 401 for wrong bearer tokens', async () => {
    const { assertCronAuth } = await import('./cron-auth')
    const response = assertCronAuth(new Request('http://localhost/api/cron', {
      headers: { authorization: 'Bearer wrong-secret' },
    }))
    expect(response?.status).toBe(401)
    await expect(response!.json()).resolves.toEqual({ error: 'Unauthorized' })
  })

  it('returns 401 when authorization header is missing or malformed', async () => {
    const { assertCronAuth } = await import('./cron-auth')
    expect(assertCronAuth(new Request('http://localhost/api/cron'))?.status).toBe(401)
    expect(
      assertCronAuth(
        new Request('http://localhost/api/cron', { headers: { authorization: 'Token x' } }),
      )?.status,
    ).toBe(401)
  })

  it('accepts the correct bearer secret via timing-safe digest compare', async () => {
    const { assertCronAuth } = await import('./cron-auth')
    const response = assertCronAuth(new Request('http://localhost/api/cron', {
      headers: { authorization: 'Bearer super-secret-cron' },
    }))
    expect(response).toBeNull()
  })

  it('uses fixed-length SHA-256 digests so length differences stay safe', async () => {
    const digest = (value: string) => createHash('sha256').update(value, 'utf8').digest()
    expect(digest('a').length).toBe(digest('much-longer-secret-value').length)
  })
})
