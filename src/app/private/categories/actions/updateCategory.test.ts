import { beforeEach, describe, expect, it, vi } from 'vitest'

const getSessionMock = vi.fn()
const sqlMock = vi.fn()

vi.mock('@/app/api/session', () => ({
  getSession: () => getSessionMock(),
}))

vi.mock('@/lib/db', () => ({
  sql: (...args: unknown[]) => sqlMock(...args),
}))

import { updateCategory } from './updateCategory'

describe('updateCategory', () => {
  beforeEach(() => {
    getSessionMock.mockReset()
    sqlMock.mockReset()
  })

  it('requires an authenticated session', async () => {
    getSessionMock.mockResolvedValueOnce(null)

    await expect(
      updateCategory(1, { name: 'Food', color: '#e9b868', type: 'expense' }),
    ).rejects.toThrow('Unauthorized')
    expect(sqlMock).not.toHaveBeenCalled()
  })

  it('rejects invalid payloads before touching the database', async () => {
    getSessionMock.mockResolvedValue({ user: { id: 'user-a' } })

    await expect(
      updateCategory(1, { name: '', color: '#e9b868', type: 'expense' }),
    ).rejects.toThrow(/Validation failed/)

    await expect(
      updateCategory(1, { name: 'Food', color: '#fff', type: 'expense' }),
    ).rejects.toThrow(/Validation failed/)

    await expect(
      updateCategory(1, { name: 'Food', color: '#e9b868', type: 'other' }),
    ).rejects.toThrow(/Validation failed/)

    expect(sqlMock).not.toHaveBeenCalled()
  })

  it('scopes the update to the session user', async () => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{ id: 12, name: 'Rent', color: '#f0809a', type: 'expense' }],
    })

    await expect(
      updateCategory(12, { name: 'Rent', color: '#f0809a', type: 'expense' }),
    ).resolves.toEqual({ id: 12, name: 'Rent', color: '#f0809a', type: 'expense' })

    const sqlText = sqlMock.mock.calls[0][0].join('?')
    expect(sqlText).toContain('UPDATE categories')
    expect(sqlText).toContain('user_id')
    expect(sqlMock.mock.calls[0].slice(1)).toEqual([
      'Rent',
      '#f0809a',
      'expense',
      12,
      'user-a',
    ])
  })

  it('fails cleanly when the category is missing or not owned', async () => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock.mockResolvedValueOnce({ rowCount: 0, rows: [] })

    await expect(
      updateCategory(12, { name: 'Rent', color: '#f0809a', type: 'expense' }),
    ).rejects.toThrow('Category not found')
  })
})
