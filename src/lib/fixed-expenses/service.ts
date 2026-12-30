import { sql, withTransaction } from '@/lib/db'
import {
  computeNextDueDate,
  expenseExternalId,
  isPastGraceWindow,
  todayBogota,
  type DueSchedule,
} from './dates'
import {
  notifyFixedExpenseCharged,
  notifyFixedExpenseFailed,
} from './notifications'
import {
  GRACE_WINDOW_DAYS,
  type AmountMode,
  type FixedExpenseRow,
  type FixedExpenseRunRow,
  type FixedExpenseStatus,
  type Frequency,
} from './types'

export type CreateFixedExpenseInput = {
  userId: string
  accountId: number
  categoryId: number
  name: string
  amount: number
  amountMode: AmountMode
  frequency: Frequency
  anchorDay: number
  anchorMonth?: number | null
  startDate: string
  endDate?: string | null
  autoDebit: boolean
  remindDaysBefore?: number
  now?: Date
}

export type UpdateFixedExpenseInput = {
  name?: string
  amount?: number
  amountMode?: AmountMode
  frequency?: Frequency
  anchorDay?: number
  anchorMonth?: number | null
  endDate?: string | null
  autoDebit?: boolean
  remindDaysBefore?: number
  accountId?: number
  categoryId?: number
  status?: FixedExpenseStatus
}

function scheduleFrom(row: {
  frequency: Frequency
  anchor_day: number
  anchor_month: number | null
  start_date: string
}): DueSchedule {
  return {
    frequency: row.frequency,
    anchorDay: Number(row.anchor_day),
    anchorMonth: row.anchor_month == null ? null : Number(row.anchor_month),
    startDate: String(row.start_date).slice(0, 10),
  }
}

export async function listFixedExpenses(userId: string): Promise<FixedExpenseRow[]> {
  const result = await sql`
    SELECT * FROM fixed_expenses
    WHERE user_id = ${userId}
    ORDER BY next_due_date ASC, id ASC
  `
  return result.rows as FixedExpenseRow[]
}

export async function getFixedExpense(
  id: number,
  userId: string,
): Promise<FixedExpenseRow | null> {
  const result = await sql`
    SELECT * FROM fixed_expenses
    WHERE id = ${id} AND user_id = ${userId}
  `
  return (result.rows[0] as FixedExpenseRow | undefined) ?? null
}

export async function createFixedExpense(
  input: CreateFixedExpenseInput,
): Promise<FixedExpenseRow> {
  const today = todayBogota(input.now)
  const startDate = String(input.startDate).slice(0, 10)
  const anchorMonth =
    input.frequency === 'yearly'
      ? (input.anchorMonth ?? Number(startDate.slice(5, 7)))
      : (input.anchorMonth ?? null)

  const schedule: DueSchedule = {
    frequency: input.frequency,
    anchorDay: input.anchorDay,
    anchorMonth,
    startDate,
  }
  const nextDue = computeNextDueDate(schedule, today)
  const remindDaysBefore = input.remindDaysBefore ?? 2
  const autoDebit = input.amountMode === 'variable' ? false : input.autoDebit

  return withTransaction(async (query) => {
    const account = await query`
      SELECT id FROM accounts WHERE id = ${input.accountId} AND user_id = ${input.userId}
    `
    if (!account.rows[0]) throw new Error('Account not found')

    const category = await query`
      SELECT id FROM categories
      WHERE id = ${input.categoryId} AND user_id = ${input.userId}
      FOR KEY SHARE
    `
    if (!category.rows[0]) throw new Error('Category not found')

    const inserted = await query`
      INSERT INTO fixed_expenses (
        user_id, account_id, category_id, name, amount, amount_mode,
        frequency, anchor_day, anchor_month, start_date, end_date,
        auto_debit, status, next_due_date, remind_days_before
      )
      VALUES (
        ${input.userId},
        ${input.accountId},
        ${input.categoryId},
        ${input.name},
        ${input.amount},
        ${input.amountMode},
        ${input.frequency},
        ${input.anchorDay},
        ${anchorMonth},
        ${startDate},
        ${input.endDate ?? null},
        ${autoDebit},
        'active',
        ${nextDue},
        ${remindDaysBefore}
      )
      RETURNING *
    `
    return inserted.rows[0] as FixedExpenseRow
  })
}

