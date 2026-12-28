export const AMOUNT_MODES = ['fixed', 'variable'] as const
export type AmountMode = (typeof AMOUNT_MODES)[number]

export const FREQUENCIES = ['weekly', 'biweekly', 'monthly', 'yearly'] as const
export type Frequency = (typeof FREQUENCIES)[number]

export const FIXED_EXPENSE_STATUSES = ['active', 'paused', 'ended'] as const
export type FixedExpenseStatus = (typeof FIXED_EXPENSE_STATUSES)[number]

export const RUN_STATUSES = ['charged', 'pending', 'skipped', 'missed', 'failed'] as const
export type RunStatus = (typeof RUN_STATUSES)[number]

export const RUN_REASONS = [
  'insufficient_balance',
  'variable_amount',
  'manual_confirmation',
  'account_deleted',
  'category_deleted',
  'grace_window_expired',
] as const
export type RunReason = (typeof RUN_REASONS)[number]

export type FixedExpenseRow = {
  id: number
  user_id: string
  account_id: number | null
  category_id: number | null
  name: string
  amount: string | number
  amount_mode: AmountMode
  frequency: Frequency
  anchor_day: number
  anchor_month: number | null
  start_date: string
  end_date: string | null
  auto_debit: boolean
  status: FixedExpenseStatus
  next_due_date: string
  remind_days_before: number
  created_at: string
  updated_at: string
}

export type FixedExpenseRunRow = {
  id: number
  fixed_expense_id: number
  user_id: string
  period_key: string
  due_date: string
  expected_amount: string | number
  charged_amount: string | number | null
  status: RunStatus
  reason: string | null
  expense_id: number | null
  processed_at: string
}

export type ProcessOutcome =
  | { kind: 'noop' }
  | { kind: 'reminder'; expense: FixedExpenseRow; dueDate: string }
  | {
      kind: 'run'
      expense: FixedExpenseRow
      run: FixedExpenseRunRow
      notification:
        | 'fixed_expense_charged'
        | 'fixed_expense_pending'
        | 'fixed_expense_failed'
        | null
    }

export const GRACE_WINDOW_DAYS = 7
export const FIXED_EXPENSE_HREF = '/private/fixed-expenses'
export const MAX_CATCHUP_ITERATIONS = 24
