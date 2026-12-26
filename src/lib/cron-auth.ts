import { createHash, timingSafeEqual } from 'crypto'
import { NextResponse } from 'next/server'

function digest(value: string) {
  return createHash('sha256').update(value, 'utf8').digest()
}

/**
 * Fail-closed Bearer check for cron / admin endpoints.
 * Compares secrets with timing-safe equality over fixed-length SHA-256 digests
 * so differing lengths cannot leak via early exit.
 * Returns a 401 response when unauthorized; otherwise null.
 */
export function assertCronAuth(request: Request): NextResponse | null {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const header = request.headers.get('authorization')
  if (!header || !header.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const provided = header.slice('Bearer '.length)
  const expectedDigest = digest(secret)
  const providedDigest = digest(provided)

  if (
    expectedDigest.length !== providedDigest.length ||
    !timingSafeEqual(expectedDigest, providedDigest)
  ) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  return null
}
