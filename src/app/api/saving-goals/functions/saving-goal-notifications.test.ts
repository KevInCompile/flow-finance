import { beforeEach, describe, expect, it, vi } from 'vitest'

const { queryMock, withTransactionMock, createNotificationMock } = vi.hoisted(() => {
  const queryMock = vi.fn()
  const withTransactionMock = vi.fn(async (run: (query: typeof queryMock) => Promise<unknown>) =>
    run(queryMock),
  )
  const createNotificationMock = vi.fn()
  return { queryMock, withTransactionMock, createNotificationMock }
})

vi.mock('@/lib/db', () => ({
  withTransaction: (run: (query: typeof queryMock) => Promise<unknown>) => withTransactionMock(run),
  sql: queryMock,
}))

vi.mock('@/lib/notifications', () => ({
  createNotification: (...args: unknown[]) => createNotificationMock(...args),
  goalReachedDedupeKey: (id: number | string) => `goal_reached:${id}`,
}))

import { insertNewSavingGoal } from './insert-saving-goal'
import { updateSavingGoal } from './update-saving-goal'

function result(rows: unknown[] = [], rowCount = rows.length) {
  return { rows, rowCount }
}

describe('saving goal goal_reached notifications', () => {
  beforeEach(() => {
    queryMock.mockReset()
    withTransactionMock.mockClear()
    createNotificationMock.mockReset()
    createNotificationMock.mockResolvedValue({ id: 1 })
  })

  it('notifies when a new goal is created already at 100%', async () => {
    queryMock
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([{ id: 4, money_saved: 100, goal: 100, name_goal: 'Viaje' }], 1))

    await insertNewSavingGoal({
      moneySaved: 100,
      goal: 100,
      nameGoal: 'Viaje',
      user_id: 'user-a',
    })

    expect(createNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-a',
        type: 'goal_reached',
        href: '/private/saving-goals',
        dedupeKey: 'goal_reached:4',
      }),
    )
  })

  it('notifies idempotently when a contribution reaches the goal', async () => {
    queryMock
      .mockResolvedValueOnce(result([{ id: 5 }], 1))
      .mockResolvedValueOnce(result([{ id: 1 }], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(
        result([{ id: 5, money_saved: 200, goal: 200, name_goal: 'Laptop' }], 1),
      )

    await updateSavingGoal({ amount: 50, accountId: 1, savingGoalId: 5 }, 'user-a')

    expect(createNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-a',
        type: 'goal_reached',
        dedupeKey: 'goal_reached:5',
      }),
    )
  })

  it('does not notify when goal is not reached', async () => {
    queryMock
      .mockResolvedValueOnce(result([{ id: 5 }], 1))
      .mockResolvedValueOnce(result([{ id: 1 }], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(
        result([{ id: 5, money_saved: 50, goal: 200, name_goal: 'Laptop' }], 1),
      )

    await updateSavingGoal({ amount: 10, accountId: 1, savingGoalId: 5 }, 'user-a')
    expect(createNotificationMock).not.toHaveBeenCalled()
  })

  it('keeps contribution flow working if notification fails', async () => {
    createNotificationMock.mockRejectedValueOnce(new Error('notif down'))
    queryMock
      .mockResolvedValueOnce(result([{ id: 5 }], 1))
      .mockResolvedValueOnce(result([{ id: 1 }], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(
        result([{ id: 5, money_saved: 200, goal: 200, name_goal: 'Laptop' }], 1),
      )

    const updated = await updateSavingGoal({ amount: 50, accountId: 1, savingGoalId: 5 }, 'user-a')
    expect(updated).toEqual({ id: 5, money_saved: 200, goal: 200, name_goal: 'Laptop' })
  })
})
