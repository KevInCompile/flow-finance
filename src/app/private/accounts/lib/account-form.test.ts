import { describe, expect, it } from 'vitest'
import {
  buildAccountFormData,
  normalizeAccountAmount,
  validateAccountForm,
} from './account-form'

describe('normalizeAccountAmount', () => {
  it('keeps plain decimal values', () => {
    expect(normalizeAccountAmount('1200.50')).toBe('1200.50')
    expect(normalizeAccountAmount('  42  ')).toBe('42')
  })

  it('normalizes comma decimals from mobile keyboards', () => {
    expect(normalizeAccountAmount('1200,50')).toBe('1200.50')
    expect(normalizeAccountAmount('$1.200,50')).toBe('1200.50')
    expect(normalizeAccountAmount('1,200.50')).toBe('1200.50')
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
