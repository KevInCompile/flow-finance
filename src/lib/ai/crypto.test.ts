import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { randomBytes } from 'crypto'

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

  it('requires AI_TOKEN_ENCRYPTION_KEY and ignores NEXTAUTH_SECRET', async () => {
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
})
