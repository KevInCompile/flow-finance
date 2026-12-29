import { describe, expect, it } from 'vitest'
import {
  formatPeriodRange,
  isDateInPeriod,
  normalizePeriodStartDay,
  periodContaining,
  periodForAnchor,
  shiftPeriod,
  shouldShowPeriodYears,
} from './period'

describe('normalizePeriodStartDay', () => {
  it('keeps integers 1–31 and falls back to 1', () => {
    expect(normalizePeriodStartDay(28)).toBe(28)
    expect(normalizePeriodStartDay('15')).toBe(15)
    expect(normalizePeriodStartDay(0)).toBe(1)
    expect(normalizePeriodStartDay(32)).toBe(1)
    expect(normalizePeriodStartDay(1.5)).toBe(1)
    expect(normalizePeriodStartDay(null)).toBe(1)
  })
})

describe('period math (America/Bogota calendar YMD)', () => {
  it('day 1 matches calendar month bounds', () => {
    const period = periodContaining('2026-12-15', 1)
    expect(period).toEqual({
      start: '2026-12-01',
      end: '2026-12-31',
      anchorYear: 2026,
      anchorMonth: 12,
    })
  })

  it('day 28 spans year boundary: 28 dic 2026 – 27 ene 2027', () => {
    const period = periodContaining('2027-01-10', 28)
    expect(period.start).toBe('2026-12-28')
    expect(period.end).toBe('2027-01-27')
    expect(period.anchorYear).toBe(2026)
    expect(period.anchorMonth).toBe(12)

    expect(isDateInPeriod('2026-12-28', period.start, period.end)).toBe(true)
    expect(isDateInPeriod('2027-01-27', period.start, period.end)).toBe(true)
    expect(isDateInPeriod('2026-12-27', period.start, period.end)).toBe(false)
    expect(isDateInPeriod('2027-01-28', period.start, period.end)).toBe(false)
  })

  it('day 28 on the start day opens the new period', () => {
    const period = periodContaining('2027-01-28', 28)
    expect(period.start).toBe('2027-01-28')
    expect(period.end).toBe('2027-02-27')
  })

  it('day 31 in February clamps to last day of February', () => {
    const period = periodForAnchor(2027, 2, 31)
    expect(period.start).toBe('2027-02-28')
    expect(period.end).toBe('2027-03-30')
  })

  it('arrows move one anchor month and recalc short months', () => {
    const current = periodForAnchor(2026, 12, 28)
    const next = shiftPeriod(current.anchorYear, current.anchorMonth, 28, 'siguiente')
    expect(next.start).toBe('2027-01-28')
    expect(next.end).toBe('2027-02-27')

    const prev = shiftPeriod(current.anchorYear, current.anchorMonth, 28, 'anterior')
    expect(prev.start).toBe('2026-11-28')
    expect(prev.end).toBe('2026-12-27')
  })

  it('arrows cross year when going back from January', () => {
    const prev = shiftPeriod(2027, 1, 28, 'anterior')
    expect(prev.anchorYear).toBe(2026)
    expect(prev.anchorMonth).toBe(12)
    expect(prev.start).toBe('2026-12-28')
  })
})

describe('period range formatting', () => {
  it('shows years when the range crosses years', () => {
    expect(shouldShowPeriodYears('2026-12-28', '2027-01-27', '2027-01-10')).toBe(true)
    expect(formatPeriodRange('2026-12-28', '2027-01-27', '2027-01-10')).toBe(
      '28 dic 2026 – 27 ene 2027',
    )
  })

  it('omits years when both ends are in the current Bogotá year', () => {
    expect(shouldShowPeriodYears('2026-01-28', '2026-02-27', '2026-02-01')).toBe(false)
    expect(formatPeriodRange('2026-01-28', '2026-02-27', '2026-02-01')).toBe('28 ene – 27 feb')
  })

  it('shows years when neither end is in the current year', () => {
    expect(shouldShowPeriodYears('2025-12-28', '2026-01-27', '2027-01-10')).toBe(true)
    expect(formatPeriodRange('2025-12-28', '2026-01-27', '2027-01-10')).toBe(
      '28 dic 2025 – 27 ene 2026',
    )
  })
})
