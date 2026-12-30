import { beforeEach, describe, expect, it, vi } from 'vitest'

const getSessionMock = vi.fn()
const sqlMock = vi.fn()

vi.mock('@/app/api/session', () => ({
  getSession: () => getSessionMock(),
}))

vi.mock('@/lib/db', () => ({
  sql: (...args: unknown[]) => sqlMock(...args),
}))

import { deleteCategory } from './deleteCategory'

function usage(expenses: number, fixedExpenses: number) {
  return { rowCount: 1, rows: [{ expenses, fixed_expenses: fixedExpenses }] }
}

describe('deleteCategory', () => {
  beforeEach(() => {
    getSessionMock.mockReset()
    sqlMock.mockReset()
  })

  it('requires an authenticated session', async () => {
    getSessionMock.mockResolvedValueOnce(null)

    await expect(deleteCategory(1)).rejects.toThrow('Unauthorized')
    expect(sqlMock).not.toHaveBeenCalled()
  })

  it.each([0, -1, 1.5, Number.NaN, '12', null])('rejects the invalid id %s', async (id) => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })

    await expect(deleteCategory(id as number)).rejects.toThrow('Validation failed')
    expect(sqlMock).not.toHaveBeenCalled()
  })

  it('scopes the usage check and the deletion to the session user', async () => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock
      .mockResolvedValueOnce(usage(0, 0))
      .mockResolvedValueOnce({ rowCount: 1, rows: [] })

    await expect(deleteCategory(12)).resolves.toEqual({
      success: 'Categoria eliminada correctamente',
    })

    const usageText = sqlMock.mock.calls[0][0].join('?')
    expect(usageText).toContain('FROM expenses')
    expect(usageText).toContain('FROM fixed_expenses')
    expect(usageText).toContain("status = 'active'")
    expect(sqlMock.mock.calls[0].slice(1)).toEqual([12, 'user-a', 12, 'user-a'])

    const deleteText = sqlMock.mock.calls[1][0].join('?')
    expect(deleteText).toContain('DELETE FROM categories')
    expect(deleteText).toContain('user_id')
    expect(sqlMock.mock.calls[1].slice(1)).toEqual([12, 'user-a'])
  })

  it.each([
    [3, 0, '3 gastos asociados'],
    [0, 1, '1 gasto fijo activo asociado'],
    [2, 2, '2 gastos y 2 gastos fijos activos asociados'],
  ])('returns a 409 for %i expenses and %i fixed expenses', async (expenses, fixed, text) => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock.mockResolvedValueOnce(usage(expenses, fixed))

    await expect(deleteCategory(12)).resolves.toEqual({
      conflict: true,
      status: 409,
      expenses,
      fixedExpenses: fixed,
      message: expect.stringContaining(text),
    })
    expect(sqlMock).toHaveBeenCalledTimes(1)
  })

  it('returns the same 409 when an expense is added between the check and the delete', async () => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock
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
      .mockResolvedValueOnce(usage(0, 0))
      .mockRejectedValueOnce(new Error('connection lost'))

    await expect(deleteCategory(12)).rejects.toThrow('connection lost')
  })

  it('fails cleanly when the category is missing or not owned', async () => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock
      .mockResolvedValueOnce(usage(0, 0))
      .mockResolvedValueOnce({ rowCount: 0, rows: [] })

    await expect(deleteCategory(12)).rejects.toThrow('Category not found')
  })
})
