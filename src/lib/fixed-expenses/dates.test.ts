import { describe, expect, it } from 'vitest'
import {
  advanceDueDate,
  clampDay,
  computeNextDueDate,
  daysInMonth,
  diffCalendarDays,
  expenseExternalId,
  graceCutoffYmd,
  isPastGraceWindow,
  periodKeyFor,
  todayBogota,
  ymdForAnchor,
} from './dates'

describe('fixed expense Bogotá date math', () => {
  it('clamps end-of-month: Jan 31 → Feb 28/29 → Mar 31', () => {
    expect(daysInMonth(2025, 2)).toBe(28)
    expect(daysInMonth(2024, 2)).toBe(29)
    expect(clampDay(2025, 2, 31)).toBe(28)
    expect(clampDay(2024, 2, 31)).toBe(29)

    const schedule = {
      frequency: 'monthly' as const,
      anchorDay: 31,
      anchorMonth: null,
      startDate: '2025-01-31',
    }

    expect(advanceDueDate(schedule, '2025-01-31')).toBe('2025-02-28')
    expect(advanceDueDate(schedule, '2025-02-28')).toBe('2025-03-31')
    expect(advanceDueDate(schedule, '2024-01-31')).toBe('2024-02-29')
    expect(advanceDueDate(schedule, '2024-02-29')).toBe('2024-03-31')
  })

  it('advances weekly, biweekly, monthly, and yearly', () => {
    expect(
      advanceDueDate(
        { frequency: 'weekly', anchorDay: 1, anchorMonth: null, startDate: '2026-01-01' },
        '2026-01-05',
      ),
    ).toBe('2026-01-12')

    expect(
      advanceDueDate(
        { frequency: 'biweekly', anchorDay: 1, anchorMonth: null, startDate: '2026-01-01' },
        '2026-01-05',
      ),
    ).toBe('2026-01-19')

    expect(
      advanceDueDate(
        { frequency: 'monthly', anchorDay: 15, anchorMonth: null, startDate: '2026-01-15' },
        '2026-01-15',
      ),
    ).toBe('2026-02-15')

    expect(
      advanceDueDate(
        { frequency: 'yearly', anchorDay: 28, anchorMonth: 2, startDate: '2024-02-28' },
        '2024-02-28',
      ),
    ).toBe('2025-02-28')
  })

  it('computes next due from today without retroactive past charges', () => {
    const monthly = {
      frequency: 'monthly' as const,
      anchorDay: 10,
      anchorMonth: null,
      startDate: '2025-01-10',
    }
    expect(computeNextDueDate(monthly, '2026-03-15')).toBe('2026-04-10')
    expect(computeNextDueDate(monthly, '2026-03-10')).toBe('2026-03-10')

    const weekly = {
      frequency: 'weekly' as const,
      anchorDay: 1,
      anchorMonth: null,
      startDate: '2026-03-01',
    }
    expect(computeNextDueDate(weekly, '2026-03-20')).toBe('2026-03-22')

    const yearly = {
      frequency: 'yearly' as const,
      anchorDay: 5,
      anchorMonth: 6,
      startDate: '2020-06-05',
    }
    expect(computeNextDueDate(yearly, '2026-07-01')).toBe('2027-06-05')
  })

  it('builds period keys and external ids', () => {
    expect(periodKeyFor('monthly', '2026-12-28')).toBe('2026-12')
    expect(periodKeyFor('yearly', '2026-12-28')).toBe('2026')
    expect(periodKeyFor('weekly', '2026-12-28')).toBe('2026-12-28')
    expect(periodKeyFor('biweekly', '2026-12-28')).toBe('2026-12-28')
    expect(expenseExternalId(9, '2026-12')).toBe('fixed:9:2026-12')
  })

  it('uses America/Bogota calendar day (UTC-5), never UTC fallback', () => {
    // 2024-06-10 04:30 UTC → still 2024-06-09 in Bogotá
    expect(todayBogota(new Date('2024-06-10T04:30:00Z'))).toBe('2024-06-09')
    expect(todayBogota(new Date('2024-06-10T05:00:00Z'))).toBe('2024-06-10')
    expect(diffCalendarDays('2026-01-01', '2026-01-08')).toBe(7)
    expect(ymdForAnchor(2025, 2, 31)).toBe('2025-02-28')
  })

  it('treats day 0..7 as within grace and day 8+ as expired', () => {
    const today = '2026-03-15'
    expect(isPastGraceWindow('2026-03-09', today)).toBe(false) // day 6
    expect(isPastGraceWindow('2026-03-08', today)).toBe(false) // day 7
    expect(isPastGraceWindow('2026-03-07', today)).toBe(true) // day 8
    expect(graceCutoffYmd(today)).toBe('2026-03-08')
  })
})
