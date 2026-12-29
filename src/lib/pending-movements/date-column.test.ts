import { describe, expect, it } from 'vitest'
import { dateColumnToYmd } from './date-column'

describe('dateColumnToYmd', () => {
  it('keeps YYYY-MM-DD text as-is', () => {
    expect(dateColumnToYmd('2024-12-29')).toBe('2024-12-29')
    expect(dateColumnToYmd('2024-12-29T00:00:00.000Z')).toBe('2024-12-29')
  })

  it('does not use Date.toString weekday format', () => {
    const date = new Date(Date.UTC(2024, 11, 29))
    expect(String(date).slice(0, 10)).toMatch(/^[A-Za-z]/)
    expect(dateColumnToYmd(date)).toBe('2024-12-29')
  })
})
