import { describe, expect, it } from 'vitest'
import {
  buildAccountFormData,
  normalizeAccountAmount,
  validateAccountForm,
} from './account-form'

describe('normalizeAccountAmount', () => {
  it('keeps plain and decimal-dot values', () => {
    expect(normalizeAccountAmount('42')).toBe('42')
    expect(normalizeAccountAmount('12.50')).toBe('12.50')
    expect(normalizeAccountAmount('1200.50')).toBe('1200.50')
  })

  it('treats COP-style thousands separators with 3 digits as thousands', () => {
    expect(normalizeAccountAmount('50.000')).toBe('50000')
    expect(normalizeAccountAmount('1.200')).toBe('1200')
    expect(normalizeAccountAmount('1.200.000')).toBe('1200000')
  })

  it('normalizes comma decimals and mixed LatAm formats', () => {
    expect(normalizeAccountAmount('12,50')).toBe('12.50')
    expect(normalizeAccountAmount('1200,50')).toBe('1200.50')
    expect(normalizeAccountAmount('$1.200,50')).toBe('1200.50')
    expect(normalizeAccountAmount('1,200.50')).toBe('1200.50')
  })

  it('rejects scientific and hexadecimal tokens', () => {
    expect(normalizeAccountAmount('1e3')).toBe('')
    expect(normalizeAccountAmount('0x10')).toBe('')
  })

  it('returns empty for blank input', () => {
    expect(normalizeAccountAmount('')).toBe('')
    expect(normalizeAccountAmount('   ')).toBe('')
  })
})

describe('validateAccountForm', () => {
  it('accepts a valid account payload', () => {
    expect(
      validateAccountForm({ name: '  Bancolombia  ', value: '1.500,25', type: 'main' }),
    ).toEqual({
      ok: true,
      data: { name: 'Bancolombia', value: '1500.25', type: 'main' },
    })
  })

  it('parses COP thousands and decimal variants correctly', () => {
    expect(validateAccountForm({ name: 'Caja', value: '50.000', type: 'main' })).toEqual({
      ok: true,
      data: { name: 'Caja', value: '50000', type: 'main' },
    })
    expect(validateAccountForm({ name: 'Caja', value: '1.200', type: 'main' })).toEqual({
      ok: true,
      data: { name: 'Caja', value: '1200', type: 'main' },
    })
    expect(validateAccountForm({ name: 'Caja', value: '12,50', type: 'main' })).toEqual({
      ok: true,
      data: { name: 'Caja', value: '12.5', type: 'main' },
    })
    expect(validateAccountForm({ name: 'Caja', value: '12.50', type: 'main' })).toEqual({
      ok: true,
      data: { name: 'Caja', value: '12.5', type: 'main' },
    })
  })

  it('rejects scientific notation and hex amounts', () => {
    expect(validateAccountForm({ name: 'Caja', value: '1e3', type: 'main' }).ok).toBe(false)
    expect(validateAccountForm({ name: 'Caja', value: '0x10', type: 'main' }).ok).toBe(false)
  })

  it('allows empty type and rejects invalid type', () => {
    expect(validateAccountForm({ name: 'Ahorro', value: '10', type: '' })).toEqual({
      ok: true,
      data: { name: 'Ahorro', value: '10', type: '' },
    })
    expect(validateAccountForm({ name: 'Ahorro', value: '10', type: 'crypto' })).toEqual({
      ok: false,
      error: 'Selecciona un tipo de cuenta válido',
    })
  })

  it('rejects missing name or invalid amount', () => {
    expect(validateAccountForm({ name: ' ', value: '10', type: 'main' }).ok).toBe(false)
    expect(validateAccountForm({ name: 'Caja', value: '', type: 'main' }).ok).toBe(false)
    expect(validateAccountForm({ name: 'Caja', value: 'abc', type: 'main' }).ok).toBe(false)
    expect(validateAccountForm({ name: 'Caja', value: '-5', type: 'main' }).ok).toBe(false)
  })
})

describe('buildAccountFormData', () => {
  it('builds FormData with name, value and optional type', () => {
    const withType = buildAccountFormData({ name: 'Caja', value: '100', type: 'savings' })
    expect(withType.get('name')).toBe('Caja')
    expect(withType.get('value')).toBe('100')
    expect(withType.get('type')).toBe('savings')

    const withoutType = buildAccountFormData({ name: 'Caja', value: '100', type: '' })
    expect(withoutType.get('type')).toBeNull()
  })
})
