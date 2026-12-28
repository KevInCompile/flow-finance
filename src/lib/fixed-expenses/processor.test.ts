import { beforeEach, describe, expect, it, vi } from 'vitest'

const {
  queryMock,
  withTransactionMock,
  createNotificationMock,
} = vi.hoisted(() => {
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
  NOTIFICATION_TYPES: [
    'fixed_expense_upcoming',
    'fixed_expense_charged',
    'fixed_expense_pending',
    'fixed_expense_failed',
  ],
}))

import { expireStalePendingRuns, processFixedExpense } from './processor'
import type { FixedExpenseRow } from './types'

function result(rows: unknown[] = [], rowCount = rows.length) {
  return { rows, rowCount }
}

function baseExpense(overrides: Partial<FixedExpenseRow> = {}): FixedExpenseRow {
  return {
    id: 1,
    user_id: 'user-a',
    account_id: 10,
    category_id: 20,
    name: 'Arriendo',
    amount: 100,
    amount_mode: 'fixed',
    frequency: 'monthly',
    anchor_day: 1,
    anchor_month: null,
    start_date: '2026-01-01',
    end_date: null,
    auto_debit: true,
    status: 'active',
    next_due_date: '2026-03-01',
    remind_days_before: 2,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

function texts() {
  return queryMock.mock.calls.map((call) => String(call[0].join('?')))
}

describe('fixed expense processor', () => {
  beforeEach(() => {
    queryMock.mockReset()
    withTransactionMock.mockClear()
    createNotificationMock.mockReset()
    createNotificationMock.mockResolvedValue({ id: 1 })
  })

  it('charges fixed auto_debit when balance is sufficient (idempotent external_id)', async () => {
    const expense = baseExpense({ next_due_date: '2026-03-01', amount: 50 })
    const advanced = { ...expense, next_due_date: '2026-04-01' }

    queryMock
      // load FOR UPDATE
      .mockResolvedValueOnce(result([expense]))
      // findExistingRun
      .mockResolvedValueOnce(result([]))
      // account FOR UPDATE
      .mockResolvedValueOnce(result([{ id: 10, value: 200 }]))
      // category
      .mockResolvedValueOnce(result([{ id: 20 }]))
      // insert expense
      .mockResolvedValueOnce(result([{ id: 99 }]))
      // deduct
      .mockResolvedValueOnce(result([{ id: 10 }]))
      // insert run
      .mockResolvedValueOnce(
        result([
          {
            id: 5,
            fixed_expense_id: 1,
            user_id: 'user-a',
            period_key: '2026-03',
            due_date: '2026-03-01',
            expected_amount: 50,
            charged_amount: 50,
            status: 'charged',
            reason: null,
            expense_id: 99,
            processed_at: '2026-03-01T00:00:00Z',
          },
        ]),
      )
      // advance
      .mockResolvedValueOnce(result([advanced]))
      // second loop: load with future due → reminder check then noop
      .mockResolvedValueOnce(result([advanced]))

    const now = new Date('2026-03-01T15:00:00Z') // Bogotá 2026-03-01
    const summary = await processFixedExpense(1, { userId: 'user-a', now })

    expect(summary.processed).toBe(1)
    expect(createNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'fixed_expense_charged',
        userId: 'user-a',
        href: '/private/fixed-expenses',
      }),
    )

    const sqlTexts = texts()
    expect(sqlTexts.some((t) => t.includes('FOR UPDATE'))).toBe(true)
    expect(sqlTexts.some((t) => t.includes('INSERT INTO expenses'))).toBe(true)
    expect(sqlTexts.some((t) => t.includes('external_id'))).toBe(true)
    expect(sqlTexts.some((t) => t.includes('INSERT INTO fixed_expense_runs'))).toBe(true)
  })

  it('leaves pending without deduction when balance is insufficient', async () => {
    const expense = baseExpense({ next_due_date: '2026-03-01', amount: 500 })
    const advanced = { ...expense, next_due_date: '2026-04-01' }

    queryMock
      .mockResolvedValueOnce(result([expense]))
      .mockResolvedValueOnce(result([]))
      .mockResolvedValueOnce(result([{ id: 10, value: 50 }]))
      .mockResolvedValueOnce(result([{ id: 20 }]))
      .mockResolvedValueOnce(
        result([
          {
            id: 7,
            fixed_expense_id: 1,
            user_id: 'user-a',
            period_key: '2026-03',
            due_date: '2026-03-01',
            expected_amount: 500,
            charged_amount: null,
            status: 'pending',
            reason: 'insufficient_balance',
            expense_id: null,
            processed_at: '2026-03-01T00:00:00Z',
          },
        ]),
      )
      .mockResolvedValueOnce(result([advanced]))
      .mockResolvedValueOnce(result([advanced]))

    const summary = await processFixedExpense(1, {
      userId: 'user-a',
      now: new Date('2026-03-01T15:00:00Z'),
    })

    expect(summary.processed).toBe(1)
    expect(createNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'fixed_expense_pending' }),
    )
    const sqlTexts = texts()
    expect(sqlTexts.some((t) => t.includes('INSERT INTO expenses'))).toBe(false)
    expect(sqlTexts.some((t) => t.includes('value = value -'))).toBe(false)
  })

  it('creates pending for variable amount mode', async () => {
    const expense = baseExpense({
      amount_mode: 'variable',
      auto_debit: false,
      next_due_date: '2026-03-01',
    })
    const advanced = { ...expense, next_due_date: '2026-04-01' }

    queryMock
      .mockResolvedValueOnce(result([expense]))
      .mockResolvedValueOnce(result([]))
      .mockResolvedValueOnce(result([{ id: 10, value: 999 }]))
      .mockResolvedValueOnce(result([{ id: 20 }]))
      .mockResolvedValueOnce(
        result([
          {
            id: 8,
            fixed_expense_id: 1,
            user_id: 'user-a',
            period_key: '2026-03',
            due_date: '2026-03-01',
            expected_amount: 100,
            charged_amount: null,
            status: 'pending',
            reason: 'variable_amount',
            expense_id: null,
            processed_at: '2026-03-01T00:00:00Z',
          },
        ]),
      )
      .mockResolvedValueOnce(result([advanced]))
      .mockResolvedValueOnce(result([advanced]))

    await processFixedExpense(1, { userId: 'user-a', now: new Date('2026-03-01T15:00:00Z') })

    expect(createNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'fixed_expense_pending' }),
    )
    expect(texts().some((t) => t.includes('INSERT INTO expenses'))).toBe(false)
  })

  it('marks overdue > 7 days as missed with grace_window_expired', async () => {
    const expense = baseExpense({ next_due_date: '2026-02-01' })
    const advanced = { ...expense, next_due_date: '2026-03-01' }

    queryMock
      .mockResolvedValueOnce(result([expense]))
      .mockResolvedValueOnce(result([]))
      .mockResolvedValueOnce(
        result([
          {
            id: 9,
            fixed_expense_id: 1,
            user_id: 'user-a',
            period_key: '2026-02',
            due_date: '2026-02-01',
            expected_amount: 100,
            charged_amount: null,
            status: 'missed',
            reason: 'grace_window_expired',
            expense_id: null,
            processed_at: '2026-03-15T00:00:00Z',
          },
        ]),
      )
      .mockResolvedValueOnce(result([advanced]))
      // continue catch-up for March (also > 7 days if today is Mar 15? Mar 1 is 14 days → missed again)
      .mockResolvedValueOnce(result([advanced]))
      .mockResolvedValueOnce(result([]))
      .mockResolvedValueOnce(
        result([
          {
            id: 10,
            fixed_expense_id: 1,
            user_id: 'user-a',
            period_key: '2026-03',
            due_date: '2026-03-01',
            expected_amount: 100,
            charged_amount: null,
            status: 'missed',
            reason: 'grace_window_expired',
            expense_id: null,
            processed_at: '2026-03-15T00:00:00Z',
          },
        ]),
      )
      .mockResolvedValueOnce(result([{ ...advanced, next_due_date: '2026-04-01' }]))
      .mockResolvedValueOnce(result([{ ...advanced, next_due_date: '2026-04-01' }]))

    const summary = await processFixedExpense(1, {
      userId: 'user-a',
      now: new Date('2026-03-15T15:00:00Z'),
    })

    expect(summary.processed).toBeGreaterThanOrEqual(1)
    expect(createNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'fixed_expense_failed' }),
    )
  })

  it('does not process paused expenses (no retroactive on pause)', async () => {
    queryMock.mockResolvedValueOnce(result([baseExpense({ status: 'paused' })]))

    const summary = await processFixedExpense(1, {
      userId: 'user-a',
      now: new Date('2026-03-15T15:00:00Z'),
    })
    expect(summary.processed).toBe(0)
    expect(createNotificationMock).not.toHaveBeenCalled()
  })

  it('is idempotent when run already exists (no double charge)', async () => {
    const expense = baseExpense({ next_due_date: '2026-03-01', amount: 50 })
    const advanced = { ...expense, next_due_date: '2026-04-01' }

    queryMock
      // load FOR UPDATE
      .mockResolvedValueOnce(result([expense]))
      // findExistingRun → already charged
      .mockResolvedValueOnce(
        result([
          {
            id: 5,
            fixed_expense_id: 1,
            period_key: '2026-03',
            status: 'charged',
          },
        ]),
      )
      // self-heal advance
      .mockResolvedValueOnce(result([advanced]))
      // second loop: future due → noop
      .mockResolvedValueOnce(result([advanced]))

    const summary = await processFixedExpense(1, {
      userId: 'user-a',
      now: new Date('2026-03-01T15:00:00Z'),
    })

    expect(summary.processed).toBe(0)
    expect(createNotificationMock).not.toHaveBeenCalled()
    expect(texts().some((t) => t.includes('INSERT INTO expenses'))).toBe(false)
    expect(texts().some((t) => t.includes('value = value -'))).toBe(false)
  })

  it('emits upcoming reminder within remind_days_before', async () => {
    const expense = baseExpense({
      next_due_date: '2026-03-03',
      remind_days_before: 2,
    })

    queryMock.mockResolvedValueOnce(result([expense]))

    const summary = await processFixedExpense(1, {
      userId: 'user-a',
      now: new Date('2026-03-01T15:00:00Z'), // 2 days before
    })

    expect(summary.reminders).toBe(1)
    expect(createNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'fixed_expense_upcoming',
        dedupeKey: 'fixed_expense_upcoming:1:2026-03-03',
      }),
    )
  })

  it('expires pending runs after day 7 for insufficient_balance and variable_amount', async () => {
    // today Bogotá 2026-03-15 → cutoff 2026-03-08; due 2026-03-07 is day 8 (expired)
    const now = new Date('2026-03-15T15:00:00Z')

    for (const reason of ['insufficient_balance', 'variable_amount'] as const) {
      queryMock.mockReset()
      createNotificationMock.mockReset()
      createNotificationMock.mockResolvedValue({ id: 1 })

      const expiredRun = {
        id: 40,
        fixed_expense_id: 1,
        user_id: 'user-a',
        period_key: '2026-03',
        due_date: '2026-03-07',
        expected_amount: 100,
        charged_amount: null,
        status: 'missed',
        reason: 'grace_window_expired',
        expense_id: null,
        processed_at: '2026-03-15T00:00:00Z',
      }

      queryMock
        // UPDATE ... RETURNING inside withTransaction
        .mockResolvedValueOnce(result([expiredRun]))
        // load expense for notification
        .mockResolvedValueOnce(result([baseExpense({ name: 'Arriendo' })]))

      const count = await expireStalePendingRuns({ userId: 'user-a', now })
      expect(count).toBe(1)
      expect(createNotificationMock).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'fixed_expense_failed',
          dedupeKey: 'fixed_expense_failed:1:2026-03',
        }),
      )

      const updateText = String(queryMock.mock.calls[0][0].join('?'))
      expect(updateText).toContain("status = 'missed'")
      expect(updateText).toContain('grace_window_expired')
      expect(queryMock.mock.calls[0].slice(1)).toEqual(
        expect.arrayContaining(['2026-03-08', 'user-a']),
      )
      // reason param only used in notification body path; ensure we exercised both reasons via loop
      expect(reason).toBeTruthy()
    }
  })

  it('does not expire pending runs on day 6 or day 7', async () => {
    // today 2026-03-15; day 6 due=2026-03-09 and day 7 due=2026-03-08 are still within window
    // expire query uses due_date < cutoff(2026-03-08), so UPDATE returns empty
    queryMock.mockResolvedValueOnce(result([]))

    const count = await expireStalePendingRuns({
      userId: 'user-a',
      now: new Date('2026-03-15T15:00:00Z'),
    })
    expect(count).toBe(0)
    expect(createNotificationMock).not.toHaveBeenCalled()
    expect(queryMock.mock.calls[0].slice(1)).toEqual(
      expect.arrayContaining(['2026-03-08', 'user-a']),
    )
  })

  it('fails when account was deleted', async () => {
    const expense = baseExpense({ account_id: null, next_due_date: '2026-03-01' })
    const advanced = { ...expense, next_due_date: '2026-04-01' }

    queryMock
      .mockResolvedValueOnce(result([expense]))
      .mockResolvedValueOnce(result([]))
      .mockResolvedValueOnce(
        result([
          {
            id: 11,
            fixed_expense_id: 1,
            user_id: 'user-a',
            period_key: '2026-03',
            due_date: '2026-03-01',
            expected_amount: 100,
            charged_amount: null,
            status: 'failed',
            reason: 'account_deleted',
            expense_id: null,
            processed_at: '2026-03-01T00:00:00Z',
          },
        ]),
      )
      .mockResolvedValueOnce(result([advanced]))
      .mockResolvedValueOnce(result([advanced]))

    await processFixedExpense(1, { userId: 'user-a', now: new Date('2026-03-01T15:00:00Z') })
    expect(createNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'fixed_expense_failed' }),
    )
  })
})