export async function updateFixedExpense(
  id: number,
  userId: string,
  patch: UpdateFixedExpenseInput,
  now: Date = new Date(),
): Promise<FixedExpenseRow | null> {
  return withTransaction(async (query) => {
    const currentResult = await query`
      SELECT * FROM fixed_expenses
      WHERE id = ${id} AND user_id = ${userId}
      FOR UPDATE
    `
    const current = currentResult.rows[0] as FixedExpenseRow | undefined
    if (!current) return null

    const nextAccountId = patch.accountId ?? current.account_id
    const nextCategoryId = patch.categoryId ?? current.category_id

    if (patch.accountId != null) {
      const account = await query`
        SELECT id FROM accounts WHERE id = ${patch.accountId} AND user_id = ${userId}
      `
      if (!account.rows[0]) throw new Error('Account not found')
    }
    if (
      patch.categoryId != null &&
      Number(patch.categoryId) !== Number(current.category_id)
    ) {
      const category = await query`
        SELECT id FROM categories
        WHERE id = ${patch.categoryId} AND user_id = ${userId}
        FOR KEY SHARE
      `
      if (!category.rows[0]) throw new Error('Category not found')
    }

    const name = patch.name ?? current.name
    const amount = patch.amount ?? Number(current.amount)
    const amountMode = patch.amountMode ?? current.amount_mode
    const frequency = patch.frequency ?? current.frequency
    const anchorDay = patch.anchorDay ?? Number(current.anchor_day)
    const anchorMonth =
      patch.anchorMonth !== undefined
        ? patch.anchorMonth
        : current.anchor_month == null
          ? null
          : Number(current.anchor_month)
    const endDate = patch.endDate !== undefined ? patch.endDate : current.end_date
    let autoDebit = patch.autoDebit ?? current.auto_debit
    if (amountMode === 'variable') autoDebit = false
    const remindDaysBefore = patch.remindDaysBefore ?? Number(current.remind_days_before)

    let status = patch.status ?? current.status
    let nextDue = String(current.next_due_date).slice(0, 10)

    const scheduleChanged =
      patch.frequency != null ||
      patch.anchorDay != null ||
      patch.anchorMonth !== undefined ||
      patch.status === 'active'

    // Resume from paused/ended → recalculate next due from today (no retroactive charges)
    if (patch.status === 'active' && current.status !== 'active') {
      const schedule = scheduleFrom({
        frequency,
        anchor_day: anchorDay,
        anchor_month: anchorMonth,
        start_date: String(current.start_date),
      })
      nextDue = computeNextDueDate(schedule, todayBogota(now))
      status = 'active'
    } else if (scheduleChanged && status === 'active') {
      const schedule = scheduleFrom({
        frequency,
        anchor_day: anchorDay,
        anchor_month: anchorMonth,
        start_date: String(current.start_date),
      })
      // Editing amount/account affects future only; if frequency/anchors change, recompute from today
      if (patch.frequency != null || patch.anchorDay != null || patch.anchorMonth !== undefined) {
        nextDue = computeNextDueDate(schedule, todayBogota(now))
      }
    }

    if (endDate) {
      const end = String(endDate).slice(0, 10)
      if (nextDue > end) status = 'ended'
    }

    const updated = await query`
      UPDATE fixed_expenses
      SET
        account_id = ${nextAccountId},
        category_id = ${nextCategoryId},
        name = ${name},
        amount = ${amount},
        amount_mode = ${amountMode},
        frequency = ${frequency},
        anchor_day = ${anchorDay},
        anchor_month = ${anchorMonth},
        end_date = ${endDate},
        auto_debit = ${autoDebit},
        status = ${status},
        next_due_date = ${nextDue},
        remind_days_before = ${remindDaysBefore},
        updated_at = NOW()
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING *
    `
    return (updated.rows[0] as FixedExpenseRow | undefined) ?? null
  })
}

