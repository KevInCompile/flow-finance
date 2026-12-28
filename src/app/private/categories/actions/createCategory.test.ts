import { beforeEach, describe, expect, it, vi } from 'vitest'

const getSessionMock = vi.fn()
const sqlMock = vi.fn()

vi.mock('@/app/api/session', () => ({
  getSession: () => getSessionMock(),
}))

vi.mock('@/lib/db', () => ({
  sql: (...args: unknown[]) => sqlMock(...args),
}))

import { createCategory } from './createCategory'

function form(data: Record<string, string>) {
  const formData = new FormData()
  for (const [key, value] of Object.entries(data)) formData.set(key, value)
  return formData
}

describe('createCategory', () => {
  beforeEach(() => {
    getSessionMock.mockReset()
    sqlMock.mockReset()
  })

  it('requires an authenticated session', async () => {
    getSessionMock.mockResolvedValueOnce(null)

    await expect(
      createCategory(form({ name: 'Food', color: '#e9b868', type: 'expense' })),
    ).rejects.toThrow('Unauthorized')
    expect(sqlMock).not.toHaveBeenCalled()
  })

  it('defaults type to expense when omitted', async () => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock.mockResolvedValueOnce({
      rows: [{ id: 1, name: 'Food', color: '#e9b868', type: 'expense' }],
    })

    await createCategory(form({ name: 'Food', color: '#e9b868' }))

    expect(sqlMock.mock.calls[0].slice(1)).toEqual(['Food', '#e9b868', 'expense', 'user-a'])
  })

  it('rejects invalid type, color, and name', async () => {
    getSessionMock.mockResolvedValue({ user: { id: 'user-a' } })

    await expect(
      createCategory(form({ name: 'Food', color: '#e9b868', type: 'transfer' })),
    ).rejects.toThrow(/Validation failed/)

    await expect(
      createCategory(form({ name: 'Food', color: 'red', type: 'expense' })),
    ).rejects.toThrow(/Validation failed/)

    await expect(
      createCategory(form({ name: '<script>', color: '#e9b868', type: 'expense' })),
    ).rejects.toThrow(/Validation failed/)

    expect(sqlMock).not.toHaveBeenCalled()
  })

  it('inserts a valid income category for the session user', async () => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock.mockResolvedValueOnce({
      rows: [{ id: 2, name: 'Salary', color: '#4ade80', type: 'income' }],
    })

    await expect(
      createCategory(form({ name: '  Salary  ', color: '#4ade80', type: 'income' })),
    ).resolves.toEqual({ id: 2, name: 'Salary', color: '#4ade80', type: 'income' })

    expect(sqlMock.mock.calls[0].slice(1)).toEqual(['Salary', '#4ade80', 'income', 'user-a'])
  })
})
