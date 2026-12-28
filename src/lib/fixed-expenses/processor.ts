import { sql, withTransaction, type Sql } from '@/lib/db'
import {
  addCalendarDays,
  advanceDueDate,
  diffCalendarDays,
  expenseExternalId,
  graceCutoffYmd,
  periodKeyFor,
  todayBogota,
  type DueSchedule,
} from './dates'
import {
  notifyFixedExpenseCharged,
  notifyFixedExpenseFailed,
  notifyFixedExpensePending,
  notifyFixedExpenseUpcoming,
} from './notifications'
import {
  GRACE_WINDOW_DAYS,
  MAX_CATCHUP_ITERATIONS,
  type FixedExpenseRow,
  type FixedExpenseRunRow,
  type ProcessOutcome,
} from './types'

function asSchedule(expense: FixedExpenseRow): DueSchedule {
  return {
    frequency: expense.frequency,
    anchorDay: Number(expense.anchor_day),
    anchorMonth: expense.anchor_month == null ? null : Number(expense.anchor_month),
    startDate: String(expense.start_date).slice(0, 10),
  }
}

function amountOf(expense: FixedExpenseRow): number {
  return Number(expense.amount)
}

async function loadExpenseForUpdate(
  query: Sql,
  expenseId: number,
  userId?: string,
): Promise<FixedExpenseRow | null> {
  const result = userId
    ? await query`
        SELECT * FROM fixed_expenses
        WHERE id = ${expenseId} AND user_id = ${userId}
        FOR UPDATE
      `
    : await query`
        SELECT * FROM fixed_expenses
        WHERE id = ${expenseId}
        FOR UPDATE
      `
  return (result.rows[0] as FixedExpenseRow | undefined) ?? null
}

async function insertRun(
  query: Sql,
  input: {
    fixedExpenseId: number
    userId: string
    periodKey: string
    dueDate: string
    expectedAmount: number
    chargedAmount: number | null
    status: FixedExpenseRunRow['status']
    reason: string | null
    expenseId: number | null
  },
): Promise<FixedExpenseRunRow | null> {
  const result = await query`
    INSERT INTO fixed_expense_runs (
      fixed_expense_id, user_id, period_key, due_date,
      expected_amount, charged_amount, status, reason, expense_id
    )
    VALUES (
      ${input.fixedExpenseId},
      ${input.userId},
      ${input.periodKey},
      ${input.dueDate},
      ${input.expectedAmount},
      ${input.chargedAmount},
      ${input.status},
      ${input.reason},
      ${input.expenseId}
    )
    ON CONFLICT (fixed_expense_id, period_key) DO NOTHING
    RETURNING *
  `
  return (result.rows[0] as FixedExpenseRunRow | undefined) ?? null
}

async function advanceExpense(
  query: Sql,
  expense: FixedExpenseRow,
  fromDue: string,
): Promise<FixedExpenseRow> {
  const schedule = asSchedule(expense)
  let next = advanceDueDate(schedule, fromDue)
  let status: FixedExpenseRow['status'] = expense.status

  if (expense.end_date) {
    const end = String(expense.end_date).slice(0, 10)
    if (next > end) {
      status = 'ended'
    }
  }

  const updated = await query`
    UPDATE fixed_expenses
    SET next_due_date = ${next},
        status = ${status},
        updated_at = NOW()
    WHERE id = ${expense.id} AND user_id = ${expense.user_id}
    RETURNING *
  `
  return (updated.rows[0] as FixedExpenseRow) ?? { ...expense, next_due_date: next, status }
}

async function findExistingRun(
  query: Sql,
  fixedExpenseId: number,
  periodKey: string,
): Promise<FixedExpenseRunRow | null> {
  const result = await query`
    SELECT * FROM fixed_expense_runs
    WHERE fixed_expense_id = ${fixedExpenseId} AND period_key = ${periodKey}
    LIMIT 1
  `
  return (result.rows[0] as FixedExpenseRunRow | undefined) ?? null
}

