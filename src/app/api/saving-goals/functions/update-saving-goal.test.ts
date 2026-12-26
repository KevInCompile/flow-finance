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

import { updateSavingGoal } from './update-saving-goal'

function result(rows: unknown[] = [], rowCount = rows.length) {
  return { rows, rowCount }
}

describe('updateSavingGoal', () => {
  beforeEach(() => {
    queryMock.mockReset()
    withTransactionMock.mockClear()
  })

  it('rejects when the saving goal is not owned', async () => {
    queryMock.mockResolvedValueOnce(result([], 0))

    await expect(
      updateSavingGoal({ amount: 10, accountId: 1, savingGoalId: 5 }, 'user-a'),
    ).rejects.toThrow('Saving goal not found')
  })

  it('rejects when the account is not owned', async () => {
    queryMock.mockResolvedValueOnce(result([{ id: 5 }], 1)).mockResolvedValueOnce(result([], 0))

    await expect(
      updateSavingGoal({ amount: 10, accountId: 1, savingGoalId: 5 }, 'user-a'),
    ).rejects.toThrow('Account not found')
  })

  it('updates balances only for owned goal and account inside a transaction', async () => {
    queryMock
      .mockResolvedValueOnce(result([{ id: 5 }], 1))
      .mockResolvedValueOnce(result([{ id: 1 }], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([{ id: 5, money_saved: 110 }], 1))

    const updated = await updateSavingGoal(
      { amount: '10', accountId: 1, savingGoalId: 5 },
      'user-a',
    )

    expect(updated).toEqual({ id: 5, money_saved: 110 })
    expect(withTransactionMock).toHaveBeenCalledTimes(1)

    const sqlTexts = queryMock.mock.calls.map((call) => call[0].join('?'))
    expect(sqlTexts[0]).toContain('FROM saving_goals')
    expect(sqlTexts[1]).toContain('FROM accounts')
    expect(sqlTexts[3]).toContain('UPDATE accounts')
    expect(sqlTexts[3]).toContain('user_id')
    expect(sqlTexts[4]).toContain('UPDATE saving_goals')
    expect(sqlTexts[4]).toContain('user_id')
  })
})
