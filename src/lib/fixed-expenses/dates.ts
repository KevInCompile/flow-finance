import { bogotaDateFromInstant } from '@/lib/gmail/parser/date'
import type { Frequency } from './types'

const WEEKLY_GUARD = 2000

function pad(n: number) {
  return String(n).padStart(2, '0')
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function parseYmd(ymd: string): { year: number; month: number; day: number } {
  const [year, month, day] = String(ymd).slice(0, 10).split('-').map(Number)
  return { year, month, day }
}

export function formatYmd(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`
}

/** Clamp day into the month (e.g. 31 → Feb 28/29). */
export function clampDay(year: number, month: number, day: number): number {
  return Math.min(Math.max(1, day), daysInMonth(year, month))
}

export function ymdForAnchor(year: number, month: number, anchorDay: number): string {
  return formatYmd(year, month, clampDay(year, month, anchorDay))
}

export function addCalendarDays(ymd: string, days: number): string {
  const { year, month, day } = parseYmd(ymd)
  const dt = new Date(Date.UTC(year, month - 1, day + days))
  return formatYmd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate())
}

export function diffCalendarDays(fromYmd: string, toYmd: string): number {
  const from = parseYmd(fromYmd)
  const to = parseYmd(toYmd)
  const a = Date.UTC(from.year, from.month - 1, from.day)
  const b = Date.UTC(to.year, to.month - 1, to.day)
  return Math.round((b - a) / 86_400_000)
}

export function todayBogota(now: Date = new Date()): string {
  return bogotaDateFromInstant(now)
}

/**
 * True when `dueYmd` is more than `graceDays` calendar days before `todayYmd`
 * (America/Bogota calendar). Day 0..graceDays inclusive stay within the window;
 * day graceDays+1 and beyond are expired.
 */
export function isPastGraceWindow(
  dueYmd: string,
  todayYmd: string,
  graceDays: number = 7,
): boolean {
  return diffCalendarDays(String(dueYmd).slice(0, 10), String(todayYmd).slice(0, 10)) > graceDays
}

/** First due_date that is still within the grace window (today − graceDays). */
export function graceCutoffYmd(todayYmd: string, graceDays: number = 7): string {
  return addCalendarDays(String(todayYmd).slice(0, 10), -graceDays)
}

export type DueSchedule = {
  frequency: Frequency
  anchorDay: number
  anchorMonth: number | null
  startDate: string
}

/**
 * Advance one period from `dueYmd`, preserving end-of-month clamping for monthly/yearly
 * (Jan 31 → Feb 28/29 → Mar 31 when anchor_day is 31).
 */
export function advanceDueDate(schedule: DueSchedule, dueYmd: string): string {
  const due = parseYmd(dueYmd)

  switch (schedule.frequency) {
    case 'weekly':
      return addCalendarDays(dueYmd, 7)
    case 'biweekly':
      return addCalendarDays(dueYmd, 14)
    case 'monthly': {
      let year = due.year
      let month = due.month + 1
      if (month > 12) {
        month = 1
        year += 1
      }
      return ymdForAnchor(year, month, schedule.anchorDay)
    }
    case 'yearly': {
      const month = schedule.anchorMonth ?? due.month
      return ymdForAnchor(due.year + 1, month, schedule.anchorDay)
    }
    default: {
      const _exhaustive: never = schedule.frequency
      return _exhaustive
    }
  }
}

/**
 * First due date on/after `notBeforeYmd` (typically max(start_date, today)),
 * without generating retroactive charges.
 */
export function computeNextDueDate(schedule: DueSchedule, notBeforeYmd: string): string {
  const start = String(schedule.startDate).slice(0, 10)
  const floor = notBeforeYmd > start ? notBeforeYmd : start

  if (schedule.frequency === 'weekly' || schedule.frequency === 'biweekly') {
    let candidate = start
    let guard = 0
    while (candidate < floor && guard < WEEKLY_GUARD) {
      candidate = advanceDueDate(schedule, candidate)
      guard += 1
    }
    return candidate
  }

  if (schedule.frequency === 'yearly') {
    const startParts = parseYmd(start)
    const month = schedule.anchorMonth ?? startParts.month
    let year = startParts.year
    let candidate = ymdForAnchor(year, month, schedule.anchorDay)
    if (candidate < start) {
      year += 1
      candidate = ymdForAnchor(year, month, schedule.anchorDay)
    }
    while (candidate < floor) {
      year += 1
      candidate = ymdForAnchor(year, month, schedule.anchorDay)
    }
    return candidate
  }

  // monthly
  const startParts = parseYmd(start)
  let year = startParts.year
  let month = startParts.month
  let candidate = ymdForAnchor(year, month, schedule.anchorDay)
  if (candidate < start) {
    month += 1
    if (month > 12) {
      month = 1
      year += 1
    }
    candidate = ymdForAnchor(year, month, schedule.anchorDay)
  }
  while (candidate < floor) {
    month += 1
    if (month > 12) {
      month = 1
      year += 1
    }
    candidate = ymdForAnchor(year, month, schedule.anchorDay)
  }
  return candidate
}

/** Period key used for idempotent runs + expenses.external_id. */
export function periodKeyFor(frequency: Frequency, dueYmd: string): string {
  const ymd = String(dueYmd).slice(0, 10)
  switch (frequency) {
    case 'monthly':
      return ymd.slice(0, 7)
    case 'yearly':
      return ymd.slice(0, 4)
    case 'weekly':
    case 'biweekly':
      return ymd
    default: {
      const _exhaustive: never = frequency
      return _exhaustive
    }
  }
}

export function expenseExternalId(fixedExpenseId: number, periodKey: string): string {
  return `fixed:${fixedExpenseId}:${periodKey}`
}
