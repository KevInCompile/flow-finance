import { beforeEach, describe, expect, it, vi } from 'vitest'

const {
  getSessionMock,
  listNotificationsMock,
  materializeMock,
  setNotificationReadMock,
  markAllMock,
} = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  listNotificationsMock: vi.fn(),
  materializeMock: vi.fn(),
  setNotificationReadMock: vi.fn(),
  markAllMock: vi.fn(),
}))

vi.mock('../session', () => ({
  getSession: () => getSessionMock(),
}))

vi.mock('@/lib/notifications', () => ({
  listNotifications: (...args: unknown[]) => listNotificationsMock(...args),
  materializeUpcomingDebtNotifications: (...args: unknown[]) => materializeMock(...args),
  setNotificationRead: (...args: unknown[]) => setNotificationReadMock(...args),
  markAllNotificationsRead: (...args: unknown[]) => markAllMock(...args),
}))

vi.mock('@/lib/rate-limit', async () => {
  const actual = await vi.importActual<typeof import('@/lib/rate-limit')>('@/lib/rate-limit')
  return {
    ...actual,
    resetRateLimitStore: actual.resetRateLimitStore,
  }
})

import { resetRateLimitStore } from '@/lib/rate-limit'
import { GET } from './route'
import { PATCH } from './[id]/route'
import { POST } from './read-all/route'

describe('GET /api/notifications', () => {
  beforeEach(() => {
    resetRateLimitStore()
    getSessionMock.mockReset()
    listNotificationsMock.mockReset()
    materializeMock.mockReset()
    getSessionMock.mockResolvedValue({ user: { id: 'user-1' } })
    materializeMock.mockResolvedValue(0)
    listNotificationsMock.mockResolvedValue({ items: [], unreadCount: 0 })
  })

  it('requires session', async () => {
    getSessionMock.mockResolvedValue(null)
    const response = await GET(new Request('http://localhost/api/notifications'))
    expect(response.status).toBe(401)
  })

  it('materializes debt notifications best-effort and returns items', async () => {
    listNotificationsMock.mockResolvedValue({
      items: [{ id: 1, title: 'Pago' }],
      unreadCount: 1,
    })
    materializeMock.mockRejectedValueOnce(new Error('db down'))

    const response = await GET(
      new Request('http://localhost/api/notifications?unreadOnly=false&limit=20'),
    )
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      items: [{ id: 1, title: 'Pago' }],
      unreadCount: 1,
    })
    expect(materializeMock).toHaveBeenCalledWith('user-1')
    expect(listNotificationsMock).toHaveBeenCalledWith('user-1', {
      unreadOnly: false,
      limit: 20,
    })
  })

  it('clamps limit between 1 and 50', async () => {
    const response = await GET(new Request('http://localhost/api/notifications?limit=999'))
    expect(response.status).toBe(400)
  })

  it('returns a generic 500 without leaking error.message', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    listNotificationsMock.mockRejectedValueOnce(new Error('secret db connection string'))

    const response = await GET(new Request('http://localhost/api/notifications'))
    expect(response.status).toBe(500)
    const body = await response.json()
    expect(body).toEqual({ error: 'Error interno al procesar notificaciones' })
    expect(JSON.stringify(body)).not.toContain('secret')
    expect(spy).toHaveBeenCalled()
    spy.mockRestore()
  })
})

describe('PATCH /api/notifications/[id]', () => {
  beforeEach(() => {
    resetRateLimitStore()
    getSessionMock.mockReset()
    setNotificationReadMock.mockReset()
    getSessionMock.mockResolvedValue({ user: { id: 'user-1' } })
  })

  it('requires session and validates body/id', async () => {
    getSessionMock.mockResolvedValue(null)
    let response = await PATCH(new Request('http://localhost/api/notifications/1', {
      method: 'PATCH',
      body: JSON.stringify({ read: true }),
    }), { params: { id: '1' } })
    expect(response.status).toBe(401)

    getSessionMock.mockResolvedValue({ user: { id: 'user-1' } })
    response = await PATCH(new Request('http://localhost/api/notifications/abc', {
      method: 'PATCH',
      body: JSON.stringify({ read: true }),
    }), { params: { id: 'abc' } })
    expect(response.status).toBe(400)

    response = await PATCH(new Request('http://localhost/api/notifications/1', {
      method: 'PATCH',
      body: JSON.stringify({ read: 'yes' }),
    }), { params: { id: '1' } })
    expect(response.status).toBe(400)
  })

  it('enforces ownership with 404 when missing or foreign', async () => {
    setNotificationReadMock.mockResolvedValueOnce(null)
    const response = await PATCH(
      new Request('http://localhost/api/notifications/9', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ read: true }),
      }),
      { params: { id: '9' } },
    )
    expect(response.status).toBe(404)
    expect(setNotificationReadMock).toHaveBeenCalledWith('user-1', 9, true)
  })

  it('marks owned notification as read', async () => {
    setNotificationReadMock.mockResolvedValueOnce({ id: 9, read_at: '2024-01-01' })
    const response = await PATCH(
      new Request('http://localhost/api/notifications/9', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ read: true }),
      }),
      { params: { id: '9' } },
    )
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ id: 9, read_at: '2024-01-01' })
  })

  it('returns a generic 500 without leaking error.message', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    setNotificationReadMock.mockRejectedValueOnce(new Error('secret stack frame'))

    const response = await PATCH(
      new Request('http://localhost/api/notifications/9', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ read: true }),
      }),
      { params: { id: '9' } },
    )
    expect(response.status).toBe(500)
    const body = await response.json()
    expect(body).toEqual({ error: 'Error interno al procesar notificaciones' })
    expect(JSON.stringify(body)).not.toContain('secret')
    spy.mockRestore()
  })
})

describe('POST /api/notifications/read-all', () => {
  beforeEach(() => {
    resetRateLimitStore()
    getSessionMock.mockReset()
    markAllMock.mockReset()
    getSessionMock.mockResolvedValue({ user: { id: 'user-1' } })
  })

  it('marks all unread for the session user', async () => {
    markAllMock.mockResolvedValueOnce(3)
    const response = await POST(new Request('http://localhost/api/notifications/read-all', {
      method: 'POST',
    }))
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ updatedCount: 3 })
    expect(markAllMock).toHaveBeenCalledWith('user-1')
  })

  it('returns a generic 500 without leaking error.message', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    markAllMock.mockRejectedValueOnce(new Error('secret internal detail'))

    const response = await POST(new Request('http://localhost/api/notifications/read-all', {
      method: 'POST',
    }))
    expect(response.status).toBe(500)
    const body = await response.json()
    expect(body).toEqual({ error: 'Error interno al procesar notificaciones' })
    expect(JSON.stringify(body)).not.toContain('secret')
    spy.mockRestore()
  })
})
