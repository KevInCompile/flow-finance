import { describe, expect, it } from 'vitest'
import { validateExpenseForm } from './validateExpenseForm'

describe('validateExpenseForm', () => {
  it('rejects missing category', () => {
    expect(
      validateExpenseForm({
        accountid: 1,
        categoryid: 0,
        value: 10,
      }),
    ).toBe('Debes seleccionar una categoría')

    expect(
      validateExpenseForm({
        accountid: '1',
        categoryid: '',
        value: '10',
      }),
    ).toBe('Debes seleccionar una categoría')
  })

  it('rejects missing account', () => {
    expect(
      validateExpenseForm({
        accountid: '0',
        categoryid: 2,
        value: 10,
      }),
    ).toBe('Debes seleccionar una cuenta')
  })

  it('rejects non-positive amounts', () => {
    expect(
      validateExpenseForm({
        accountid: 1,
        categoryid: 2,
        value: 0,
      }),
    ).toBe('El monto debe ser mayor a cero')
  })

  it('accepts a complete expense payload', () => {
    expect(
      validateExpenseForm({
        accountid: '1',
        categoryid: '2',
        value: '12.5',
      }),
    ).toBeNull()
  })
})
