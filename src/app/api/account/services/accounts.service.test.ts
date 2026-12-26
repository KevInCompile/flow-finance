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

import { DELETE_ACCOUNT } from './accounts.service'

function result(rows: unknown[] = [], rowCount = rows.length) {
  return { rows, rowCount }
}

describe('DELETE_ACCOUNT', () => {
  beforeEach(() => {
    queryMock.mockReset()
    withTransactionMock.mockClear()
  })

  it('rejects when the account is not owned', async () => {
    queryMock.mockResolvedValueOnce(result([], 0))

    await expect(DELETE_ACCOUNT({ id: '7', user_id: 'user-a' })).rejects.toThrow(
      'Account not found',
    )
  })

  it('scopes child deletes to the owner and requires ownership', async () => {
    queryMock
      .mockResolvedValueOnce(result([{ id: 7 }], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))

    await DELETE_ACCOUNT({ id: '7', user_id: 'user-a' })

    const sqlTexts = queryMock.mock.calls.map((call) => call[0].join('?'))
    expect(sqlTexts[0]).toContain('FROM accounts')
    expect(sqlTexts[0]).toContain('user_id')
    expect(sqlTexts[1]).toContain('DELETE FROM incomes')
    expect(sqlTexts[1]).toContain('user_id')
    expect(sqlTexts[2]).toContain('DELETE FROM expenses')
    expect(sqlTexts[2]).toContain('user_id')
    expect(sqlTexts[5]).toContain('DELETE FROM accounts')
    expect(queryMock.mock.calls[1].slice(1)).toEqual(['7', 'user-a'])
    expect(queryMock.mock.calls[2].slice(1)).toEqual(['7', 'user-a'])
  })
})
