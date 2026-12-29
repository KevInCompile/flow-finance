import React, { isValidElement, type ReactElement, type ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import TableTransactions from './TableTransactions'

// TableTransactions JSX expects React in scope when invoked as a plain function.
;(globalThis as typeof globalThis & { React: typeof React }).React = React

const month = new Date().getMonth()
const year = new Date().getFullYear()
const day = (d: number) =>
  `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`

/** Realistic API shapes with overlapping expense/income ids (separate tables). */
const overlappingTransactions = [
  {
    id: 1,
    type_income: 'Salario',
    value: 3200000,
    date_register: day(3),
    account_id: 1,
    color: '#4ade80',
  },
  {
    id: 1,
    type: 'expense',
    description: 'Arriendo',
    categoryname: 'Casa',
    value: 900000,
    date_register: day(1),
    account_id: 1,
    color: '#a855f7',
  },
  {
    id: 2,
    type_income: 'Freelance',
    value: 450000,
    date_register: day(4),
    account_id: 1,
    color: '#4ade80',
  },
  {
    id: 2,
    type: 'expense',
    description: 'Uber',
    categoryname: 'Transporte',
    value: 14500,
    date_register: day(2),
    account_id: 1,
    color: '#38bdf8',
  },
  {
    id: 5,
    type: 'expense',
    description: 'Servicios del apto',
    categoryname: 'Casa',
    value: 210000,
    date_register: day(5),
    account_id: 1,
    color: '#a855f7',
  },
]

const baseProps = {
  data: overlappingTransactions,
  monthCurrent: month,
  deleteIncome: () => undefined,
  deleteExpense: () => undefined,
  setAccounts: () => undefined,
  accounts: [],
}

function walk(node: ReactNode, visit: (el: ReactElement) => void) {
  if (node == null || typeof node === 'boolean') return
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit)
    return
  }
  if (!isValidElement(node)) return
  visit(node)
  walk((node.props as { children?: ReactNode }).children, visit)
}

function classNameOf(el: ReactElement): string {
  const value = (el.props as { className?: string }).className
  return typeof value === 'string' ? value : ''
}

function findByClass(root: ReactNode, fragment: string): ReactElement | null {
  let found: ReactElement | null = null
  walk(root, (el) => {
    if (!found && classNameOf(el).includes(fragment)) found = el
  })
  return found
}

function flattenElements(node: ReactNode): ReactElement[] {
  if (node == null || typeof node === 'boolean') return []
  if (Array.isArray(node)) return node.flatMap(flattenElements)
  if (isValidElement(node)) return [node]
  return []
}

function keyedDirectChildren(parent: ReactElement): React.Key[] {
  return flattenElements((parent.props as { children?: ReactNode }).children)
    .map((el) => el.key)
    .filter((key): key is React.Key => key != null)
}

function assertUniqueKeys(keys: React.Key[], label: string) {
  expect(keys.length, `${label}: expected keyed rows`).toBeGreaterThan(0)
  expect(new Set(keys.map(String)).size, `${label}: duplicate keys ${keys.join(', ')}`).toBe(
    keys.length,
  )
}

describe('TableTransactions list keys', () => {
  it('uses unique keys for flat rows when expense and income ids overlap', () => {
    const tree = TableTransactions({ ...baseProps, isAgruped: false })
    const list = findByClass(tree, 'movimientos')
    expect(list).not.toBeNull()
    assertUniqueKeys(keyedDirectChildren(list!), 'flat list')
  })

  it('uses unique keys for grouped rows and detail rows when ids overlap', () => {
    const tree = TableTransactions({ ...baseProps, isAgruped: true })
    const list = findByClass(tree, 'movimientos')
    expect(list).not.toBeNull()

    const groupKeys = keyedDirectChildren(list!)
    assertUniqueKeys(groupKeys, 'grouped list')

    const detailKeyLists: React.Key[][] = []
    walk(list, (el) => {
      if (!classNameOf(el).includes('space-y-3')) return
      const keys = keyedDirectChildren(el)
      if (keys.length > 0) detailKeyLists.push(keys)
    })

    expect(detailKeyLists.length, 'grouped detail lists').toBeGreaterThan(0)
    for (const [index, keys] of detailKeyLists.entries()) {
      assertUniqueKeys(keys, `grouped details[${index}]`)
    }
  })
})