export async function deleteFixedExpense(id: number, userId: string): Promise<boolean> {
  const result = await sql`
    DELETE FROM fixed_expenses
    WHERE id = ${id} AND user_id = ${userId}
    RETURNING id
  `
  return (result.rowCount ?? result.rows.length) > 0
}

export async function listFixedExpenseRuns(
  userId: string,
  options: { status?: string; limit?: number } = {},
): Promise<FixedExpenseRunRow[]> {
  const limit = Math.min(100, Math.max(1, options.limit ?? 50))
  if (options.status) {
    const result = await sql`
      SELECT * FROM fixed_expense_runs
      WHERE user_id = ${userId} AND status = ${options.status}
      ORDER BY due_date DESC, id DESC
      LIMIT ${limit}
    `
    return result.rows as FixedExpenseRunRow[]
  }
  const result = await sql`
    SELECT * FROM fixed_expense_runs
    WHERE user_id = ${userId}
    ORDER BY due_date DESC, id DESC
    LIMIT ${limit}
  `
  return result.rows as FixedExpenseRunRow[]
}

export async function confirmFixedExpenseRun(
  runId: number,
  userId: string,
  amount?: number,
  now: Date = new Date(),
): Promise<FixedExpenseRunRow> {
  const charged = await withTransaction(async (query) => {
    const runResult = await query`
      SELECT * FROM fixed_expense_runs
      WHERE id = ${runId} AND user_id = ${userId}
      FOR UPDATE
    `
    const run = runResult.rows[0] as FixedExpenseRunRow | undefined
    if (!run) throw new Error('Not found')
    if (run.status !== 'pending') throw new Error('Validation failed: run is not pending')

    const expenseResult = await query`
      SELECT * FROM fixed_expenses
      WHERE id = ${run.fixed_expense_id} AND user_id = ${userId}
      FOR UPDATE
    `
    const expense = expenseResult.rows[0] as FixedExpenseRow | undefined
    if (!expense) throw new Error('Not found')

    const todayYmd = todayBogota(now)
    const dueDate = String(run.due_date).slice(0, 10)
    if (isPastGraceWindow(dueDate, todayYmd, GRACE_WINDOW_DAYS)) {
      const missed = await query`
        UPDATE fixed_expense_runs
        SET status = 'missed',
            reason = 'grace_window_expired',
            processed_at = NOW()
        WHERE id = ${runId} AND user_id = ${userId}
        RETURNING *
      `
      return {
        kind: 'expired' as const,
        run: missed.rows[0] as FixedExpenseRunRow,
        expense,
      }
    }

    if (expense.account_id == null) throw new Error('Account not found')
    if (expense.category_id == null) throw new Error('Category not found')

    const chargeAmount =
      amount != null && Number.isFinite(amount) && amount > 0
        ? amount
        : Number(run.expected_amount)

    if (!Number.isFinite(chargeAmount) || chargeAmount <= 0) {
      throw new Error('Validation failed')
    }

    const account = await query`
      SELECT id, value FROM accounts
      WHERE id = ${expense.account_id} AND user_id = ${userId}
      FOR UPDATE
    `
    if (!account.rows[0]) throw new Error('Account not found')

    const category = await query`
      SELECT id FROM categories
      WHERE id = ${expense.category_id} AND user_id = ${userId}
    `
    if (!category.rows[0]) throw new Error('Category not found')

    const balance = Number(account.rows[0].value)
    if (!Number.isFinite(balance) || balance < chargeAmount) {
      throw new Error('Validation failed: insufficient_balance')
    }

    const externalId = expenseExternalId(expense.id, run.period_key)
    const description = String(expense.name).slice(0, 100)
    const dateRegister = todayBogota(now)

    const inserted = await query`
      INSERT INTO expenses (
        account_id, category_id, user_id, description, value, date_register, external_id
      )
      VALUES (
        ${expense.account_id},
        ${expense.category_id},
        ${userId},
        ${description},
        ${chargeAmount},
        ${dateRegister},
        ${externalId}
      )
      ON CONFLICT (user_id, external_id) WHERE external_id IS NOT NULL
      DO NOTHING
      RETURNING id
    `

    let expenseId = (inserted.rows[0]?.id as number | undefined) ?? null
    if (expenseId == null) {
      const existing = await query`
        SELECT id FROM expenses
        WHERE user_id = ${userId} AND external_id = ${externalId}
        LIMIT 1
      `
      expenseId = (existing.rows[0]?.id as number | undefined) ?? null
      if (expenseId == null) throw new Error('Failed to create expense')
    } else {
      const deducted = await query`
        UPDATE accounts
        SET value = value - ${chargeAmount}
        WHERE id = ${expense.account_id}
          AND user_id = ${userId}
          AND value >= ${chargeAmount}
        RETURNING id
      `
      if (!deducted.rows[0]) {
        await query`DELETE FROM expenses WHERE id = ${expenseId} AND user_id = ${userId}`
        throw new Error('Validation failed: insufficient_balance')
      }
    }

    const updated = await query`
      UPDATE fixed_expense_runs
      SET status = 'charged',
          charged_amount = ${chargeAmount},
          expense_id = ${expenseId},
          reason = NULL,
          processed_at = NOW()
      WHERE id = ${runId} AND user_id = ${userId}
      RETURNING *
    `
    const updatedRun = updated.rows[0] as FixedExpenseRunRow
    return { kind: 'charged' as const, run: updatedRun, expense }
  })

  if (charged.kind === 'expired') {
    await notifyFixedExpenseFailed(charged.expense, charged.run)
    throw new Error('Validation failed: grace_window_expired')
  }

  await notifyFixedExpenseCharged(charged.expense, charged.run)
  return charged.run
}

