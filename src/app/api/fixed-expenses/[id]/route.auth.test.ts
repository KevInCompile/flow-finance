import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getSessionMock, updateMock, deleteMock } = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  updateMock: vi.fn(),
  deleteMock: vi.fn(),
}))

vi.mock('../../session', () => ({
  getSession: () => getSessionMock(),
}))

vi.mock('@/lib/fixed-expenses/service', () => ({
  updateFixedExpense: (...args: unknown[]) => updateMock(...args),
  deleteFixedExpense: (...args: unknown[]) => deleteMock(...args),
}))

import { DELETE, PATCH } from './route'

describe('fixed-expenses [id] anti-IDOR', () => {
  beforeEach(() => {
    getSessionMock.mockReset()
    updateMock.mockReset()
    deleteMock.mockReset()
    getSessionMock.mockResolvedValue({ user: { id: 'owner-1' } })
  })

  it('returns 401 without session', async () => {
    getSessionMock.mockResolvedValue(null)
    const response = await PATCH(
      new Request('http://localhost/api/fixed-expenses/1', {
        method: 'PATCH',
        body: JSON.stringify({ status: 'paused' }),
      }),
      { params: { id: '1' } },
    )
    expect(response.status).toBe(401)
  })

  it('scopes PATCH by session user and returns 404 when not owned', async () => {
    updateMock.mockResolvedValue(null)
    const response = await PATCH(
      new Request('http://localhost/api/fixed-expenses/9', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ user_id: 'attacker', status: 'paused' }),
      }),
      { params: { id: '9' } },
    )
    expect(response.status).toBe(404)
    expect(updateMock).toHaveBeenCalledWith(
      9,
      'owner-1',
      expect.objectContaining({ status: 'paused' }),
    )
  })

  it('scopes DELETE by session user', async () => {
    deleteMock.mockResolvedValue(true)
    const response = await DELETE(new Request('http://localhost/api/fixed-expenses/9'), {
      params: { id: '9' },
    })
    expect(response.status).toBe(200)
    expect(deleteMock).toHaveBeenCalledWith(9, 'owner-1')
  })
})
