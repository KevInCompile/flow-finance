import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextResponse } from 'next/server'
import { resetRateLimitStore } from '@/lib/rate-limit'

const assertCronAuthMock = vi.fn()
const syncAllEnabledGmailUsersMock = vi.fn()

vi.mock('@/lib/cron-auth', () => ({
  assertCronAuth: (...args: unknown[]) => assertCronAuthMock(...args),
}))

vi.mock('@/lib/gmail/sync', () => ({
  syncAllEnabledGmailUsers: (...args: unknown[]) => syncAllEnabledGmailUsersMock(...args),
}))

import { GET } from './route'

describe('cron gmail-sync route', () => {
  beforeEach(() => {
    assertCronAuthMock.mockReset()
    syncAllEnabledGmailUsersMock.mockReset()
    resetRateLimitStore()
    assertCronAuthMock.mockReturnValue(null)
    syncAllEnabledGmailUsersMock.mockResolvedValue({ total: 2, synced: 2, failed: 0 })
  })

  it('returns aggregate counts without user ids', async () => {
    const response = await GET(
      new Request('http://localhost/api/cron/gmail-sync', {
        headers: { authorization: 'Bearer secret' },
      }),
    )
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      message: 'Gmail sync cron completed',
      total: 2,
      synced: 2,
      failed: 0,
    })
  })

  it('rate limits repeated cron calls with 429 Retry-After', async () => {
    for (let i = 0; i < 5; i++) {
      const ok = await GET(new Request('http://localhost/api/cron/gmail-sync'))
      expect(ok.status).toBe(200)
    }
    const limited = await GET(new Request('http://localhost/api/cron/gmail-sync'))
    expect(limited.status).toBe(429)
    expect(limited.headers.get('Retry-After')).toBeTruthy()
  })

  it('short-circuits when cron auth fails', async () => {
    assertCronAuthMock.mockReturnValue(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }))
    const response = await GET(new Request('http://localhost/api/cron/gmail-sync'))
    expect(response.status).toBe(401)
    expect(syncAllEnabledGmailUsersMock).not.toHaveBeenCalled()
  })
})
