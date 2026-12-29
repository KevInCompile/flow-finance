import { describe, expect, it } from 'vitest'
import { transactionRowKey } from './transactionRowKey'

describe('transactionRowKey', () => {
  it('keeps expense and income rows distinct when numeric ids overlap', () => {
    const rows = [
      { id: 1, type_income: 'Salario', value: 3200000 },
      { id: 1, type: 'expense', description: 'Arriendo', categoryname: 'Casa', value: 900000 },
      { id: 2, type_income: 'Freelance', value: 450000 },
      { id: 2, type: 'expense', description: 'Uber', categoryname: 'Transporte', value: 14500 },
      { id: 5, type: 'expense', description: 'Servicios del apto', categoryname: 'Casa', value: 210000 },
    ]

    const keys = rows.map(transactionRowKey)

    expect(keys).toEqual([
      'income-1',
      'expense-1',
      'income-2',
      'expense-2',
      'expense-5',
    ])
    expect(new Set(keys).size).toBe(rows.length)
    expect(transactionRowKey(rows[0])).not.toBe(transactionRowKey(rows[1]))
  })

  it('id-only keys collide on realistic mixed API shapes', () => {
    const expense = { id: 1, type: 'expense', categoryname: 'Casa' }
    const income = { id: 1, type_income: 'Salario' }

    expect(String(expense.id)).toBe(String(income.id))
    expect(transactionRowKey(expense)).not.toBe(transactionRowKey(income))
  })
})
