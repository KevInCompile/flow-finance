import {
  addCalendarDays,
  diffCalendarDays,
  graceCutoffYmd,
  periodKeyFor,
  todayBogota,
} from '@/lib/fixed-expenses/dates'
import {
  GRACE_WINDOW_DAYS,
  type FixedExpenseRow,
  type FixedExpenseRunRow,
} from '@/lib/fixed-expenses/types'

export type UiStatusKind =
  | 'paid'
  | 'pending'
  | 'insufficient'
  | 'overdue'
  | 'missed'
  | 'paused'

export type UiStatus = {
  kind: UiStatusKind
  label: string
  badgeClass: string
  subtext?: string
  overdueDays?: number
}

export function isAutomaticExpense(expense: FixedExpenseRow): boolean {
  return expense.amount_mode === 'fixed' && expense.auto_debit
}

export function currentPeriodKey(expense: FixedExpenseRow, todayYmd = todayBogota()): string {
  return periodKeyFor(expense.frequency, todayYmd)
}

export function runForCurrentPeriod(
  expense: FixedExpenseRow,
  runs: FixedExpenseRunRow[],
  todayYmd = todayBogota(),
): FixedExpenseRunRow | null {
  const cutoff = graceCutoffYmd(todayYmd, GRACE_WINDOW_DAYS)
  const pendingInGrace = runs
    .filter((run) => {
      if (run.fixed_expense_id !== expense.id) return false
      if (run.status !== 'pending') return false
      const due = String(run.due_date).slice(0, 10)
      return due >= cutoff
    })
    .sort((a, b) => {
      const dueCmp = String(a.due_date).localeCompare(String(b.due_date))
      if (dueCmp !== 0) return dueCmp
      return a.id - b.id
    })

  if (pendingInGrace[0]) return pendingInGrace[0]

  const key = currentPeriodKey(expense, todayYmd)
  return (
    runs.find(
      (run) =>
        run.fixed_expense_id === expense.id && String(run.period_key) === key,
    ) ?? null
  )
}

export function graceDeadlineYmd(dueYmd: string): string {
  return addCalendarDays(String(dueYmd).slice(0, 10), GRACE_WINDOW_DAYS)
}

export function resolveUiStatus(
  expense: FixedExpenseRow,
  run: FixedExpenseRunRow | null,
  todayYmd = todayBogota(),
): UiStatus {
  if (expense.status === 'paused') {
    return {
      kind: 'paused',
      label: 'Pausado',
      badgeClass: 'bg-[#242424] text-[#a9a4ae]',
    }
  }

  if (run?.status === 'charged') {
    return {
      kind: 'paid',
      label: 'Pagado',
      badgeClass: 'bg-[#203529] text-[#90e0a7]',
    }
  }

  if (run?.status === 'missed' || run?.status === 'skipped') {
    return {
      kind: 'missed',
      label: 'Omitido',
      badgeClass: 'bg-[#242424] text-[#a9a4ae]',
    }
  }

  if (run?.status === 'pending' && run.reason === 'insufficient_balance') {
    return {
      kind: 'insufficient',
      label: 'Saldo insuficiente',
      badgeClass: 'bg-[#382527] text-[#f87171]',
    }
  }

  if (run?.status === 'pending' || run?.status === 'failed') {
    const due = String(run.due_date).slice(0, 10)
    const overdueDays = diffCalendarDays(due, todayYmd)
    if (overdueDays >= 1 && overdueDays <= GRACE_WINDOW_DAYS) {
      return {
        kind: 'overdue',
        label: `Atrasado · ${overdueDays} ${overdueDays === 1 ? 'día' : 'días'}`,
        badgeClass: 'bg-[#342b18] text-[#f1cb55]',
        subtext: `Tienes hasta el ${formatLongDayMonth(graceDeadlineYmd(due))} para pagarlo`,
        overdueDays,
      }
    }
    return {
      kind: 'pending',
      label: 'Pendiente',
      badgeClass: 'bg-[#342b18] text-[#f1cb55]',
    }
  }

  const due = String(expense.next_due_date).slice(0, 10)
  const overdueDays = diffCalendarDays(due, todayYmd)
  if (overdueDays >= 1 && overdueDays <= GRACE_WINDOW_DAYS) {
    return {
      kind: 'overdue',
      label: `Atrasado · ${overdueDays} ${overdueDays === 1 ? 'día' : 'días'}`,
      badgeClass: 'bg-[#342b18] text-[#f1cb55]',
      subtext: `Tienes hasta el ${formatLongDayMonth(graceDeadlineYmd(due))} para pagarlo`,
      overdueDays,
    }
  }

  return {
    kind: 'pending',
    label: 'Pendiente',
    badgeClass: 'bg-[#342b18] text-[#f1cb55]',
  }
}

export function formatLongDayMonth(ymd: string): string {
  const [year, month, day] = String(ymd).slice(0, 10).split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day, 12))
  const formatted = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
  }).format(date)
  return formatted.replace(/\./g, '')
}

export function formatShortDue(ymd: string): string {
  const [year, month, day] = String(ymd).slice(0, 10).split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day, 12))
  const parts = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
  }).formatToParts(date)
  const d = String(day).padStart(2, '0')
  const m = (parts.find((p) => p.type === 'month')?.value ?? '').replace(/\./g, '')
  return `${d} ${m}`
}

export function formatMonthYearBogota(now = new Date()): string {
  const raw = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    month: 'long',
    year: 'numeric',
  }).format(now)
  const cleaned = raw.replace(/\./g, '').replace(/\s+de\s+/i, ' ').trim()
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
}

export function monthSummary(
  expenses: FixedExpenseRow[],
  runs: FixedExpenseRunRow[],
  todayYmd = todayBogota(),
) {
  const active = expenses.filter((item) => item.status === 'active')
  const monthRuns = active.map((expense) => ({
    expense,
    run: runForCurrentPeriod(expense, runs, todayYmd),
  }))

  const totalMonthly = active.reduce((sum, item) => sum + Number(item.amount || 0), 0)
  const paid = monthRuns.reduce((sum, item) => {
    if (item.run?.status === 'charged') {
      return sum + Number(item.run.charged_amount ?? item.run.expected_amount ?? 0)
    }
    return sum
  }, 0)
  const paidCount = monthRuns.filter((item) => item.run?.status === 'charged').length

  return {
    active,
    totalMonthly,
    paid,
    pending: Math.max(0, totalMonthly - paid),
    paidCount,
    totalCount: active.length,
    segments: monthRuns.map((item) => item.run?.status === 'charged'),
  }
}
