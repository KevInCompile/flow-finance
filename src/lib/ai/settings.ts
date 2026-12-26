import { lookup } from 'dns/promises'
import { isIP } from 'net'
import { sql } from '@/lib/db'
import { isBlockedIpAddress } from '@/lib/net/private-ip'
import { decryptSecret, encryptSecret, hintSecret } from './crypto'
import { findProvider, type ProviderId } from './providers'

export type StoredAiSettings = {
  provider: ProviderId
  model: string
  baseUrl: string | null
  apiKey: string
}

export type PublicAiSettings =
  | { configured: false }
  | {
      configured: true
      provider: ProviderId
      model: string
      baseUrl: string
      keyHint: string | null
    }

let tableReady: Promise<void> | null = null

export function ensureAiTable() {
  if (!tableReady) {
    tableReady = sql`
      CREATE TABLE IF NOT EXISTS user_ai_settings (
        user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        provider TEXT NOT NULL,
        model TEXT NOT NULL,
        base_url TEXT,
        api_key_encrypted TEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT now()
      )
    `
      .then(() => undefined)
      .catch((error) => {
        tableReady = null
        throw error
      })
  }
  return tableReady
}

export async function getAiSettings(userId: string): Promise<StoredAiSettings | null> {
  await ensureAiTable()
  const { rows } = await sql`
    SELECT provider, model, base_url, api_key_encrypted
    FROM user_ai_settings
    WHERE user_id = ${userId}
  `
  const row = rows[0]
  if (!row) return null
  const provider = findProvider(row.provider)
  if (!provider) return null
  return {
    provider: provider.id,
    model: row.model,
    baseUrl: row.base_url,
    apiKey: decryptSecret(row.api_key_encrypted),
  }
}

/**
 * Public settings for the UI. If the stored ciphertext cannot be decrypted
 * (key rotated without legacy secret), still returns configured metadata with
 * `keyHint: null` so the user can replace or delete the key.
 */
export async function getAiSettingsPublic(userId: string): Promise<PublicAiSettings> {
  await ensureAiTable()
  const { rows } = await sql`
    SELECT provider, model, base_url, api_key_encrypted
    FROM user_ai_settings
    WHERE user_id = ${userId}
  `
  const row = rows[0]
  if (!row) return { configured: false }
  const provider = findProvider(row.provider)
  if (!provider) return { configured: false }

  let keyHint: string | null = null
  try {
    keyHint = hintSecret(decryptSecret(row.api_key_encrypted))
  } catch {
    keyHint = null
  }

  return {
    configured: true,
    provider: provider.id,
    model: String(row.model),
    baseUrl: row.base_url == null ? '' : String(row.base_url),
    keyHint,
  }
}

export async function saveAiSettings(input: {
  userId: string
  provider: ProviderId
  model: string
  baseUrl: string | null
  apiKey?: string
}) {
  await ensureAiTable()
  const providedKey = input.apiKey?.trim()
  let apiKey = providedKey

  // Only decrypt the existing key when the caller did not supply a replacement.
  // That lets users overwrite an undecryptable ciphertext after a key rotation.
  if (!apiKey) {
    const current = await getAiSettings(input.userId)
    apiKey = current?.apiKey
  }

  if (!apiKey) throw new Error('La API key es obligatoria')

  const encrypted = encryptSecret(apiKey)
  await sql`
    INSERT INTO user_ai_settings (user_id, provider, model, base_url, api_key_encrypted, updated_at)
    VALUES (${input.userId}, ${input.provider}, ${input.model}, ${input.baseUrl}, ${encrypted}, now())
    ON CONFLICT (user_id) DO UPDATE SET
      provider = EXCLUDED.provider,
      model = EXCLUDED.model,
      base_url = EXCLUDED.base_url,
      api_key_encrypted = EXCLUDED.api_key_encrypted,
      updated_at = now()
  `
}

export async function deleteAiSettings(userId: string) {
  await ensureAiTable()
  await sql`DELETE FROM user_ai_settings WHERE user_id = ${userId}`
}

function normalizeHostname(host: string): string {
  const normalized = host.toLowerCase()
  if (normalized.startsWith('[') && normalized.endsWith(']')) {
    return normalized.slice(1, -1)
  }
  return normalized
}

function isBlockedHostname(host: string): boolean {
  const normalized = normalizeHostname(host)
  if (
    normalized === 'localhost' ||
    normalized.endsWith('.local') ||
    normalized === '0.0.0.0' ||
    normalized === '::' ||
    normalized === '::1'
  ) {
    return true
  }

  if (isIP(normalized)) {
    return isBlockedIpAddress(normalized)
  }

  return false
}

/**
 * Validates that a provider base URL is https and does not resolve to a
 * private / loopback / link-local / multicast / ULA address.
 */
export async function assertPublicHttps(rawUrl: string) {
  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    throw new Error('La URL del proveedor no es válida')
  }
  if (url.protocol !== 'https:') throw new Error('La URL del proveedor debe usar https')

  const host = normalizeHostname(url.hostname)
  if (isBlockedHostname(host)) {
    throw new Error('Esa URL no está permitida')
  }

  if (isIP(host)) {
    if (isBlockedIpAddress(host)) {
      throw new Error('Esa URL no está permitida')
    }
    return url.toString().replace(/\/$/, '')
  }

  let addresses: { address: string; family: number }[]
  try {
    addresses = await lookup(host, { all: true })
  } catch {
    throw new Error('No se pudo resolver la URL del proveedor')
  }

  if (!addresses.length) {
    throw new Error('No se pudo resolver la URL del proveedor')
  }

  for (const entry of addresses) {
    if (isBlockedIpAddress(entry.address)) {
      throw new Error('Esa URL no está permitida')
    }
  }

  return url.toString().replace(/\/$/, '')
}
