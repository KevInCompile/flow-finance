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

  it('scopes deletion to the session user', async () => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock.mockResolvedValueOnce({ rowCount: 1, rows: [] })

    await expect(deleteCategory(12)).resolves.toEqual({
      success: 'Categoria eliminada correctamente',
    })

    const sqlText = sqlMock.mock.calls[0][0].join('?')
    expect(sqlText).toContain('DELETE FROM categories')
    expect(sqlText).toContain('user_id')
    expect(sqlMock.mock.calls[0].slice(1)).toEqual([12, 'user-a'])
  })

  it('fails cleanly when the category is missing or not owned', async () => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock.mockResolvedValueOnce({ rowCount: 0, rows: [] })

    await expect(deleteCategory(12)).rejects.toThrow('Category not found')
  })
})
