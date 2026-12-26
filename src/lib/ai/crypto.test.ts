import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCipheriv, randomBytes, scryptSync } from 'crypto'

function encryptWithKey(plain: string, key: Buffer) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `${iv.toString('base64')}.${tag.toString('base64')}.${encrypted.toString('base64')}`
}

describe('AI_TOKEN_ENCRYPTION_KEY', () => {
  beforeEach(() => {
    vi.resetModules()
    delete process.env.AI_TOKEN_ENCRYPTION_KEY
    delete process.env.NEXTAUTH_SECRET
  })

  afterEach(() => {
    delete process.env.AI_TOKEN_ENCRYPTION_KEY
    delete process.env.NEXTAUTH_SECRET
  })

  it('requires AI_TOKEN_ENCRYPTION_KEY for encryption and ignores NEXTAUTH_SECRET alone', async () => {
    process.env.NEXTAUTH_SECRET = 'nextauth-only'
    const { encryptionKeyFromEnv } = await import('./crypto')
    expect(() => encryptionKeyFromEnv()).toThrow(/AI_TOKEN_ENCRYPTION_KEY/)
  })

  it('rejects invalid lengths/formats', async () => {
    const { encryptionKeyFromEnv } = await import('./crypto')
    expect(() => encryptionKeyFromEnv('abc')).toThrow(/32 bytes/)
  })

  it('accepts hex/base64 32-byte keys and round-trips secrets', async () => {
    process.env.AI_TOKEN_ENCRYPTION_KEY = randomBytes(32).toString('hex')
    const { encryptSecret, decryptSecret, hintSecret } = await import('./crypto')
    const payload = encryptSecret('sk-test-key-1234')
    expect(decryptSecret(payload)).toBe('sk-test-key-1234')
    expect(hintSecret('sk-test-key-1234')).toBe('••••1234')
  })

  it('falls back to legacy NEXTAUTH_SECRET scrypt decryption', async () => {
    const nextAuthSecret = 'legacy-nextauth-secret'
    process.env.NEXTAUTH_SECRET = nextAuthSecret
    process.env.AI_TOKEN_ENCRYPTION_KEY = randomBytes(32).toString('hex')

    const legacyKey = scryptSync(nextAuthSecret, 'ghost-finance-ai-key', 32)
    const legacyPayload = encryptWithKey('sk-legacy-key-9999', legacyKey)

    const { decryptSecret, encryptSecret } = await import('./crypto')
    expect(decryptSecret(legacyPayload)).toBe('sk-legacy-key-9999')

    // New writes still use AI_TOKEN_ENCRYPTION_KEY only.
    const modern = encryptSecret('sk-new-key-0001')
    expect(decryptSecret(modern)).toBe('sk-new-key-0001')
  })

  it('throws when neither primary nor legacy key can decrypt', async () => {
    process.env.AI_TOKEN_ENCRYPTION_KEY = randomBytes(32).toString('hex')
    process.env.NEXTAUTH_SECRET = 'unrelated-secret'
    const otherKey = randomBytes(32)
    const payload = encryptWithKey('unreachable', otherKey)

    const { decryptSecret } = await import('./crypto')
    expect(() => decryptSecret(payload)).toThrow()
  })
})