async function recordAndAdvance(
  query: Sql,
  expense: FixedExpenseRow,
  dueDate: string,
  runInput: Parameters<typeof insertRun>[1],
  notification:
    | 'fixed_expense_charged'
    | 'fixed_expense_pending'
    | 'fixed_expense_failed'
    | null,
): Promise<ProcessOutcome> {
  const run = await insertRun(query, runInput)
  if (!run) {
    // Concurrent insert won; advance only if still stuck on this due date
    if (String(expense.next_due_date).slice(0, 10) === dueDate) {
      await advanceExpense(query, expense, dueDate)
    }
    return { kind: 'noop' }
  }
  const updated = await advanceExpense(query, expense, dueDate)
  return { kind: 'run', expense: updated, run, notification }
}

async function processDueOccurrence(
  query: Sql,
  expense: FixedExpenseRow,
  todayYmd: string,
): Promise<ProcessOutcome> {
  const dueDate = String(expense.next_due_date).slice(0, 10)
  const overdueDays = diffCalendarDays(dueDate, todayYmd)
  const periodKey = periodKeyFor(expense.frequency, dueDate)
  const expectedAmount = amountOf(expense)

  const already = await findExistingRun(query, expense.id, periodKey)
  if (already) {
    if (String(expense.next_due_date).slice(0, 10) === dueDate) {
      await advanceExpense(query, expense, dueDate)
    }
    return { kind: 'noop' }
  }

  // Outside grace window → missed, advance, notify
  if (overdueDays > GRACE_WINDOW_DAYS) {
    return recordAndAdvance(
      query,
      expense,
      dueDate,
      {
        fixedExpenseId: expense.id,
        userId: expense.user_id,
        periodKey,
        dueDate,
        expectedAmount,
        chargedAmount: null,
        status: 'missed',
        reason: 'grace_window_expired',
        expenseId: null,
      },
      'fixed_expense_failed',
    )
  }

  // Account / category must still exist for charging paths
  if (expense.account_id == null) {
    return recordAndAdvance(
      query,
      expense,
      dueDate,
      {
        fixedExpenseId: expense.id,
        userId: expense.user_id,
        periodKey,
        dueDate,
        expectedAmount,
        chargedAmount: null,
        status: 'failed',
        reason: 'account_deleted',
        expenseId: null,
      },
      'fixed_expense_failed',
    )
  }

  const account = await query`
    SELECT id, value FROM accounts
    WHERE id = ${expense.account_id} AND user_id = ${expense.user_id}
    FOR UPDATE
  `
  if (!account.rows[0]) {
    return recordAndAdvance(
      query,
      expense,
      dueDate,
      {
        fixedExpenseId: expense.id,
        userId: expense.user_id,
        periodKey,
        dueDate,
        expectedAmount,
        chargedAmount: null,
        status: 'failed',
        reason: 'account_deleted',
        expenseId: null,
      },
      'fixed_expense_failed',
    )
  }

  if (expense.category_id == null) {
    return recordAndAdvance(
      query,
      expense,
      dueDate,
      {
        fixedExpenseId: expense.id,
        userId: expense.user_id,
        periodKey,
        dueDate,
        expectedAmount,
        chargedAmount: null,
        status: 'failed',
        reason: 'category_deleted',
        expenseId: null,
      },
      'fixed_expense_failed',
    )
  }

  const category = await query`
    SELECT id FROM categories
    WHERE id = ${expense.category_id} AND user_id = ${expense.user_id}
  `
  if (!category.rows[0]) {
    return recordAndAdvance(
      query,
      expense,
      dueDate,
      {
        fixedExpenseId: expense.id,
        userId: expense.user_id,
        periodKey,
        dueDate,
        expectedAmount,
        chargedAmount: null,
        status: 'failed',
        reason: 'category_deleted',
        expenseId: null,
      },
      'fixed_expense_failed',
    )
  }

  const needsManual =
    expense.amount_mode === 'variable' || expense.auto_debit === false

  if (needsManual) {
    const reason = expense.amount_mode === 'variable' ? 'variable_amount' : 'manual_confirmation'
    return recordAndAdvance(
      query,
      expense,
      dueDate,
      {
        fixedExpenseId: expense.id,
        userId: expense.user_id,
        periodKey,
        dueDate,
        expectedAmount,
        chargedAmount: null,
        status: 'pending',
        reason,
        expenseId: null,
      },
      'fixed_expense_pending',
    )
  }

  // Fixed + auto_debit: balance check without deducting on failure
  const balance = Number(account.rows[0].value)
  if (!Number.isFinite(balance) || balance < expectedAmount) {
    return recordAndAdvance(
      query,
      expense,
      dueDate,
      {
        fixedExpenseId: expense.id,
        userId: expense.user_id,
        periodKey,
        dueDate,
        expectedAmount,
        chargedAmount: null,
        status: 'pending',
        reason: 'insufficient_balance',
        expenseId: null,
      },
      'fixed_expense_pending',
    )
  }

  const externalId = expenseExternalId(expense.id, periodKey)
  const description = String(expense.name).slice(0, 100)

  const insertedExpense = await query`
    INSERT INTO expenses (
      account_id, category_id, user_id, description, value, date_register, external_id
    )
    VALUES (
      ${expense.account_id},
      ${expense.category_id},
      ${expense.user_id},
      ${description},
      ${expectedAmount},
      ${dueDate},
      ${externalId}
    )
    ON CONFLICT (user_id, external_id) WHERE external_id IS NOT NULL
    DO NOTHING
    RETURNING id
  `

  let expenseId: number | null = (insertedExpense.rows[0]?.id as number | undefined) ?? null

  if (expenseId == null) {
    // Already charged previously (idempotent) — fetch existing and ensure run exists
    const existing = await query`
      SELECT id FROM expenses
      WHERE user_id = ${expense.user_id} AND external_id = ${externalId}
      LIMIT 1
    `
    expenseId = (existing.rows[0]?.id as number | undefined) ?? null
    return recordAndAdvance(
      query,
      expense,
      dueDate,
      {
        fixedExpenseId: expense.id,
        userId: expense.user_id,
        periodKey,
        dueDate,
        expectedAmount,
        chargedAmount: expectedAmount,
        status: 'charged',
        reason: null,
        expenseId,
      },
      null,
    )
  }

  const deducted = await query`
    UPDATE accounts
    SET value = value - ${expectedAmount}
    WHERE id = ${expense.account_id}
      AND user_id = ${expense.user_id}
      AND value >= ${expectedAmount}
    RETURNING id
  `

  if (!deducted.rows[0]) {
    // Race: balance dropped after SELECT — leave pending, do not keep orphan expense
    await query`
      DELETE FROM expenses
      WHERE id = ${expenseId} AND user_id = ${expense.user_id}
    `
    return recordAndAdvance(
      query,
      expense,
      dueDate,
      {
        fixedExpenseId: expense.id,
        userId: expense.user_id,
        periodKey,
        dueDate,
        expectedAmount,
        chargedAmount: null,
        status: 'pending',
        reason: 'insufficient_balance',
        expenseId: null,
      },
      'fixed_expense_pending',
    )
  }

  return recordAndAdvance(
    query,
    expense,
    dueDate,
    {
      fixedExpenseId: expense.id,
      userId: expense.user_id,
      periodKey,
      dueDate,
      expectedAmount,
      chargedAmount: expectedAmount,
      status: 'charged',
      reason: null,
      expenseId,
    },
    'fixed_expense_charged',
  )
}

