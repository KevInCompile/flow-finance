import { NextResponse } from 'next/server'

export type RateLimitOptions = {
  /** Unique bucket key (e.g. `gmail-sync:userId`). */
  key: string
  /** Max requests allowed in the window. */
  limit: number
  /** Sliding fixed window length in milliseconds. */
  windowMs: number
}

type Bucket = {
  count: number
  resetAt: number
}

const store = new Map<string, Bucket>()

/** Clears all buckets — intended for tests. */
export function resetRateLimitStore() {
  store.clear()
}

/**
 * Increments the counter for `key`. Returns a 429 response with `Retry-After`
 * when the limit is exceeded; otherwise null.
 */
export function checkRateLimit(options: RateLimitOptions): NextResponse | null {
  const { key, limit, windowMs } = options
  const now = Date.now()
  let bucket = store.get(key)

  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs }
    store.set(key, bucket)
  }

  bucket.count += 1

  if (bucket.count > limit) {
    const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
    return NextResponse.json(
      { error: 'Too Many Requests' },
      {
        status: 429,
        headers: { 'Retry-After': String(retryAfterSec) },
      },
    )
  }

  return null
}

/** Presets used by routes. */
export const RATE_LIMITS = {
  gmailSync: { limit: 10, windowMs: 60_000 },
  gmailConnect: { limit: 10, windowMs: 60_000 },
  ai: { limit: 30, windowMs: 60_000 },
  cron: { limit: 5, windowMs: 60_000 },
} as const
