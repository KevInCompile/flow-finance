import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto'

function encryptionKey() {
  const raw = process.env.GMAIL_TOKEN_ENCRYPTION_KEY
  if (!raw) {
    throw new Error('Falta GMAIL_TOKEN_ENCRYPTION_KEY para cifrar tokens de Gmail')
  }

  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex')
  }

  const asBase64 = Buffer.from(raw, 'base64')
  if (asBase64.length === 32) return asBase64

  return scryptSync(raw, 'ghost-finance-gmail-token', 32)
}

/** AES-256-GCM payload: `iv.tag.ciphertext` (each part base64). */
export function encryptToken(plain: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv)
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `${iv.toString('base64')}.${tag.toString('base64')}.${encrypted.toString('base64')}`
}

export function decryptToken(payload: string) {
  const [ivB64, tagB64, dataB64] = payload.split('.')
  if (!ivB64 || !tagB64 || !dataB64) throw new Error('Token de Gmail cifrado inválido')
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(ivB64, 'base64'))
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'))
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final(),
  ])
  return decrypted.toString('utf8')
}
