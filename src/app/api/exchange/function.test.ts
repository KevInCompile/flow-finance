import { beforeEach, describe, expect, it, vi } from 'vitest'

const { queryMock, withTransactionMock } = vi.hoisted(() => {
  const queryMock = vi.fn()
  const withTransactionMock = vi.fn(async (run: (query: typeof queryMock) => Promise<unknown>) =>
    run(queryMock),
  )
  return { queryMock, withTransactionMock }
})

vi.mock('@/lib/db', () => ({
  withTransaction: (run: (query: typeof queryMock) => Promise<unknown>) => withTransactionMock(run),
  sql: queryMock,
}))

import { performExchange } from './function'

function result(rows: unknown[] = [], rowCount = rows.length) {
  return { rows, rowCount }
}

describe('performExchange', () => {
  beforeEach(() => {
    queryMock.mockReset()
    withTransactionMock.mockClear()
  })

  it('runs ownership checks and updates inside withTransaction', async () => {
    queryMock
      .mockResolvedValueOnce(result([{ id: 1, value: 100 }], 1))
      .mockResolvedValueOnce(result([{ id: 2 }], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(
        result([{ id: 9, FromAccountName: 'A', ToAccountName: 'B', Value: 25 }], 1),
      )

    const row = await performExchange({
      user_id: 'user-a',
      fromAccountId: '1',
      toAccountId: '2',
      value: '25',
    })

    expect(withTransactionMock).toHaveBeenCalledTimes(1)
    expect(row).toMatchObject({ id: 9 })

    const texts = queryMock.mock.calls.map((call) => call[0].join('?'))
    expect(texts[0]).toContain('FROM accounts')
    expect(queryMock.mock.calls[0].slice(1)).toEqual([1, 'user-a'])
    expect(texts[1]).toContain('FROM accounts')
    expect(queryMock.mock.calls[1].slice(1)).toEqual([2, 'user-a'])
    expect(texts[2]).toContain('UPDATE accounts')
    expect(texts[3]).toContain('UPDATE accounts')
    expect(texts[4]).toContain('INSERT INTO exchanges')
  })

  it('rejects when the source account is not owned', async () => {
    queryMock.mockResolvedValueOnce(result([], 0))
    await expect(
      performExchange({
        user_id: 'user-a',
        fromAccountId: '1',
        toAccountId: '2',
        value: '10',
      }),
    ).rejects.toThrow('Source account not found')
  })

  it('rejects when the destination account is not owned', async () => {
    queryMock
      .mockResolvedValueOnce(result([{ id: 1, value: 50 }], 1))
      .mockResolvedValueOnce(result([], 0))

    await expect(
      performExchange({
        user_id: 'user-a',
        fromAccountId: '1',
        toAccountId: '2',
        value: '10',
      }),
    ).rejects.toThrow('Destination account not found')
  })

  it('does not use pool-level BEGIN/COMMIT/ROLLBACK', async () => {
    const source = await import('fs').then((fs) =>
      fs.readFileSync(new URL('./function.ts', import.meta.url), 'utf8'),
    )
    expect(source).toContain('withTransaction')
    expect(source).not.toContain('ROLLBACK')
    expect(source).not.toMatch(/sql`BEGIN/)
    expect(source).not.toMatch(/sql`COMMIT/)
  })
})
