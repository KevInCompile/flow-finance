import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getSessionMock, listMock, createMock } = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  listMock: vi.fn(),
  createMock: vi.fn(),
}))

vi.mock('../session', () => ({
  getSession: () => getSessionMock(),
}))

vi.mock('@/lib/fixed-expenses/service', () => ({
  listFixedExpenses: (...args: unknown[]) => listMock(...args),
  createFixedExpense: (...args: unknown[]) => createMock(...args),
}))

import { GET, POST } from './route'

describe('fixed-expenses route auth / ownership', () => {
  beforeEach(() => {
    getSessionMock.mockReset()
    listMock.mockReset()
    createMock.mockReset()
    getSessionMock.mockResolvedValue({ user: { id: 'owner-1' } })
    listMock.mockResolvedValue([])
    createMock.mockResolvedValue({ id: 1, user_id: 'owner-1' })
  })

  it('rejects unauthenticated GET/POST', async () => {
    getSessionMock.mockResolvedValue(null)
    expect((await GET(new Request('http://localhost/api/fixed-expenses'))).status).toBe(401)
    expect(
      (
        await POST(
          new Request('http://localhost/api/fixed-expenses', {
            method: 'POST',
            body: JSON.stringify({}),
          }),
        )
      ).status,
    ).toBe(401)
  })

  it('lists only via session user id', async () => {
    const response = await GET(new Request('http://localhost/api/fixed-expenses'))
    expect(response.status).toBe(200)
    expect(listMock).toHaveBeenCalledWith('owner-1')
  })

  it('creates with session user id and strips client user_id', async () => {
    const response = await POST(
      new Request('http://localhost/api/fixed-expenses', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          user_id: 'attacker',
          userId: 'attacker',
          name: 'Arriendo',
          amount: 100,
          amountMode: 'fixed',
          frequency: 'monthly',
          anchorDay: 1,
          startDate: '2026-03-01',
          autoDebit: true,
          accountId: 3,
          categoryId: 4,
        }),
      }),
    )

    expect(response.status).toBe(201)
    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'owner-1',
        accountId: 3,
        categoryId: 4,
        name: 'Arriendo',
      }),
    )
    expect(createMock.mock.calls[0][0].userId).not.toBe('attacker')
  })
})
