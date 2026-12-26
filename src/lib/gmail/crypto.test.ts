import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { randomBytes } from 'crypto'

describe('gmail token encryption key', () => {
  beforeEach(() => {
    vi.resetModules()
    delete process.env.GMAIL_TOKEN_ENCRYPTION_KEY
  })

  afterEach(() => {
    delete process.env.GMAIL_TOKEN_ENCRYPTION_KEY
  })

  it('rejects missing keys', async () => {
    const { encryptionKeyFromEnv } = await import('./crypto')
    expect(() => encryptionKeyFromEnv(undefined)).toThrow(/GMAIL_TOKEN_ENCRYPTION_KEY/)
  })

  it('rejects arbitrary strings instead of hashing them', async () => {
    const { encryptionKeyFromEnv } = await import('./crypto')
    expect(() => encryptionKeyFromEnv('not-a-32-byte-key')).toThrow(/32 bytes/)
  })

  it('accepts 64-char hex and round-trips encrypt/decrypt', async () => {
    process.env.GMAIL_TOKEN_ENCRYPTION_KEY = randomBytes(32).toString('hex')
    const { encryptToken, decryptToken, encryptionKeyFromEnv } = await import('./crypto')
    expect(encryptionKeyFromEnv().length).toBe(32)
    const payload = encryptToken('oauth-access-token')
    expect(decryptToken(payload)).toBe('oauth-access-token')
  })

  it('accepts base64 that decodes to exactly 32 bytes', async () => {
    process.env.GMAIL_TOKEN_ENCRYPTION_KEY = randomBytes(32).toString('base64')
    const { encryptionKeyFromEnv, encryptToken, decryptToken } = await import('./crypto')
    expect(encryptionKeyFromEnv().length).toBe(32)
    expect(decryptToken(encryptToken('refresh'))).toBe('refresh')
  })

  it('rejects base64 that does not decode to 32 bytes', async () => {
    const { encryptionKeyFromEnv } = await import('./crypto')
    expect(() => encryptionKeyFromEnv(Buffer.from('short').toString('base64'))).toThrow(/32 bytes/)
  })
})
