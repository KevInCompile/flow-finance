import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resetRateLimitStore, RATE_LIMITS } from '@/lib/rate-limit'

const getSessionMock = vi.fn()
const getAiSettingsPublicMock = vi.fn()

vi.mock('../../session', () => ({
  getSession: () => getSessionMock(),
}))

vi.mock('@/lib/ai/settings', () => ({
  getAiSettingsPublic: (...args: unknown[]) => getAiSettingsPublicMock(...args),
  saveAiSettings: vi.fn(),
  deleteAiSettings: vi.fn(),
  assertPublicHttps: vi.fn(),
}))

vi.mock('@/lib/ai/providers', () => ({
  findProvider: vi.fn(),
}))

import { GET } from './route'

describe('ai settings rate limiting', () => {
  beforeEach(() => {
    resetRateLimitStore()
    getSessionMock.mockReset()
    getAiSettingsPublicMock.mockReset()
    getSessionMock.mockResolvedValue({ user: { id: 'ai-user' } })
    getAiSettingsPublicMock.mockResolvedValue({ configured: false })
  })

  it('returns 429 after exceeding the AI route limit', async () => {
    for (let i = 0; i < RATE_LIMITS.ai.limit; i++) {
      const response = await GET(new Request('http://localhost/api/ai/settings'))
      expect(response.status).toBe(200)
    }
    const limited = await GET(new Request('http://localhost/api/ai/settings'))
    expect(limited.status).toBe(429)
    expect(limited.headers.get('Retry-After')).toBeTruthy()
  })
})
