import { beforeEach, describe, expect, it, vi } from 'vitest'

const getSessionMock = vi.fn()
const sqlMock = vi.fn()
const withTransactionMock = vi.fn(async (run: (query: typeof sqlMock) => Promise<unknown>) =>
  run(sqlMock),
)

vi.mock('@/app/api/session', () => ({
  getSession: () => getSessionMock(),
}))

vi.mock('@/lib/db', () => ({
  sql: (...args: unknown[]) => sqlMock(...args),
  withTransaction: (run: (query: typeof sqlMock) => Promise<unknown>) => withTransactionMock(run),
}))

import { deleteCategory } from './deleteCategory'

function usage(expenses: number, fixedExpenses: number) {
  return { rowCount: 1, rows: [{ expenses, fixed_expenses: fixedExpenses }] }
}

function locked() {
  return { rowCount: 1, rows: [{ id: 12 }] }
}

describe('deleteCategory', () => {
  beforeEach(() => {
    getSessionMock.mockReset()
    sqlMock.mockReset()
    withTransactionMock.mockClear()
  })

  it('requires an authenticated session', async () => {
    getSessionMock.mockResolvedValueOnce(null)

    await expect(deleteCategory(1)).rejects.toThrow('Unauthorized')
    expect(sqlMock).not.toHaveBeenCalled()
    expect(withTransactionMock).not.toHaveBeenCalled()
  })

  it.each([0, -1, 1.5, Number.NaN, '12', null])('rejects the invalid id %s', async (id) => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })

    await expect(deleteCategory(id as number)).rejects.toThrow('Validation failed')
    expect(sqlMock).not.toHaveBeenCalled()
    expect(withTransactionMock).not.toHaveBeenCalled()
  })

  it('locks the category and scopes the usage check and deletion to the session user', async () => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock
      .mockResolvedValueOnce(locked())
      .mockResolvedValueOnce(usage(0, 0))
      .mockResolvedValueOnce({ rowCount: 1, rows: [] })

    await expect(deleteCategory(12)).resolves.toEqual({
      success: 'Categoria eliminada correctamente',
    })

    expect(withTransactionMock).toHaveBeenCalledTimes(1)

    const lockText = sqlMock.mock.calls[0][0].join('?')
    expect(lockText).toContain('FROM categories')
    expect(lockText).toContain('FOR UPDATE')
    expect(sqlMock.mock.calls[0].slice(1)).toEqual([12, 'user-a'])

    const usageText = sqlMock.mock.calls[1][0].join('?')
    expect(usageText).toContain('FROM expenses')
    expect(usageText).toContain('FROM fixed_expenses')
    expect(usageText).not.toContain('status')
    expect(sqlMock.mock.calls[1].slice(1)).toEqual([12, 'user-a', 12, 'user-a'])

    const deleteText = sqlMock.mock.calls[2][0].join('?')
    expect(deleteText).toContain('DELETE FROM categories')
    expect(deleteText).toContain('user_id')
    expect(sqlMock.mock.calls[2].slice(1)).toEqual([12, 'user-a'])
  })

  it.each([
    [3, 0, '3 gastos asociados'],
    [0, 1, '1 gasto fijo asociado'],
    [2, 2, '2 gastos y 2 gastos fijos asociados'],
  ])('returns a 409 for %i expenses and %i fixed expenses', async (expenses, fixed, text) => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock.mockResolvedValueOnce(locked()).mockResolvedValueOnce(usage(expenses, fixed))

    await expect(deleteCategory(12)).resolves.toEqual({
      conflict: true,
      status: 409,
      expenses,
      fixedExpenses: fixed,
      message: expect.stringContaining(text),
    })
    expect(sqlMock).toHaveBeenCalledTimes(2)
  })

  it('returns the same 409 when an expense is added between the check and the delete', async () => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock
      .mockResolvedValueOnce(locked())
      .mockResolvedValueOnce(usage(0, 0))
      .mockRejectedValueOnce(Object.assign(new Error('fk'), { code: '23503' }))
      .mockResolvedValueOnce(usage(1, 0))

    await expect(deleteCategory(12)).resolves.toMatchObject({
      conflict: true,
      status: 409,
      expenses: 1,
      message: expect.stringContaining('1 gasto asociado'),
    })
  })

  it('rethrows other database errors', async () => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock
      .mockResolvedValueOnce(locked())
      .mockResolvedValueOnce(usage(0, 0))
      .mockRejectedValueOnce(new Error('connection lost'))

    await expect(deleteCategory(12)).rejects.toThrow('connection lost')
  })

  it('fails cleanly when the category is missing or not owned', async () => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock.mockResolvedValueOnce({ rowCount: 0, rows: [] })

    await expect(deleteCategory(12)).rejects.toThrow('Category not found')
    expect(sqlMock).toHaveBeenCalledTimes(1)
  })
})
