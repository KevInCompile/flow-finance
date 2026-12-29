import { describe, expect, it } from 'vitest'
import { parseWalletCopAmountText } from './wallet-amount'

describe('parseWalletCopAmountText', () => {
  it('accepts valid Wallet COP formats', () => {
    expect(parseWalletCopAmountText('$18.000')).toBe(18000)
    expect(parseWalletCopAmountText('COP 18.000')).toBe(18000)
    expect(parseWalletCopAmountText('18.000 COP')).toBe(18000)
    expect(parseWalletCopAmountText('COP $18.000')).toBe(18000)
    expect(parseWalletCopAmountText('$\u00A018.000')).toBe(18000)
    expect(parseWalletCopAmountText('COP\u00A018.000')).toBe(18000)
    expect(parseWalletCopAmountText('$ 18.000,00')).toBe(18000)
    expect(parseWalletCopAmountText('18000')).toBe(18000)
    expect(parseWalletCopAmountText('12,5')).toBe(12.5)
  })

  it('accepts common English Wallet amount text', () => {
    expect(parseWalletCopAmountText('$18,000.00')).toBe(18000)
    expect(parseWalletCopAmountText('COP 18,000')).toBe(18000)
    expect(parseWalletCopAmountText('COP 18,000.00')).toBe(18000)
    expect(parseWalletCopAmountText('$ 18.000,00')).toBe(18000)
    expect(parseWalletCopAmountText('COP$18,000.00')).toBe(18000)
  })

  it('rejects USD, signed, and letter-prefixed junk', () => {
    expect(parseWalletCopAmountText('-$18.000')).toBeNull()
    expect(parseWalletCopAmountText('-18.000')).toBeNull()
    expect(parseWalletCopAmountText('abc12')).toBeNull()
    expect(parseWalletCopAmountText('US$12.99')).toBeNull()
    expect(parseWalletCopAmountText('USD 12.99')).toBeNull()
  })
})
