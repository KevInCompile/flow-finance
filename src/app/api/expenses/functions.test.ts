import { beforeEach, describe, expect, it, vi } from 'vitest'

const { queryMock, withTransactionMock } = vi.hoisted(() => {
  const queryMock = vi.fn()
  const withTransactionMock = vi.fn(async (run: (query: typeof queryMock) => Promise<unknown>) =>
    run(queryMock),
  )
  return { queryMock, withTransactionMock }
})

vi.mock('@/lib/db', () => ({
  withTransaction: (run: (query: typeof queryMock) => Promise<unknown>) => withTransactionMock(run),
  sql: queryMock,
}))

import { deleteExpense, insertExpense } from './functions'

function result(rows: unknown[] = [], rowCount = rows.length) {
  return { rows, rowCount }
}

describe('insertExpense ownership', () => {
  beforeEach(() => {
    queryMock.mockReset()
    withTransactionMock.mockClear()
  })

  it('rejects missing or zero category/account before querying', async () => {
    await expect(
      insertExpense({
        user_id: 'user-a',
        value: 10,
        accountid: '1',
        categoryid: '0',
        description: 'coffee',
        date: '2024-01-01',
      }),
    ).rejects.toThrow('Account and category are required')

    await expect(
      insertExpense({
        user_id: 'user-a',
        value: 10,
        accountid: 0 as unknown as string,
        categoryid: '2',
        description: 'coffee',
        date: '2024-01-01',
      }),
    ).rejects.toThrow('Account and category are required')

    expect(queryMock).not.toHaveBeenCalled()
  })

  it('rejects when the account is not owned', async () => {
    queryMock.mockResolvedValueOnce(result([], 0))

    await expect(
      insertExpense({
        user_id: 'user-a',
        value: 10,
        accountid: '1',
        categoryid: '2',
        description: 'coffee',
        date: '2024-01-01',
      }),
    ).rejects.toThrow('Account not found')
  })

  it('rejects when the category is not owned', async () => {
    queryMock.mockResolvedValueOnce(result([{ id: 1 }], 1)).mockResolvedValueOnce(result([], 0))

    await expect(
      insertExpense({
        user_id: 'user-a',
        value: 10,
        accountid: '1',
        categoryid: '2',
        description: 'coffee',
        date: '2024-01-01',
      }),
    ).rejects.toThrow('Category not found')
  })

  it('inserts and updates balance inside a transaction when owned', async () => {
    queryMock
      .mockResolvedValueOnce(result([{ id: 1 }], 1))
      .mockResolvedValueOnce(result([{ id: 2 }], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(
        result([{ id: 9, description: 'coffee', value: 10, accountid: 1 }], 1),
      )

    const row = await insertExpense({
      user_id: 'user-a',
      value: 10,
      accountid: '1',
      categoryid: '2',
      description: 'coffee',
      date: '2024-01-01',
    })

    expect(withTransactionMock).toHaveBeenCalledTimes(1)
    expect(row).toMatchObject({ id: 9, description: 'coffee' })

    const texts = queryMock.mock.calls.map((call) => call[0].join('?'))
    expect(texts[0]).toContain('FROM accounts')
    expect(texts[1]).toContain('FROM categories')
    expect(texts[2]).toContain('INSERT INTO expenses')
    expect(texts[3]).toContain('UPDATE accounts')
  })
})

describe('deleteExpense ownership', () => {
  beforeEach(() => {
    queryMock.mockReset()
    withTransactionMock.mockClear()
  })

  it('rejects when the expense is not owned', async () => {
    queryMock.mockResolvedValueOnce(result([], 0))

    await expect(deleteExpense('5', 'user-a')).rejects.toThrow('Expense not found')
  })

  it('refunds and deletes only owned expenses', async () => {
    queryMock
      .mockResolvedValueOnce(result([{ id: 5, value: '12', account_id: 3 }], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))

    await deleteExpense('5', 'user-a')

    const texts = queryMock.mock.calls.map((call) => call[0].join('?'))
    expect(texts[0]).toContain('FROM expenses')
    expect(texts[0]).toContain('user_id')
    expect(queryMock.mock.calls[0].slice(1)).toEqual(['5', 'user-a'])
    expect(texts[1]).toContain('UPDATE accounts')
    expect(texts[2]).toContain('DELETE FROM expenses')
  })
})