async function emitOutcome(outcome: ProcessOutcome) {
  if (outcome.kind === 'reminder') {
    await notifyFixedExpenseUpcoming(outcome.expense, outcome.dueDate)
    return
  }
  if (outcome.kind !== 'run' || !outcome.notification) return

  if (outcome.notification === 'fixed_expense_charged') {
    await notifyFixedExpenseCharged(outcome.expense, outcome.run)
  } else if (outcome.notification === 'fixed_expense_pending') {
    await notifyFixedExpensePending(outcome.expense, outcome.run)
  } else if (outcome.notification === 'fixed_expense_failed') {
    await notifyFixedExpenseFailed(outcome.expense, outcome.run)
  }
}

/**
 * Transition stale `pending` runs (due_date older than the 7-day grace window)
 * to `missed` + `grace_window_expired`, and notify once (dedupe_key).
 */
export async function expireStalePendingRuns(
  options: { userId?: string; now?: Date } = {},
): Promise<number> {
  const todayYmd = todayBogota(options.now)
  const cutoff = graceCutoffYmd(todayYmd, GRACE_WINDOW_DAYS)

  const expired = await withTransaction(async (query) => {
    const result = options.userId
      ? await query`
          UPDATE fixed_expense_runs
          SET status = 'missed',
              reason = 'grace_window_expired',
              processed_at = NOW()
          WHERE status = 'pending'
            AND due_date < ${cutoff}
            AND user_id = ${options.userId}
          RETURNING *
        `
      : await query`
          UPDATE fixed_expense_runs
          SET status = 'missed',
              reason = 'grace_window_expired',
              processed_at = NOW()
          WHERE status = 'pending'
            AND due_date < ${cutoff}
          RETURNING *
        `
    return result.rows as FixedExpenseRunRow[]
  })

  for (const run of expired) {
    const expenseResult = await sql`
      SELECT * FROM fixed_expenses
      WHERE id = ${run.fixed_expense_id}
      LIMIT 1
    `
    const expense = expenseResult.rows[0] as FixedExpenseRow | undefined
    if (expense) {
      await notifyFixedExpenseFailed(expense, run)
    }
  }

  return expired.length
}

