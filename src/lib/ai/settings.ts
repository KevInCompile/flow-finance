import { sql } from '@/lib/db'
import { decryptSecret, encryptSecret, hintSecret } from './crypto'
import { findProvider, type ProviderId } from './providers'

export type StoredAiSettings = {
  provider: ProviderId
  model: string
  baseUrl: string | null
  apiKey: string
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

export async function getAiSettingsPublic(userId: string) {
  const settings = await getAiSettings(userId)
  if (!settings) return { configured: false as const }
  return {
    configured: true as const,
    provider: settings.provider,
    model: settings.model,
    baseUrl: settings.baseUrl ?? '',
    keyHint: hintSecret(settings.apiKey),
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
  const current = await getAiSettings(input.userId)
  const apiKey = input.apiKey?.trim() || current?.apiKey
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

export function assertPublicHttps(rawUrl: string) {
  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    throw new Error('La URL del proveedor no es válida')
  }
  if (url.protocol !== 'https:') throw new Error('La URL del proveedor debe usar https')
  const host = url.hostname.toLowerCase()
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host)
  ) {
    throw new Error('Esa URL no está permitida')
  }
  return url.toString().replace(/\/$/, '')
}
