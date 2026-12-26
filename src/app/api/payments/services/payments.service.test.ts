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

import { DELETE_OWNED_PAYMENT, VERIFY_DEBT_OWNERSHIP } from './payments.service'

function result(rows: unknown[] = [], rowCount = rows.length) {
  return { rows, rowCount }
}

describe('payments ownership helpers', () => {
  beforeEach(() => {
    queryMock.mockReset()
    withTransactionMock.mockClear()
  })

  it('VERIFY_DEBT_OWNERSHIP scopes by user_id', async () => {
    queryMock.mockResolvedValueOnce(result([{ id: 3 }], 1))

    const owned = await VERIFY_DEBT_OWNERSHIP(3, 'user-a')
    expect(owned.rowCount).toBe(1)

    const sqlText = queryMock.mock.calls[0][0].join('?')
    expect(sqlText).toContain('FROM debts')
    expect(sqlText).toContain('user_id')
    expect(queryMock.mock.calls[0].slice(1)).toEqual([3, 'user-a'])
  })

  it('DELETE_OWNED_PAYMENT rejects payments for other users debts', async () => {
    queryMock.mockResolvedValueOnce(result([], 0))

    await expect(DELETE_OWNED_PAYMENT('9', 'user-a')).rejects.toThrow('Payment not found')
  })

  it('DELETE_OWNED_PAYMENT deletes via owned debt join', async () => {
    queryMock
      .mockResolvedValueOnce(result([{ id: 9, debts_id: 3, pay_value: 100 }], 1))
      .mockResolvedValueOnce(result([], 1))

    await DELETE_OWNED_PAYMENT('9', 'user-a')

    const sqlTexts = queryMock.mock.calls.map((call) => call[0].join('?'))
    expect(sqlTexts[0]).toContain('INNER JOIN debts')
    expect(sqlTexts[0]).toContain('user_id')
    expect(sqlTexts[1]).toContain('DELETE FROM payments')
    expect(sqlTexts[1]).toContain('USING debts')
    expect(sqlTexts[1]).toContain('user_id')
    expect(queryMock.mock.calls[1].slice(1)).toEqual(['9', 'user-a'])
  })
})
