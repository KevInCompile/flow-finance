import { sql } from '@/lib/db'
import { decryptToken, encryptToken } from './crypto'

export type GmailConnection = {
  userId: string
  gmailEmail: string
  accessToken: string
  refreshToken: string
  tokenExpiry: Date | null
  defaultAccountId: number | null
  defaultCategoryId: number | null
  enabled: boolean
  lastSyncedAt: string | null
  lastSyncStatus: string | null
  lastSyncError: string | null
}

export type GmailConnectionPublic = {
  connected: boolean
  gmailEmail?: string
  enabled?: boolean
  defaultAccountId?: number | null
  defaultCategoryId?: number | null
  lastSyncedAt?: string | null
  lastSyncStatus?: string | null
  lastSyncError?: string | null
}

let schemaReady: Promise<void> | null = null

export function ensureGmailSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS user_gmail_connections (
          user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          gmail_email TEXT NOT NULL,
          access_token_encrypted TEXT NOT NULL,
          refresh_token_encrypted TEXT NOT NULL,
          token_expiry TIMESTAMPTZ,
          default_account_id INT REFERENCES accounts(id) ON DELETE SET NULL,
          default_category_id INT REFERENCES categories(id) ON DELETE SET NULL,
          enabled BOOLEAN NOT NULL DEFAULT TRUE,
          last_synced_at TIMESTAMPTZ,
          last_sync_status TEXT,
          last_sync_error TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `
      await sql`ALTER TABLE expenses ADD COLUMN IF NOT EXISTS external_id TEXT`
      await sql`ALTER TABLE incomes ADD COLUMN IF NOT EXISTS external_id TEXT`
      await sql`
        CREATE UNIQUE INDEX IF NOT EXISTS expenses_user_external_id_uidx
        ON expenses (user_id, external_id)
        WHERE external_id IS NOT NULL
      `
      await sql`
        CREATE UNIQUE INDEX IF NOT EXISTS incomes_user_external_id_uidx
        ON incomes (user_id, external_id)
        WHERE external_id IS NOT NULL
      `
    })().catch((error) => {
      schemaReady = null
      throw error
    })
  }
  return schemaReady
}

function mapRow(row: Record<string, unknown>): GmailConnection {
  return {
    userId: String(row.user_id),
    gmailEmail: String(row.gmail_email),
    accessToken: decryptToken(String(row.access_token_encrypted)),
    refreshToken: decryptToken(String(row.refresh_token_encrypted)),
    tokenExpiry: row.token_expiry ? new Date(String(row.token_expiry)) : null,
    defaultAccountId: row.default_account_id == null ? null : Number(row.default_account_id),
    defaultCategoryId: row.default_category_id == null ? null : Number(row.default_category_id),
    enabled: Boolean(row.enabled),
    lastSyncedAt: row.last_synced_at == null ? null : String(row.last_synced_at),
    lastSyncStatus: row.last_sync_status == null ? null : String(row.last_sync_status),
    lastSyncError: row.last_sync_error == null ? null : String(row.last_sync_error),
  }
}

export async function getGmailConnection(userId: string): Promise<GmailConnection | null> {
  await ensureGmailSchema()
  const { rows } = await sql`
    SELECT *
    FROM user_gmail_connections
    WHERE user_id = ${userId}
  `
  if (!rows[0]) return null
  return mapRow(rows[0] as Record<string, unknown>)
}

export async function getGmailConnectionPublic(userId: string): Promise<GmailConnectionPublic> {
  await ensureGmailSchema()
  const { rows } = await sql`
    SELECT
      gmail_email,
      enabled,
      default_account_id,
      default_category_id,
      last_synced_at,
      last_sync_status,
      last_sync_error
    FROM user_gmail_connections
    WHERE user_id = ${userId}
  `
  const row = rows[0]
  if (!row) return { connected: false }
  return {
    connected: true,
    gmailEmail: String(row.gmail_email),
    enabled: Boolean(row.enabled),
    defaultAccountId: row.default_account_id == null ? null : Number(row.default_account_id),
    defaultCategoryId: row.default_category_id == null ? null : Number(row.default_category_id),
    lastSyncedAt: row.last_synced_at == null ? null : String(row.last_synced_at),
    lastSyncStatus: row.last_sync_status == null ? null : String(row.last_sync_status),
    lastSyncError: row.last_sync_error == null ? null : String(row.last_sync_error),
  }
}

export async function upsertGmailTokens(input: {
  userId: string
  gmailEmail: string
  accessToken: string
  refreshToken: string
  tokenExpiry: Date | null
}) {
  await ensureGmailSchema()
  const accessEnc = encryptToken(input.accessToken)
  const refreshEnc = encryptToken(input.refreshToken)
  const expiry = input.tokenExpiry?.toISOString() ?? null

  await sql`
    INSERT INTO user_gmail_connections (
      user_id,
      gmail_email,
      access_token_encrypted,
      refresh_token_encrypted,
      token_expiry,
      enabled,
      updated_at
    )
    VALUES (
      ${input.userId},
      ${input.gmailEmail},
      ${accessEnc},
      ${refreshEnc},
      ${expiry},
      TRUE,
      now()
    )
    ON CONFLICT (user_id) DO UPDATE SET
      gmail_email = EXCLUDED.gmail_email,
      access_token_encrypted = EXCLUDED.access_token_encrypted,
      refresh_token_encrypted = EXCLUDED.refresh_token_encrypted,
      token_expiry = EXCLUDED.token_expiry,
      updated_at = now()
  `
}

export async function updateGmailAccessToken(
  userId: string,
  accessToken: string,
  tokenExpiry: Date | null,
) {
  await ensureGmailSchema()
  const accessEnc = encryptToken(accessToken)
  const expiry = tokenExpiry?.toISOString() ?? null
  await sql`
    UPDATE user_gmail_connections
    SET
      access_token_encrypted = ${accessEnc},
      token_expiry = ${expiry},
      updated_at = now()
    WHERE user_id = ${userId}
  `
}

export async function updateGmailSettings(
  userId: string,
  input: {
    defaultAccountId?: number | null
    defaultCategoryId?: number | null
    enabled?: boolean
  },
) {
  await ensureGmailSchema()
  const current = await getGmailConnectionPublic(userId)
  if (!current.connected) throw new Error('No hay una cuenta de Gmail conectada')

  const accountId =
    input.defaultAccountId !== undefined ? input.defaultAccountId : current.defaultAccountId ?? null
  const categoryId =
    input.defaultCategoryId !== undefined
      ? input.defaultCategoryId
      : current.defaultCategoryId ?? null
  const enabled = input.enabled !== undefined ? input.enabled : Boolean(current.enabled)

  if (accountId != null) {
    const { rows } = await sql`
      SELECT id FROM accounts WHERE id = ${accountId} AND user_id = ${userId}
    `
    if (!rows[0]) throw new Error('La cuenta no pertenece a este usuario')
  }

  if (categoryId != null) {
    const { rows } = await sql`
      SELECT id FROM categories WHERE id = ${categoryId} AND user_id = ${userId}
    `
    if (!rows[0]) throw new Error('La categoría no pertenece a este usuario')
  }

  await sql`
    UPDATE user_gmail_connections
    SET
      default_account_id = ${accountId},
      default_category_id = ${categoryId},
      enabled = ${enabled},
      updated_at = now()
    WHERE user_id = ${userId}
  `
}

export async function updateGmailSyncResult(
  userId: string,
  status: string,
  error: string | null,
) {
  await ensureGmailSchema()
  await sql`
    UPDATE user_gmail_connections
    SET
      last_synced_at = now(),
      last_sync_status = ${status},
      last_sync_error = ${error},
      updated_at = now()
    WHERE user_id = ${userId}
  `
}

export async function deleteGmailConnection(userId: string) {
  await ensureGmailSchema()
  await sql`DELETE FROM user_gmail_connections WHERE user_id = ${userId}`
}

export async function listEnabledGmailConnections(): Promise<GmailConnection[]> {
  await ensureGmailSchema()
  const { rows } = await sql`
    SELECT *
    FROM user_gmail_connections
    WHERE enabled = TRUE
  `
  return rows.map((row) => mapRow(row as Record<string, unknown>))
}