/**
 * Process a single fixed expense: catch up due occurrences (7-day grace),
 * then emit upcoming reminder when within remind_days_before.
 */
export async function processFixedExpense(
  expenseId: number,
  options: { userId?: string; now?: Date } = {},
): Promise<{ processed: number; reminders: number }> {
  const todayYmd = todayBogota(options.now)
  let processed = 0
  let reminders = 0

  for (let i = 0; i < MAX_CATCHUP_ITERATIONS; i++) {
    const outcome = await withTransaction(async (query) => {
      const expense = await loadExpenseForUpdate(query, expenseId, options.userId)
      if (!expense || expense.status !== 'active') {
        return { kind: 'noop' } as ProcessOutcome
      }

      const dueDate = String(expense.next_due_date).slice(0, 10)

      if (dueDate <= todayYmd) {
        return processDueOccurrence(query, expense, todayYmd)
      }

      const daysUntil = diffCalendarDays(todayYmd, dueDate)
      if (daysUntil >= 0 && daysUntil <= Number(expense.remind_days_before)) {
        return { kind: 'reminder', expense, dueDate } as ProcessOutcome
      }

      return { kind: 'noop' } as ProcessOutcome
    })

    await emitOutcome(outcome)

    if (outcome.kind === 'run') {
      processed += 1
      // Continue loop to catch up further due dates after advance
      continue
    }
    if (outcome.kind === 'reminder') {
      reminders += 1
    }
    break
  }

  return { processed, reminders }
}

export async function processFixedExpensesForUser(
  userId: string,
  now: Date = new Date(),
  options: { skipExpire?: boolean } = {},
): Promise<{ processed: number; reminders: number; expenses: number; expired: number }> {
  const expired = options.skipExpire ? 0 : await expireStalePendingRuns({ userId, now })

  const todayYmd = todayBogota(now)
  // Include expenses due soon enough for reminders (up to 7 days ahead)
  const remindHorizon = addCalendarDays(todayYmd, 7)

  const rows = await sql`
    SELECT id FROM fixed_expenses
    WHERE user_id = ${userId}
      AND status = 'active'
      AND next_due_date <= ${remindHorizon}
    ORDER BY next_due_date ASC, id ASC
  `

  let processed = 0
  let reminders = 0
  for (const row of rows.rows) {
    const result = await processFixedExpense(Number(row.id), { userId, now })
    processed += result.processed
    reminders += result.reminders
  }

  return { processed, reminders, expenses: rows.rows.length, expired }
}

export async function processAllFixedExpenses(
  now: Date = new Date(),
): Promise<{ users: number; processed: number; reminders: number; expired: number }> {
  // Expire stale pendings globally first (covers users with no upcoming dues)
  const expired = await expireStalePendingRuns({ now })

  const todayYmd = todayBogota(now)
  const remindHorizon = addCalendarDays(todayYmd, 7)

  const users = await sql`
    SELECT DISTINCT user_id
    FROM fixed_expenses
    WHERE status = 'active'
      AND next_due_date <= ${remindHorizon}
  `

  let processed = 0
  let reminders = 0
  for (const row of users.rows) {
    const result = await processFixedExpensesForUser(String(row.user_id), now, {
      skipExpire: true,
    })
    processed += result.processed
    reminders += result.reminders
  }

  return { users: users.rows.length, processed, reminders, expired }
}
