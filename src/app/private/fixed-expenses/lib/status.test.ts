import { describe, expect, it } from 'vitest'
import type { FixedExpenseRow, FixedExpenseRunRow } from '@/lib/fixed-expenses/types'
import {
  formatMonthYearBogota,
  formatShortDue,
  graceDeadlineYmd,
  isAutomaticExpense,
  resolveUiStatus,
  runForCurrentPeriod,
} from './status'

function expense(overrides: Partial<FixedExpenseRow> = {}): FixedExpenseRow {
  return {
    id: 1,
    user_id: 'u1',
    account_id: 10,
    category_id: 20,
    name: 'Internet',
    amount: 50000,
    amount_mode: 'fixed',
    frequency: 'monthly',
    anchor_day: 5,
    anchor_month: null,
    start_date: '2026-01-01',
    end_date: null,
    auto_debit: true,
    status: 'active',
    next_due_date: '2026-12-05',
    remind_days_before: 2,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function run(overrides: Partial<FixedExpenseRunRow> = {}): FixedExpenseRunRow {
  return {
    id: 100,
    fixed_expense_id: 1,
    user_id: 'u1',
    period_key: '2026-12',
    due_date: '2026-12-05',
    expected_amount: 50000,
    charged_amount: null,
    status: 'pending',
    reason: null,
    expense_id: null,
    processed_at: '2026-12-05T00:00:00.000Z',
    ...overrides,
  }
}

describe('fixed expense UI status', () => {
  it('detects automatic vs manual modes', () => {
    expect(isAutomaticExpense(expense())).toBe(true)
    expect(isAutomaticExpense(expense({ auto_debit: false }))).toBe(false)
    expect(isAutomaticExpense(expense({ amount_mode: 'variable', auto_debit: false }))).toBe(
      false,
    )
  })

  it('maps charged, paused, missed and insufficient states', () => {
    expect(resolveUiStatus(expense({ status: 'paused' }), null).kind).toBe('paused')
    expect(resolveUiStatus(expense(), run({ status: 'charged', charged_amount: 50000 })).kind).toBe(
      'paid',
    )
    expect(resolveUiStatus(expense(), run({ status: 'missed' })).kind).toBe('missed')
    expect(
      resolveUiStatus(
        expense(),
        run({ status: 'pending', reason: 'insufficient_balance' }),
        '2026-12-05',
      ).kind,
    ).toBe('insufficient')
  })

  it('marks overdue days inside the 7-day grace window', () => {
    const status = resolveUiStatus(
      expense(),
      run({ due_date: '2026-12-01', status: 'pending' }),
      '2026-12-04',
    )
    expect(status.kind).toBe('overdue')
    expect(status.label).toBe('Atrasado · 3 días')
    expect(status.subtext).toMatch(/Tienes hasta el .+ para pagarlo/)
    expect(graceDeadlineYmd('2026-12-01')).toBe('2026-12-08')
  })

  it('formats month chip and short due dates', () => {
    expect(formatShortDue('2026-12-05')).toMatch(/05\s+dic/i)
    const month = formatMonthYearBogota(new Date('2026-12-28T18:00:00.000Z'))
    expect(month).toMatch(/Diciembre 2026/i)
  })

  it('keeps pending runs across month/year within the grace window', () => {
    const item = expense({
      anchor_day: 28,
      next_due_date: '2027-01-28',
    })
    const decemberPending = run({
      id: 201,
      period_key: '2026-12',
      due_date: '2026-12-28',
      status: 'pending',
    })
    const selected = runForCurrentPeriod(item, [decemberPending], '2027-01-02')
    expect(selected).toEqual(decemberPending)
    expect(formatShortDue(String(selected?.due_date))).toMatch(/28\s+dic/i)

    const status = resolveUiStatus(item, selected, '2027-01-02')
    expect(status.kind).toBe('overdue')
    expect(status.label).toBe('Atrasado · 5 días')
  })
})
