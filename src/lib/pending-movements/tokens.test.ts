import { beforeEach, describe, expect, it, vi } from 'vitest'

const { queryMock, withTransactionMock } = vi.hoisted(() => {
  const queryMock = vi.fn()
  const withTransactionMock = vi.fn(async (run: (query: typeof queryMock) => Promise<unknown>) =>
    run(queryMock),
  )
  return { queryMock, withTransactionMock }
})

vi.mock('@/lib/db', () => ({
  sql: queryMock,
  withTransaction: (run: (query: typeof queryMock) => Promise<unknown>) => withTransactionMock(run),
}))

import {
  authenticatePersonalApiToken,
  createPersonalApiToken,
  generateRawToken,
  revokePersonalApiTokens,
} from './tokens'
import { createHash } from 'crypto'

function result(rows: unknown[] = [], rowCount = rows.length) {
  return { rows, rowCount }
}

describe('personal api tokens', () => {
  beforeEach(() => {
    queryMock.mockReset()
    withTransactionMock.mockClear()
  })

  it('generates gf_ prefixed tokens', () => {
    expect(generateRawToken().startsWith('gf_')).toBe(true)
  })

  it('stores only the hash and returns plaintext once', async () => {
    queryMock
      .mockResolvedValueOnce(result([]))
      .mockResolvedValueOnce(
        result([
          {
            id: 1,
            name: 'Atajo iPhone',
            token_prefix: 'gf_xxxxx',
            created_at: '2024-01-01',
            last_used_at: null,
            revoked_at: null,
          },
        ]),
      )

    const created = await createPersonalApiToken('user-a')
    expect(created.token.startsWith('gf_')).toBe(true)

    const insertCall = queryMock.mock.calls.find((call) =>
      String(call[0].join('?')).includes('INSERT INTO personal_api_tokens'),
    )
    expect(insertCall).toBeTruthy()
    const hashArg = insertCall?.find(
      (value) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value),
    )
    expect(hashArg).toBe(createHash('sha256').update(created.token, 'utf8').digest('hex'))
    expect(insertCall?.includes(created.token)).toBe(false)
  })

  it('authenticates by token_hash (indexed) and rejects misses', async () => {
    const raw = 'gf_testtokenvalue123456789012345678901234'
    const hash = createHash('sha256').update(raw, 'utf8').digest('hex')

    queryMock
      .mockResolvedValueOnce(result([{ id: 9, user_id: 'user-a', token_hash: hash }]))
      .mockResolvedValueOnce(result([]))

    const auth = await authenticatePersonalApiToken(`Bearer ${raw}`)
    expect(auth).toEqual({ userId: 'user-a', tokenId: 9 })

    const lookup = String(queryMock.mock.calls[0][0].join('?'))
    expect(lookup).toContain('token_hash')
    expect(lookup).not.toContain('token_prefix')

    queryMock.mockResolvedValueOnce(result([]))
    expect(
      await authenticatePersonalApiToken('Bearer gf_wrongtokenvalue00000000000000000000'),
    ).toBeNull()
    expect(await authenticatePersonalApiToken(null)).toBeNull()
    expect(await authenticatePersonalApiToken('Basic x')).toBeNull()
  })

  it('revokes active tokens for the owning user only', async () => {
    queryMock.mockResolvedValueOnce(result([{ id: 1 }, { id: 2 }]))
    const revoked = await revokePersonalApiTokens('user-a')
    expect(revoked).toBe(2)
    const text = String(queryMock.mock.calls[0][0].join('?'))
    expect(text).toContain('user_id')
    expect(queryMock.mock.calls[0]).toContain('user-a')
  })
})
