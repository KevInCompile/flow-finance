import { describe, expect, it } from 'vitest'
import { parseCorrectAmount } from './parseCorrectAmount'

describe('parseCorrectAmount', () => {
  it('parses Colombian amounts and round-trips plain numbers', () => {
    expect(parseCorrectAmount('18.000')).toBe(18000)
    expect(parseCorrectAmount('12,5')).toBe(12.5)
    expect(parseCorrectAmount('18000')).toBe(18000)
  })

  it('rejects negatives and junk', () => {
    expect(parseCorrectAmount('-18.000')).toBeNull()
    expect(parseCorrectAmount('-$18.000')).toBeNull()
    expect(parseCorrectAmount('abc12')).toBeNull()
  })
})
