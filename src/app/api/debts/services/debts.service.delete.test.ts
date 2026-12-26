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

import { DELETE_DEBTS } from './debts.service'

function result(rows: unknown[] = [], rowCount = rows.length) {
  return { rows, rowCount }
}

describe('DELETE_DEBTS', () => {
  beforeEach(() => {
    queryMock.mockReset()
    withTransactionMock.mockClear()
  })

  it('rejects when the debt is not owned', async () => {
    queryMock.mockResolvedValueOnce(result([], 0))

    await expect(DELETE_DEBTS('user-a', 4)).rejects.toThrow('Debt not found')
  })

  it('deletes child payments and the debt only for the owner', async () => {
    queryMock
      .mockResolvedValueOnce(result([{ id: 4 }], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))

    await DELETE_DEBTS('user-a', 4)

    const sqlTexts = queryMock.mock.calls.map((call) => call[0].join('?'))
    expect(sqlTexts[0]).toContain('FROM debts')
    expect(sqlTexts[0]).toContain('user_id')
    expect(sqlTexts[1]).toContain('DELETE FROM payments')
    expect(sqlTexts[1]).toContain('user_id')
    expect(sqlTexts[2]).toContain('DELETE FROM debts')
    expect(queryMock.mock.calls[2].slice(1)).toEqual([4, 'user-a'])
  })
})
