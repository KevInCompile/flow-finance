import {
  addCalendarDays,
  clampDay,
  daysInMonth,
  formatYmd,
  parseYmd,
  todayBogota,
  ymdForAnchor,
} from '@/lib/fixed-expenses/dates'

const SHORT_MONTHS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const

export type PeriodRange = {
  start: string
  end: string
  anchorYear: number
  anchorMonth: number
}

export function normalizePeriodStartDay(value: unknown): number {
  const day = typeof value === 'number' ? value : Number(value)
  if (!Number.isInteger(day) || day < 1 || day > 31) return 1
  return day
}

export function periodStartInMonth(
  year: number,
  month: number,
  periodStartDay: number,
): string {
  return ymdForAnchor(year, month, normalizePeriodStartDay(periodStartDay))
}

export function periodForAnchor(
  anchorYear: number,
  anchorMonth: number,
  periodStartDay: number,
): PeriodRange {
  const day = normalizePeriodStartDay(periodStartDay)
  const start = periodStartInMonth(anchorYear, anchorMonth, day)
  let nextYear = anchorYear
  let nextMonth = anchorMonth + 1
  if (nextMonth > 12) {
    nextMonth = 1
    nextYear += 1
  }
  const nextStart = periodStartInMonth(nextYear, nextMonth, day)
  const end = addCalendarDays(nextStart, -1)
  return { start, end, anchorYear, anchorMonth }
}

export function periodContaining(ymd: string, periodStartDay: number): PeriodRange {
  const day = normalizePeriodStartDay(periodStartDay)
  const { year, month, day: dateDay } = parseYmd(ymd)
  const startThisMonth = clampDay(year, month, day)
  if (dateDay >= startThisMonth) {
    return periodForAnchor(year, month, day)
  }
  let prevYear = year
  let prevMonth = month - 1
  if (prevMonth < 1) {
    prevMonth = 12
    prevYear -= 1
  }
  return periodForAnchor(prevYear, prevMonth, day)
}

export function shiftPeriod(
  anchorYear: number,
  anchorMonth: number,
  periodStartDay: number,
  direction: 'anterior' | 'siguiente',
): PeriodRange {
  let year = anchorYear
  let month = anchorMonth + (direction === 'siguiente' ? 1 : -1)
  if (month > 12) {
    month = 1
    year += 1
  } else if (month < 1) {
    month = 12
    year -= 1
  }
  return periodForAnchor(year, month, periodStartDay)
}

export function isDateInPeriod(ymd: string, start: string, end: string): boolean {
  const date = String(ymd).slice(0, 10)
  return date >= start && date <= end
}

function shortLabel(ymd: string, withYear: boolean): string {
  const { year, month, day } = parseYmd(ymd)
  const base = `${day} ${SHORT_MONTHS[month - 1]}`
  return withYear ? `${base} ${year}` : base
}

/** Year on both ends when the range crosses years or neither end is in the Bogotá current year. */
export function shouldShowPeriodYears(
  start: string,
  end: string,
  todayYmd: string = todayBogota(),
): boolean {
  const startParts = parseYmd(start)
  const endParts = parseYmd(end)
  if (startParts.year !== endParts.year) return true
  const currentYear = parseYmd(todayYmd).year
  return startParts.year !== currentYear
}

export function formatPeriodRange(
  start: string,
  end: string,
  todayYmd: string = todayBogota(),
): string {
  const withYear = shouldShowPeriodYears(start, end, todayYmd)
  return `${shortLabel(start, withYear)} – ${shortLabel(end, withYear)}`
}

export function formatChartDayLabel(ymd: string): string {
  const { month, day } = parseYmd(ymd)
  return `${day} ${SHORT_MONTHS[month - 1]}`
}

export function calendarMonthLastDay(year: number, month: number): string {
  return formatYmd(year, month, daysInMonth(year, month))
}