export async function skipFixedExpenseRun(
  runId: number,
  userId: string,
  now: Date = new Date(),
): Promise<FixedExpenseRunRow> {
  const outcome = await withTransaction(async (query) => {
    const runResult = await query`
      SELECT * FROM fixed_expense_runs
      WHERE id = ${runId} AND user_id = ${userId}
      FOR UPDATE
    `
    const run = runResult.rows[0] as FixedExpenseRunRow | undefined
    if (!run) throw new Error('Not found')
    if (run.status !== 'pending') throw new Error('Not found')

    const todayYmd = todayBogota(now)
    const dueDate = String(run.due_date).slice(0, 10)
    if (isPastGraceWindow(dueDate, todayYmd, GRACE_WINDOW_DAYS)) {
      const missed = await query`
        UPDATE fixed_expense_runs
        SET status = 'missed',
            reason = 'grace_window_expired',
            processed_at = NOW()
        WHERE id = ${runId} AND user_id = ${userId}
        RETURNING *
      `
      const expenseResult = await query`
        SELECT * FROM fixed_expenses
        WHERE id = ${run.fixed_expense_id} AND user_id = ${userId}
        LIMIT 1
      `
      return {
        kind: 'expired' as const,
        run: missed.rows[0] as FixedExpenseRunRow,
        expense: (expenseResult.rows[0] as FixedExpenseRow | undefined) ?? null,
      }
    }

    const skipped = await query`
      UPDATE fixed_expense_runs
      SET status = 'skipped', processed_at = NOW()
      WHERE id = ${runId} AND user_id = ${userId} AND status = 'pending'
      RETURNING *
    `
    return { kind: 'skipped' as const, run: skipped.rows[0] as FixedExpenseRunRow }
  })

  if (outcome.kind === 'expired') {
    if (outcome.expense) {
      await notifyFixedExpenseFailed(outcome.expense, outcome.run)
    }
    throw new Error('Validation failed: grace_window_expired')
  }

  return outcome.run
}
