import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto'

/**
 * Requires AI_TOKEN_ENCRYPTION_KEY as exactly 32 bytes:
 * 64 hex characters, or base64 that decodes to 32 bytes.
 * New encryptions always use this key (never NEXTAUTH_SECRET).
 */
export function encryptionKeyFromEnv(raw = process.env.AI_TOKEN_ENCRYPTION_KEY) {
  if (!raw) {
    throw new Error('Falta AI_TOKEN_ENCRYPTION_KEY para guardar la clave de IA')
  }

  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex')
  }

  try {
    const asBase64 = Buffer.from(raw, 'base64')
    if (asBase64.length === 32) return asBase64
  } catch {
    // fall through to clear error below
  }

  throw new Error(
    'AI_TOKEN_ENCRYPTION_KEY debe ser exactamente 32 bytes (64 hex o base64 de 32 bytes)',
  )
}

function encryptionKey() {
  return encryptionKeyFromEnv()
}

/** Pre-Phase-3 derivation used when secrets were keyed off NEXTAUTH_SECRET. */
export function legacyEncryptionKeyFromNextAuth(secret = process.env.NEXTAUTH_SECRET) {
  if (!secret) return null
  return scryptSync(secret, 'ghost-finance-ai-key', 32)
}

function decryptWithKey(payload: string, key: Buffer) {
  const [ivB64, tagB64, dataB64] = payload.split('.')
  if (!ivB64 || !tagB64 || !dataB64) throw new Error('Clave de IA guardada inválida')
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64'))
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'))
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final(),
  ])
  return decrypted.toString('utf8')
}

export function encryptSecret(plain: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv)
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `${iv.toString('base64')}.${tag.toString('base64')}.${encrypted.toString('base64')}`
}

/**
 * Decrypts with AI_TOKEN_ENCRYPTION_KEY first; if that fails and NEXTAUTH_SECRET
 * is present, falls back to the legacy scrypt-derived key for migration.
 */
export function decryptSecret(payload: string) {
  try {
    return decryptWithKey(payload, encryptionKey())
  } catch (primaryError) {
    const legacyKey = legacyEncryptionKeyFromNextAuth()
    if (!legacyKey) throw primaryError
    try {
      return decryptWithKey(payload, legacyKey)
    } catch {
      throw primaryError
    }
  }
}

export function hintSecret(plain: string) {
  const tail = plain.slice(-4)
  return `••••${tail}`
}
