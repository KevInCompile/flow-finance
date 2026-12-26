import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createCipheriv, randomBytes } from 'crypto'

const sqlMock = vi.fn()

vi.mock('@/lib/db', () => ({
  sql: (...args: unknown[]) => sqlMock(...args),
}))

function encryptWithKey(plain: string, key: Buffer) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `${iv.toString('base64')}.${tag.toString('base64')}.${encrypted.toString('base64')}`
}

describe('AI settings key recovery', () => {
  beforeEach(() => {
    vi.resetModules()
    sqlMock.mockReset()
    process.env.AI_TOKEN_ENCRYPTION_KEY = randomBytes(32).toString('hex')
    delete process.env.NEXTAUTH_SECRET
  })

  it('returns configured:true with keyHint:null when stored key cannot be decrypted', async () => {
    const junk = encryptWithKey('old-key', randomBytes(32))
    sqlMock
      .mockResolvedValueOnce({ rows: [], rowCount: 0 }) // ensureAiTable
      .mockResolvedValueOnce({
        rows: [
          {
            provider: 'openai',
            model: 'gpt-4o-mini',
            base_url: null,
            api_key_encrypted: junk,
          },
        ],
      })

    const { getAiSettingsPublic } = await import('./settings')
    await expect(getAiSettingsPublic('user-1')).resolves.toEqual({
      configured: true,
      provider: 'openai',
      model: 'gpt-4o-mini',
      baseUrl: '',
      keyHint: null,
    })
  })

  it('saves a replacement apiKey without decrypting the existing ciphertext', async () => {
    sqlMock
      .mockResolvedValueOnce({ rows: [], rowCount: 0 }) // ensureAiTable
      .mockResolvedValueOnce({ rows: [], rowCount: 1 }) // upsert

    const { saveAiSettings } = await import('./settings')
    const { decryptSecret } = await import('./crypto')

    await saveAiSettings({
      userId: 'user-1',
      provider: 'openai',
      model: 'gpt-4o-mini',
      baseUrl: null,
      apiKey: 'sk-replacement-key',
    })

    expect(sqlMock).toHaveBeenCalledTimes(2)
    const upsertValues = sqlMock.mock.calls[1].slice(1)
    const encrypted = upsertValues[4] as string
    expect(decryptSecret(encrypted)).toBe('sk-replacement-key')

    const texts = sqlMock.mock.calls.map((call) => String(call[0]?.join?.('?') ?? ''))
    expect(texts.some((text) => text.includes('SELECT provider'))).toBe(false)
  })

  it('still requires decrypting the current key when no replacement apiKey is provided', async () => {
    const junk = encryptWithKey('old-key', randomBytes(32))
    sqlMock
      .mockResolvedValueOnce({ rows: [], rowCount: 0 }) // ensureAiTable
      .mockResolvedValueOnce({
        rows: [
          {
            provider: 'openai',
            model: 'gpt-4o-mini',
            base_url: null,
            api_key_encrypted: junk,
          },
        ],
      })

    const { saveAiSettings } = await import('./settings')
    await expect(
      saveAiSettings({
        userId: 'user-1',
        provider: 'openai',
        model: 'gpt-4o-mini',
        baseUrl: null,
        apiKey: '',
      }),
    ).rejects.toThrow()
  })
})
