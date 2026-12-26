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

import { deleteSavingGoal } from './delete-saving-goal'

function result(rows: unknown[] = [], rowCount = rows.length) {
  return { rows, rowCount }
}

describe('deleteSavingGoal', () => {
  beforeEach(() => {
    queryMock.mockReset()
    withTransactionMock.mockClear()
  })

  it('rejects when the saving goal is not owned by the user', async () => {
    queryMock.mockResolvedValueOnce(result([], 0))

    await expect(deleteSavingGoal('10', 'user-a')).rejects.toThrow('Saving goal not found')
    expect(withTransactionMock).toHaveBeenCalledTimes(1)
    expect(queryMock).toHaveBeenCalledTimes(1)
  })

  it('refunds each contribution only to the originating owned account and deletes scoped rows', async () => {
    queryMock
      .mockResolvedValueOnce(result([{ id: 10 }], 1))
      .mockResolvedValueOnce(
        result(
          [
            { account_id: 1, amount: 50 },
            { account_id: 2, amount: 25 },
          ],
          2,
        ),
      )
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))

    await deleteSavingGoal('10', 'user-a')

    const sqlTexts = queryMock.mock.calls.map((call) => call[0].join('?'))

    expect(sqlTexts[0]).toContain('FROM saving_goals')
    expect(sqlTexts[0]).toContain('user_id')
    expect(queryMock.mock.calls[0].slice(1)).toEqual(['10', 'user-a'])

    expect(sqlTexts[2]).toContain('UPDATE accounts')
    expect(sqlTexts[2]).toContain('user_id')
    expect(queryMock.mock.calls[2].slice(1)).toEqual([50, 1, 'user-a'])

    expect(sqlTexts[3]).toContain('UPDATE accounts')
    expect(queryMock.mock.calls[3].slice(1)).toEqual([25, 2, 'user-a'])

    expect(sqlTexts[4]).toContain('DELETE FROM saving_goals_register')
    expect(sqlTexts[5]).toContain('DELETE FROM saving_goals')
    expect(sqlTexts[5]).toContain('user_id')
    expect(queryMock.mock.calls[5].slice(1)).toEqual(['10', 'user-a'])
  })

  it('rolls back when an account refund is not owned', async () => {
    queryMock
      .mockResolvedValueOnce(result([{ id: 10 }], 1))
      .mockResolvedValueOnce(result([{ account_id: 99, amount: 40 }], 1))
      .mockResolvedValueOnce(result([], 0))

    await expect(deleteSavingGoal('10', 'user-a')).rejects.toThrow('Account not found')
  })
})
