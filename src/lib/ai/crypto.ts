import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto'

function encryptionKey() {
  const secret = process.env.NEXTAUTH_SECRET
  if (!secret) throw new Error('Falta NEXTAUTH_SECRET para guardar la clave de IA')
  return scryptSync(secret, 'ghost-finance-ai-key', 32)
}

export function encryptSecret(plain: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv)
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `${iv.toString('base64')}.${tag.toString('base64')}.${encrypted.toString('base64')}`
}

export function decryptSecret(payload: string) {
  const [ivB64, tagB64, dataB64] = payload.split('.')
  if (!ivB64 || !tagB64 || !dataB64) throw new Error('Clave de IA guardada inválida')
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(ivB64, 'base64'))
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'))
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final(),
  ])
  return decrypted.toString('utf8')
}

export function hintSecret(plain: string) {
  const tail = plain.slice(-4)
  return `••••${tail}`
}
