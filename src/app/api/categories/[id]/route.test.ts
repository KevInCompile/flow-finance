import { beforeEach, describe, expect, it, vi } from 'vitest'

const getSessionMock = vi.fn()
const sqlMock = vi.fn()

vi.mock('../../session', () => ({
  getSession: () => getSessionMock(),
}))

vi.mock('@/lib/db', () => ({
  sql: (...args: unknown[]) => sqlMock(...args),
}))

import { PATCH } from './route'

describe('PATCH /api/categories/[id]', () => {
  beforeEach(() => {
    getSessionMock.mockReset()
    sqlMock.mockReset()
  })

  it('returns 401 without a session', async () => {
    getSessionMock.mockResolvedValueOnce(null)
    const response = await PATCH(
      new Request('http://localhost/api/categories/1', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Food', color: '#e9b868', type: 'expense' }),
      }),
      { params: { id: '1' } },
    )
    expect(response.status).toBe(401)
    expect(sqlMock).not.toHaveBeenCalled()
  })

  it('returns 400 for invalid ids or bodies', async () => {
    getSessionMock.mockResolvedValue({ user: { id: 'user-a' } })

    let response = await PATCH(
      new Request('http://localhost/api/categories/abc', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Food', color: '#e9b868', type: 'expense' }),
      }),
      { params: { id: 'abc' } },
    )
    expect(response.status).toBe(400)

    response = await PATCH(
      new Request('http://localhost/api/categories/1', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Food', color: 'bad', type: 'expense' }),
      }),
      { params: { id: '1' } },
    )
    expect(response.status).toBe(400)
    expect(sqlMock).not.toHaveBeenCalled()
  })

  it('ignores forged user_id and returns 404 when not owned', async () => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock.mockResolvedValueOnce({ rowCount: 0, rows: [] })

    const response = await PATCH(
      new Request('http://localhost/api/categories/9', {
        method: 'PATCH',
        body: JSON.stringify({
          name: 'Food',
          color: '#e9b868',
          type: 'expense',
          user_id: 'attacker',
        }),
      }),
      { params: { id: '9' } },
    )

    expect(response.status).toBe(404)
    expect(sqlMock.mock.calls[0].slice(1)).toEqual([
      'Food',
      '#e9b868',
      'expense',
      9,
      'user-a',
    ])
  })

  it('updates an owned category', async () => {
    getSessionMock.mockResolvedValueOnce({ user: { id: 'user-a' } })
    sqlMock.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{ id: 3, name: 'Bonus', color: '#4ade80', type: 'income' }],
    })

    const response = await PATCH(
      new Request('http://localhost/api/categories/3', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Bonus', color: '#4ade80', type: 'income' }),
      }),
      { params: { id: '3' } },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      id: 3,
      name: 'Bonus',
      color: '#4ade80',
      type: 'income',
    })
  })
})
