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

/** Soft cap so a busy process cannot grow the map without bound. */
export const RATE_LIMIT_MAX_ENTRIES = 10_000

/** Clears all buckets — intended for tests. */
export function resetRateLimitStore() {
  store.clear()
}

/** Current bucket count — intended for tests. */
export function rateLimitStoreSize() {
  return store.size
}

function pruneExpired(now: number) {
  Array.from(store.entries()).forEach(([key, bucket]) => {
    if (bucket.resetAt <= now) store.delete(key)
  })
}

function enforceMaxEntries() {
  if (store.size <= RATE_LIMIT_MAX_ENTRIES) return

  const entries = Array.from(store.entries()).sort((a, b) => a[1].resetAt - b[1].resetAt)
  while (store.size > RATE_LIMIT_MAX_ENTRIES && entries.length > 0) {
    const next = entries.shift()
    if (!next) break
    store.delete(next[0])
  }
}

/**
 * Increments the counter for `key`. Returns a 429 response with `Retry-After`
 * when the limit is exceeded; otherwise null.
 */
export function checkRateLimit(options: RateLimitOptions): NextResponse | null {
  const { key, limit, windowMs } = options
  const now = Date.now()

  pruneExpired(now)

  let bucket = store.get(key)
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs }
    store.set(key, bucket)
  }

  bucket.count += 1
  enforceMaxEntries()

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
  notifications: { limit: 60, windowMs: 60_000 },
  fixedExpensesProcess: { limit: 10, windowMs: 60_000 },
  shortcutIngest: { limit: 30, windowMs: 60_000 },
  /** Pre-auth IP limit for /api/ingest/shortcut (Vercel x-forwarded-for). */
  shortcutIngestIp: { limit: 60, windowMs: 60_000 },
  pendingTokens: { limit: 10, windowMs: 60_000 },
  pendingMovements: { limit: 60, windowMs: 60_000 },
} as const
