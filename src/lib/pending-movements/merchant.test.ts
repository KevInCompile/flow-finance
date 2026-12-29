import { describe, expect, it } from 'vitest'
import {
  extractMerchantFromDescription,
  isGenericMerchantKey,
  merchantKeyFromFields,
  normalizeMerchantKey,
} from './merchant'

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

  it('returns null for generic bank labels', () => {
    expect(extractMerchantFromDescription('Compra Bancolombia')).toBeNull()
    expect(extractMerchantFromDescription('Pago Nequi')).toBeNull()
  })
})

describe('merchantKeyFromFields', () => {
  it('uses clean merchant and never falls back to generic description', () => {
    expect(merchantKeyFromFields('Starbucks', 'Compra Bancolombia')).toBe('starbucks')
    expect(merchantKeyFromFields(null, 'Compra Bancolombia')).toBeNull()
    expect(merchantKeyFromFields('Compra Bancolombia')).toBeNull()
    expect(merchantKeyFromFields(null, 'compra starbucks')).toBeNull()
  })

  it('does not treat compra+merchant as the key when merchant is clean', () => {
    expect(merchantKeyFromFields('starbucks')).toBe('starbucks')
    expect(isGenericMerchantKey('compra bancolombia')).toBe(true)
    expect(isGenericMerchantKey('starbucks')).toBe(false)
  })

  it('treats Davivienda channels as generic', () => {
    expect(isGenericMerchantKey('app davivienda')).toBe(true)
    expect(isGenericMerchantKey('llaves bre b')).toBe(true)
    expect(merchantKeyFromFields('App Davivienda')).toBeNull()
    expect(merchantKeyFromFields('Llaves Bre-B')).toBeNull()
    expect(merchantKeyFromFields('PSE P.A. TIENDA EJEMPLO')).toBeTruthy()
  })
})
