import { timingSafeEqual } from 'crypto'
import { NextResponse } from 'next/server'
import { sql } from '@/lib/db'

function safeTokenEqual(provided: string, expected: string) {
  const a = Buffer.from(provided)
  const b = Buffer.from(expected)
  if (a.length !== b.length) {
    // Compare equal-length buffers so timing does not leak expected length.
    timingSafeEqual(a, a)
    return false
  }
  return timingSafeEqual(a, b)
}

function extractBearerToken(request: Request) {
  const header = request.headers.get('authorization')
  if (!header) return null
  const match = /^Bearer\s+(.+)$/i.exec(header.trim())
  return match?.[1]?.trim() || null
}

export type IngestAuthSuccess = { userId: string }
export type IngestAuthFailure = { response: NextResponse }

export async function requireIngestAuth(request: Request): Promise<IngestAuthSuccess | IngestAuthFailure> {
  const expectedToken = process.env.INGEST_TOKEN
  const ingestEmail = process.env.INGEST_USER_EMAIL

  if (!expectedToken || !ingestEmail) {
    return {
      response: NextResponse.json(
        { error: 'Integration auth is not configured (INGEST_TOKEN / INGEST_USER_EMAIL)' },
        { status: 500 },
      ),
    }
  }

  const provided = extractBearerToken(request)
  if (!provided || !safeTokenEqual(provided, expectedToken)) {
    return { response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }

  const { rows } = await sql`
    SELECT id FROM users WHERE lower(email) = lower(${ingestEmail}) LIMIT 1
  `
  const userId = rows[0]?.id as string | undefined
  if (!userId) {
    return {
      response: NextResponse.json(
        { error: 'INGEST_USER_EMAIL does not match any user' },
        { status: 500 },
      ),
    }
  }

  return { userId }
}

export function isAuthFailure(result: IngestAuthSuccess | IngestAuthFailure): result is IngestAuthFailure {
  return 'response' in result
}
