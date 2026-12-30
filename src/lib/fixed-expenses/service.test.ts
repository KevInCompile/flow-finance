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
}))

import {
  confirmFixedExpenseRun,
  createFixedExpense,
  skipFixedExpenseRun,
  updateFixedExpense,
} from './service'

function result(rows: unknown[] = [], rowCount = rows.length) {
  return { rows, rowCount }
}

describe('fixed expense service', () => {
  beforeEach(() => {
    queryMock.mockReset()
    withTransactionMock.mockClear()
    createNotificationMock.mockReset()
    createNotificationMock.mockResolvedValue({ id: 1 })
  })

  it('creates with next_due_date from today when start_date is in the past (no retroactive)', async () => {
    queryMock
      .mockResolvedValueOnce(result([{ id: 1 }]))
      .mockResolvedValueOnce(result([{ id: 2 }]))
      .mockResolvedValueOnce(
        result([
          {
            id: 3,
            user_id: 'user-a',
            next_due_date: '2026-04-10',
            start_date: '2025-01-10',
            status: 'active',
          },
        ]),
      )

    const created = await createFixedExpense({
      userId: 'user-a',
      accountId: 1,
      categoryId: 2,
      name: 'Netflix',
      amount: 40,
      amountMode: 'fixed',
      frequency: 'monthly',
      anchorDay: 10,
      startDate: '2025-01-10',
      autoDebit: true,
      now: new Date('2026-03-15T15:00:00Z'),
    })

    expect(created.next_due_date).toBe('2026-04-10')
    const insertCall = queryMock.mock.calls.find((call) =>
      String(call[0].join('?')).includes('INSERT INTO fixed_expenses'),
    )
    expect(insertCall?.slice(1)).toEqual(
      expect.arrayContaining(['user-a', 1, 2, 'Netflix', 40, 'fixed', 'monthly', 10]),
    )
    // next_due should be April 10 (not Jan 2025)
    expect(insertCall?.includes('2026-04-10') || insertCall?.slice(1).includes('2026-04-10')).toBe(
      true,
    )
    const categoryLock = queryMock.mock.calls.find((call) =>
      String(call[0].join('?')).includes('FROM categories'),
    )
    expect(String(categoryLock?.[0].join('?'))).toContain('FOR KEY SHARE')
    expect(String(categoryLock?.[0].join('?'))).not.toContain('FOR UPDATE')
  })

  it('locks the category row when a fixed expense changes category', async () => {
    queryMock
      .mockResolvedValueOnce(
        result([
          {
            id: 1,
            user_id: 'user-a',
            account_id: 10,
            category_id: 20,
            name: 'Gym',
            amount: 80,
            amount_mode: 'fixed',
            frequency: 'monthly',
            anchor_day: 5,
            anchor_month: null,
            start_date: '2025-01-05',
            end_date: null,
            auto_debit: true,
            status: 'paused',
            next_due_date: '2025-06-05',
            remind_days_before: 2,
          },
        ]),
      )
      .mockResolvedValueOnce(result([{ id: 21 }]))
      .mockResolvedValueOnce(result([{ id: 1, category_id: 21, status: 'paused' }]))

    await updateFixedExpense(1, 'user-a', { categoryId: 21 })

    const categoryLock = queryMock.mock.calls.find((call) =>
      String(call[0].join('?')).includes('FROM categories'),
    )
    expect(String(categoryLock?.[0].join('?'))).toContain('FOR KEY SHARE')
    expect(String(categoryLock?.[0].join('?'))).not.toContain('FOR UPDATE')
    expect(categoryLock?.slice(1)).toEqual([21, 'user-a'])
  })

  it('does not recheck the category when the update keeps the same category', async () => {
    queryMock
      .mockResolvedValueOnce(
        result([
          {
            id: 1,
            user_id: 'user-a',
            account_id: 10,
            category_id: 20,
            name: 'Gym',
            amount: 80,
            amount_mode: 'fixed',
            frequency: 'monthly',
            anchor_day: 5,
            anchor_month: null,
            start_date: '2025-01-05',
            end_date: null,
            auto_debit: true,
            status: 'paused',
            next_due_date: '2025-06-05',
            remind_days_before: 2,
          },
        ]),
      )
      .mockResolvedValueOnce(result([{ id: 1, category_id: 20, name: 'Gym plus' }]))

    await updateFixedExpense(1, 'user-a', { categoryId: 20, name: 'Gym plus' })

    const categoryChecks = queryMock.mock.calls.filter((call) =>
      String(call[0].join('?')).includes('FROM categories'),
    )
    expect(categoryChecks).toHaveLength(0)
  })

  it('resume from paused recalculates next_due from today without retroactive charges', async () => {
    queryMock
      .mockResolvedValueOnce(
        result([
          {
            id: 1,
            user_id: 'user-a',
            account_id: 10,
            category_id: 20,
            name: 'Gym',
            amount: 80,
            amount_mode: 'fixed',
            frequency: 'monthly',
            anchor_day: 5,
            anchor_month: null,
            start_date: '2025-01-05',
            end_date: null,
            auto_debit: true,
            status: 'paused',
            next_due_date: '2025-06-05',
            remind_days_before: 2,
          },
        ]),
      )
      .mockResolvedValueOnce(
        result([
          {
            id: 1,
            status: 'active',
            next_due_date: '2026-04-05',
          },
        ]),
      )

    const updated = await updateFixedExpense(
      1,
      'user-a',
      { status: 'active' },
      new Date('2026-03-15T15:00:00Z'),
    )

    expect(updated?.status).toBe('active')
    const updateCall = queryMock.mock.calls.find((call) =>
      String(call[0].join('?')).includes('UPDATE fixed_expenses'),
    )
    expect(updateCall?.slice(1)).toEqual(expect.arrayContaining(['2026-04-05', 'active']))
  })

  it('confirm deducts actual amount for variable pending runs', async () => {
    queryMock
      .mockResolvedValueOnce(
        result([
          {
            id: 9,
            fixed_expense_id: 1,
            user_id: 'user-a',
            period_key: '2026-03',
            due_date: '2026-03-01',
            expected_amount: 100,
            status: 'pending',
            reason: 'variable_amount',
          },
        ]),
      )
      .mockResolvedValueOnce(
        result([
          {
            id: 1,
            user_id: 'user-a',
            account_id: 10,
            category_id: 20,
            name: 'Servicios',
            amount: 100,
          },
        ]),
      )
      .mockResolvedValueOnce(result([{ id: 10, value: 500 }]))
      .mockResolvedValueOnce(result([{ id: 20 }]))
      .mockResolvedValueOnce(result([{ id: 77 }]))
      .mockResolvedValueOnce(result([{ id: 10 }]))
      .mockResolvedValueOnce(
        result([
          {
            id: 9,
            status: 'charged',
            charged_amount: 123.45,
            expense_id: 77,
            period_key: '2026-03',
            due_date: '2026-03-01',
            expected_amount: 100,
            user_id: 'user-a',
            fixed_expense_id: 1,
          },
        ]),
      )

    const run = await confirmFixedExpenseRun(9, 'user-a', 123.45, new Date('2026-03-05T15:00:00Z'))
    expect(run.status).toBe('charged')
    expect(Number(run.charged_amount)).toBe(123.45)

    const texts = queryMock.mock.calls.map((call) => String(call[0].join('?')))
    expect(texts.some((t) => t.includes('value = value -'))).toBe(true)
    expect(createNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'fixed_expense_charged' }),
    )
  })

  it('skip marks pending run as skipped scoped by user_id', async () => {
    queryMock
      .mockResolvedValueOnce(
        result([
          {
            id: 4,
            fixed_expense_id: 1,
            user_id: 'user-a',
            due_date: '2026-03-14',
            status: 'pending',
            reason: 'manual_confirmation',
          },
        ]),
      )
      .mockResolvedValueOnce(result([{ id: 4, status: 'skipped', user_id: 'user-a' }]))

    const run = await skipFixedExpenseRun(4, 'user-a', new Date('2026-03-15T15:00:00Z'))
    expect(run.status).toBe('skipped')
    expect(queryMock.mock.calls[0].slice(1)).toEqual([4, 'user-a'])
  })

  it('confirm rejects runs owned by another user (anti-IDOR)', async () => {
    queryMock.mockResolvedValueOnce(result([]))

    await expect(confirmFixedExpenseRun(9, 'attacker', 10)).rejects.toThrow('Not found')
  })

  it('allows confirm on day 6 and day 7, rejects on day 8 after marking missed', async () => {
    const pendingRun = {
      id: 9,
      fixed_expense_id: 1,
      user_id: 'user-a',
      period_key: '2026-03',
      due_date: '2026-03-09', // day 6 when today=2026-03-15
      expected_amount: 100,
      status: 'pending',
      reason: 'insufficient_balance',
    }
    const expense = {
      id: 1,
      user_id: 'user-a',
      account_id: 10,
      category_id: 20,
      name: 'Arriendo',
      amount: 100,
    }

    // Day 6 — still confirmable
    queryMock
      .mockResolvedValueOnce(result([pendingRun]))
      .mockResolvedValueOnce(result([expense]))
      .mockResolvedValueOnce(result([{ id: 10, value: 500 }]))
      .mockResolvedValueOnce(result([{ id: 20 }]))
      .mockResolvedValueOnce(result([{ id: 77 }]))
      .mockResolvedValueOnce(result([{ id: 10 }]))
      .mockResolvedValueOnce(result([{ ...pendingRun, status: 'charged', charged_amount: 100 }]))

    await expect(
      confirmFixedExpenseRun(9, 'user-a', undefined, new Date('2026-03-15T15:00:00Z')),
    ).resolves.toMatchObject({ status: 'charged' })

    // Day 7 — still confirmable
    queryMock.mockReset()
    createNotificationMock.mockReset()
    createNotificationMock.mockResolvedValue({ id: 1 })
    queryMock
      .mockResolvedValueOnce(result([{ ...pendingRun, due_date: '2026-03-08' }]))
      .mockResolvedValueOnce(result([expense]))
      .mockResolvedValueOnce(result([{ id: 10, value: 500 }]))
      .mockResolvedValueOnce(result([{ id: 20 }]))
      .mockResolvedValueOnce(result([{ id: 78 }]))
      .mockResolvedValueOnce(result([{ id: 10 }]))
      .mockResolvedValueOnce(
        result([{ ...pendingRun, due_date: '2026-03-08', status: 'charged', charged_amount: 100 }]),
      )

    await expect(
      confirmFixedExpenseRun(9, 'user-a', undefined, new Date('2026-03-15T15:00:00Z')),
    ).resolves.toMatchObject({ status: 'charged' })

    // Day 8 — expire + reject
    queryMock.mockReset()
    createNotificationMock.mockReset()
    createNotificationMock.mockResolvedValue({ id: 1 })
    queryMock
      .mockResolvedValueOnce(result([{ ...pendingRun, due_date: '2026-03-07' }]))
      .mockResolvedValueOnce(result([expense]))
      .mockResolvedValueOnce(
        result([
          {
            ...pendingRun,
            due_date: '2026-03-07',
            status: 'missed',
            reason: 'grace_window_expired',
          },
        ]),
      )

    await expect(
      confirmFixedExpenseRun(9, 'user-a', undefined, new Date('2026-03-15T15:00:00Z')),
    ).rejects.toThrow(/grace_window_expired/)
    expect(createNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'fixed_expense_failed' }),
    )
  })

  it('rejects skip after day 7 and marks missed for variable_amount', async () => {
    queryMock
      .mockResolvedValueOnce(
        result([
          {
            id: 4,
            fixed_expense_id: 1,
            user_id: 'user-a',
            period_key: '2026-03',
            due_date: '2026-03-07',
            status: 'pending',
            reason: 'variable_amount',
          },
        ]),
      )
      .mockResolvedValueOnce(
        result([
          {
            id: 4,
            status: 'missed',
            reason: 'grace_window_expired',
            fixed_expense_id: 1,
            period_key: '2026-03',
            due_date: '2026-03-07',
            user_id: 'user-a',
          },
        ]),
      )
      .mockResolvedValueOnce(result([{ id: 1, user_id: 'user-a', name: 'Servicios' }]))

    await expect(
      skipFixedExpenseRun(4, 'user-a', new Date('2026-03-15T15:00:00Z')),
    ).rejects.toThrow(/grace_window_expired/)
    expect(createNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'fixed_expense_failed' }),
    )
  })

  it('allows skip on day 7', async () => {
    queryMock
      .mockResolvedValueOnce(
        result([
          {
            id: 4,
            fixed_expense_id: 1,
            user_id: 'user-a',
            due_date: '2026-03-08',
            status: 'pending',
            reason: 'variable_amount',
          },
        ]),
      )
      .mockResolvedValueOnce(result([{ id: 4, status: 'skipped', user_id: 'user-a' }]))

    await expect(
      skipFixedExpenseRun(4, 'user-a', new Date('2026-03-15T15:00:00Z')),
    ).resolves.toMatchObject({ status: 'skipped' })
  })
})
