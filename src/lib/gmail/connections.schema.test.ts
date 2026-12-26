import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'fs'
import path from 'path'

const sqlMock = vi.fn(async () => ({ rows: [], rowCount: 0 }))

vi.mock('@/lib/db', () => ({
  sql: (...args: unknown[]) => sqlMock(...args),
}))

vi.mock('./crypto', () => ({
  encryptToken: (value: string) => `enc:${value}`,
  decryptToken: (value: string) => value.replace(/^enc:/, ''),
}))

describe('gmail connections hot path (I3)', () => {
  beforeEach(() => {
    sqlMock.mockClear()
  })

  it('does not define or call ensureGmailSchema / DDL on request paths', async () => {
    const source = readFileSync(path.join(__dirname, 'connections.ts'), 'utf8')
    expect(source).not.toContain('ensureGmailSchema')
    expect(source).not.toContain('CREATE TABLE')
    expect(source).not.toContain('ALTER TABLE')
    expect(source).not.toContain('CREATE UNIQUE INDEX')

    const { getGmailConnection, listEnabledGmailConnections } = await import('./connections')
    await getGmailConnection('user-1')
    await listEnabledGmailConnections()

    const texts = sqlMock.mock.calls.map((call) => String(call[0]?.join?.('?') ?? call[0]))
    expect(texts.some((text) => /CREATE|ALTER/i.test(text))).toBe(false)
    expect(texts.some((text) => text.includes('FROM user_gmail_connections'))).toBe(true)
  })
})
