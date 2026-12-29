import { describe, expect, it } from 'vitest'
import { filterTransactionsBySearch } from './filterTransactionsBySearch'

const sample = [
  {
    id: 1,
    type: 'expense',
    description: 'Arriendo',
    categoryname: 'Casa',
    value: 900000,
  },
  {
    id: 2,
    type: 'expense',
    description: 'Uber',
    categoryname: 'Transporte',
    value: 14500,
  },
  {
    id: 1,
    type_income: 'Salario',
    value: 3200000,
  },
  {
    id: 2,
    type_income: 'Freelance',
    value: 450000,
  },
  {
    id: 5,
    type: 'expense',
    description: 'Servicios del apto',
    categoryname: 'Casa',
    value: 210000,
  },
]

describe('filterTransactionsBySearch', () => {
  it('hides non-matching incomes when searching an expense category', () => {
    const filtered = filterTransactionsBySearch(sample, 'casa')

    expect(filtered).toEqual([
      expect.objectContaining({ id: 1, type: 'expense', categoryname: 'Casa' }),
      expect.objectContaining({ id: 5, type: 'expense', categoryname: 'Casa' }),
    ])
    expect(filtered.some((item) => item.type_income)).toBe(false)
  })

  it('keeps incomes whose name matches the search term', () => {
    const filtered = filterTransactionsBySearch(sample, 'salario')

    expect(filtered).toHaveLength(1)
    expect(filtered[0]?.type_income).toBe('Salario')
  })

  it('restores every transaction when the search is cleared', () => {
    expect(filterTransactionsBySearch(sample, '')).toHaveLength(sample.length)
  })
})
