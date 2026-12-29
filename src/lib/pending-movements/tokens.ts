import { createHash, randomBytes, timingSafeEqual } from 'crypto'
import { sql, withTransaction } from '@/lib/db'
import { isPendingSchemaMissing } from './schema'

const TOKEN_PREFIX = 'gf_'

export type PersonalTokenPublic = {
  id: number
  name: string
  tokenPrefix: string
  createdAt: string
  lastUsedAt: string | null
  revokedAt: string | null
  active: boolean
}

function hashToken(raw: string) {
  return createHash('sha256').update(raw, 'utf8').digest('hex')
}

function safeEqualHex(a: string, b: string) {
  const left = Buffer.from(a, 'utf8')
  const right = Buffer.from(b, 'utf8')
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

export function generateRawToken() {
  return `${TOKEN_PREFIX}${randomBytes(32).toString('base64url')}`
}

export async function createPersonalApiToken(
  userId: string,
  name = 'Atajo iPhone',
): Promise<{ token: string; meta: PersonalTokenPublic }> {
  const raw = generateRawToken()
  const tokenHash = hashToken(raw)
  const tokenPrefix = raw.slice(0, 8)

  const row = await withTransaction(async (query) => {
    await query`
      UPDATE personal_api_tokens
      SET revoked_at = NOW()
      WHERE user_id = ${userId} AND revoked_at IS NULL
    `

    const inserted = await query`
      INSERT INTO personal_api_tokens (user_id, token_prefix, token_hash, name)
      VALUES (${userId}, ${tokenPrefix}, ${tokenHash}, ${name.slice(0, 80)})
      RETURNING *
    `
    return inserted.rows[0] as Record<string, unknown>
  })

  return {
    token: raw,
    meta: mapTokenPublic(row),
  }
}

export async function listPersonalApiTokens(userId: string): Promise<PersonalTokenPublic[]> {
  try {
    const result = await sql`
      SELECT id, name, token_prefix, created_at, last_used_at, revoked_at
      FROM personal_api_tokens
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
      LIMIT 20
    `
    return result.rows.map((row) => mapTokenPublic(row as Record<string, unknown>))
  } catch (error) {
    if (isPendingSchemaMissing(error)) return []
    throw error
  }
}

export async function revokePersonalApiTokens(userId: string): Promise<number> {
  const result = await sql`
    UPDATE personal_api_tokens
    SET revoked_at = NOW()
    WHERE user_id = ${userId} AND revoked_at IS NULL
    RETURNING id
  `
  return result.rowCount ?? result.rows.length
}

export async function authenticatePersonalApiToken(
  authorizationHeader: string | null,
): Promise<{ userId: string; tokenId: number } | null> {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) return null
  const provided = authorizationHeader.slice('Bearer '.length).trim()
  if (!provided.startsWith(TOKEN_PREFIX) || provided.length < 20 || provided.length > 200) {
    return null
  }

  const providedHash = hashToken(provided)
  let result
  try {
    // token_hash is UNIQUE — indexed equality lookup (no prefix scan).
    result = await sql`
      SELECT id, user_id, token_hash
      FROM personal_api_tokens
      WHERE revoked_at IS NULL AND token_hash = ${providedHash}
      LIMIT 1
    `
  } catch (error) {
    if (isPendingSchemaMissing(error)) return null
    throw error
  }

  const row = result.rows[0] as { id: unknown; user_id: unknown; token_hash: unknown } | undefined
  if (!row) {
    // Keep a constant-time compare even on miss to reduce timing skew.
    safeEqualHex(providedHash, providedHash)
    return null
  }

  const storedHash = String(row.token_hash)
  if (!safeEqualHex(storedHash, providedHash)) return null

  const tokenId = Number(row.id)
  const userId = String(row.user_id)
  await sql`
    UPDATE personal_api_tokens
    SET last_used_at = NOW()
    WHERE id = ${tokenId} AND user_id = ${userId}
  `
  return { userId, tokenId }
}

function mapTokenPublic(row: Record<string, unknown>): PersonalTokenPublic {
  const revokedAt = row.revoked_at == null ? null : String(row.revoked_at)
  return {
    id: Number(row.id),
    name: String(row.name),
    tokenPrefix: String(row.token_prefix),
    createdAt: String(row.created_at),
    lastUsedAt: row.last_used_at == null ? null : String(row.last_used_at),
    revokedAt,
    active: revokedAt == null,
  }
}
