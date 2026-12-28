import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  checkRateLimit,
  RATE_LIMIT_MAX_ENTRIES,
  rateLimitStoreSize,
  resetRateLimitStore,
} from './rate-limit'

describe('checkRateLimit', () => {
  beforeEach(() => {
    resetRateLimitStore()
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2024-01-01T00:00:00Z'))
  })

  afterEach(() => {
    resetRateLimitStore()
    vi.useRealTimers()
  })

  it('allows requests under the limit', () => {
    expect(checkRateLimit({ key: 'a', limit: 2, windowMs: 60_000 })).toBeNull()
    expect(checkRateLimit({ key: 'a', limit: 2, windowMs: 60_000 })).toBeNull()
  })

  it('returns 429 with Retry-After when the limit is exceeded', async () => {
    checkRateLimit({ key: 'b', limit: 1, windowMs: 30_000 })
    const limited = checkRateLimit({ key: 'b', limit: 1, windowMs: 30_000 })
    expect(limited?.status).toBe(429)
    expect(limited?.headers.get('Retry-After')).toBe('30')
    await expect(limited!.json()).resolves.toEqual({ error: 'Too Many Requests' })
  })

  it('isolates buckets by key and resets after the window', () => {
    checkRateLimit({ key: 'c', limit: 1, windowMs: 10_000 })
    expect(checkRateLimit({ key: 'c', limit: 1, windowMs: 10_000 })?.status).toBe(429)
    expect(checkRateLimit({ key: 'other', limit: 1, windowMs: 10_000 })).toBeNull()

    vi.advanceTimersByTime(10_001)
    expect(checkRateLimit({ key: 'c', limit: 1, windowMs: 10_000 })).toBeNull()
  })

  it('prunes expired entries so the store does not retain stale keys', () => {
    for (let i = 0; i < 5; i++) {
      checkRateLimit({ key: `stale-${i}`, limit: 5, windowMs: 1_000 })
    }
    expect(rateLimitStoreSize()).toBe(5)

    vi.advanceTimersByTime(1_001)
    checkRateLimit({ key: 'fresh', limit: 5, windowMs: 60_000 })
    expect(rateLimitStoreSize()).toBe(1)
  })

  it(
    'caps the maximum number of live buckets',
    () => {
      for (let i = 0; i < RATE_LIMIT_MAX_ENTRIES + 25; i++) {
        checkRateLimit({ key: `cap-${i}`, limit: 100, windowMs: 60_000 })
      }
      expect(rateLimitStoreSize()).toBeLessThanOrEqual(RATE_LIMIT_MAX_ENTRIES)
    },
    15_000,
  )
})
