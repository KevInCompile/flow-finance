import { describe, expect, it } from 'vitest'
import { extractMerchantFromDescription, normalizeMerchantKey } from './merchant'

describe('normalizeMerchantKey', () => {
  it('normalizes accents, case and punctuation', () => {
    expect(normalizeMerchantKey('Éxito #123')).toBe('exito 123')
    expect(normalizeMerchantKey('  Rappi!!  ')).toBe('rappi')
  })

  it('returns null for empty or tiny values', () => {
    expect(normalizeMerchantKey('')).toBeNull()
    expect(normalizeMerchantKey('a')).toBeNull()
    expect(normalizeMerchantKey(null)).toBeNull()
  })
})

describe('extractMerchantFromDescription', () => {
  it('strips common bank prefixes', () => {
    expect(extractMerchantFromDescription('Compra: Éxito')).toBe('Éxito')
    expect(extractMerchantFromDescription('Nequi - Rappi')).toBe('Rappi')
  })
})
