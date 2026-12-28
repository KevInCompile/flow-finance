import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextResponse } from 'next/server'
import { resetRateLimitStore } from '@/lib/rate-limit'

const assertCronAuthMock = vi.fn()
const processAllMock = vi.fn()

vi.mock('@/lib/cron-auth', () => ({
  assertCronAuth: (...args: unknown[]) => assertCronAuthMock(...args),
}))

vi.mock('@/lib/fixed-expenses/processor', () => ({
  processAllFixedExpenses: (...args: unknown[]) => processAllMock(...args),
}))

import { GET } from './route'

describe('cron fixed-expenses route', () => {
  beforeEach(() => {
    assertCronAuthMock.mockReset()
    processAllMock.mockReset()
    resetRateLimitStore()
    assertCronAuthMock.mockReturnValue(null)
    processAllMock.mockResolvedValue({ users: 2, processed: 3, reminders: 1, expired: 0 })
  })

  it('returns aggregate counts without user ids', async () => {
    const response = await GET(
      new Request('http://localhost/api/cron/fixed-expenses', {
        headers: { authorization: 'Bearer secret' },
      }),
    )
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      message: 'Fixed expenses cron completed',
      users: 2,
      processed: 3,
      reminders: 1,
      expired: 0,
    })
  })

  it('rate limits repeated cron calls with 429 Retry-After', async () => {
    for (let i = 0; i < 5; i++) {
      const ok = await GET(new Request('http://localhost/api/cron/fixed-expenses'))
      expect(ok.status).toBe(200)
    }
    const limited = await GET(new Request('http://localhost/api/cron/fixed-expenses'))
    expect(limited.status).toBe(429)
    expect(limited.headers.get('Retry-After')).toBeTruthy()
  })

  it('short-circuits when cron auth fails', async () => {
    assertCronAuthMock.mockReturnValue(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }))
    const response = await GET(new Request('http://localhost/api/cron/fixed-expenses'))
    expect(response.status).toBe(401)
    expect(processAllMock).not.toHaveBeenCalled()
  })
})
