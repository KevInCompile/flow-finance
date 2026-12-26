import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resetRateLimitStore, RATE_LIMITS } from '@/lib/rate-limit'

const getSessionMock = vi.fn()
const getAiSettingsMock = vi.fn()
const completeTextMock = vi.fn()

vi.mock('../session', () => ({
  getSession: () => getSessionMock(),
}))

vi.mock('@/lib/ai/settings', () => ({
  getAiSettings: (...args: unknown[]) => getAiSettingsMock(...args),
}))

vi.mock('@/lib/ai/complete', () => ({
  completeText: (...args: unknown[]) => completeTextMock(...args),
}))

import { POST } from './route'

describe('chat route rate limiting', () => {
  beforeEach(() => {
    resetRateLimitStore()
    getSessionMock.mockReset()
    getAiSettingsMock.mockReset()
    completeTextMock.mockReset()
    getSessionMock.mockResolvedValue({ user: { id: 'chat-user' } })
    getAiSettingsMock.mockResolvedValue({
      provider: 'openai',
      model: 'gpt-4o-mini',
      baseUrl: null,
      apiKey: 'sk-test',
    })
    completeTextMock.mockResolvedValue('advice')
  })

  it('returns 429 after exceeding the AI route limit on /api/chat', async () => {
    const body = JSON.stringify({
      currency: 'COP',
      month: '2024-01',
      incomeTotal: 100,
      expenseTotal: 40,
      byCategory: [],
      largest: [],
    })

    for (let i = 0; i < RATE_LIMITS.ai.limit; i++) {
      const response = await POST(
        new Request('http://localhost/api/chat', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
        }),
      )
      expect(response.status).toBe(200)
    }

    const limited = await POST(
      new Request('http://localhost/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
      }),
    )
    expect(limited.status).toBe(429)
    expect(limited.headers.get('Retry-After')).toBeTruthy()
    expect(completeTextMock).toHaveBeenCalledTimes(RATE_LIMITS.ai.limit)
  })
})
