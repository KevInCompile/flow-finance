import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resetRateLimitStore, RATE_LIMITS } from '@/lib/rate-limit'

const getSessionMock = vi.fn()
const syncGmailForUserMock = vi.fn()

vi.mock('../../session', () => ({
  getSession: () => getSessionMock(),
}))

vi.mock('@/lib/gmail/sync', () => ({
  syncGmailForUser: (...args: unknown[]) => syncGmailForUserMock(...args),
}))

import { POST } from './route'

describe('gmail sync rate limiting', () => {
  beforeEach(() => {
    resetRateLimitStore()
    getSessionMock.mockReset()
    syncGmailForUserMock.mockReset()
    getSessionMock.mockResolvedValue({ user: { id: 'user-rate' } })
    syncGmailForUserMock.mockResolvedValue({ imported: 0, skipped: 0, failed: 0, errors: [] })
  })

  it('returns 429 after exceeding the sync limit', async () => {
    for (let i = 0; i < RATE_LIMITS.gmailSync.limit; i++) {
      const response = await POST(new Request('http://localhost/api/gmail/sync', { method: 'POST' }))
      expect(response.status).toBe(200)
    }
    const limited = await POST(new Request('http://localhost/api/gmail/sync', { method: 'POST' }))
    expect(limited.status).toBe(429)
    expect(limited.headers.get('Retry-After')).toBeTruthy()
    expect(syncGmailForUserMock).toHaveBeenCalledTimes(RATE_LIMITS.gmailSync.limit)
  })
})
