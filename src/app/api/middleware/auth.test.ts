import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextResponse } from 'next/server'

const getSessionMock = vi.fn()

vi.mock('../session', () => ({
  getSession: () => getSessionMock(),
}))

import { authMiddleware } from './auth'

describe('authMiddleware', () => {
  beforeEach(() => {
    getSessionMock.mockReset()
  })

  it('returns 401 when session is missing', async () => {
    getSessionMock.mockResolvedValue(null)
    const handler = vi.fn(async () => NextResponse.json({ ok: true }))
    const response = await authMiddleware(handler)(new Request('http://localhost/api/x'))
    expect(response.status).toBe(401)
    expect(handler).not.toHaveBeenCalled()
  })

  it('returns 401 when session.user.id is missing', async () => {
    getSessionMock.mockResolvedValue({ user: { email: 'a@b.com' } })
    const handler = vi.fn(async () => NextResponse.json({ ok: true }))
    const response = await authMiddleware(handler)(new Request('http://localhost/api/x'))
    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toEqual({ error: 'Forbidden' })
    expect(handler).not.toHaveBeenCalled()
  })

  it('invokes the handler when session.user.id is present', async () => {
    const session = { user: { id: 'user-1', email: 'a@b.com' } }
    getSessionMock.mockResolvedValue(session)
    const handler = vi.fn(async () => NextResponse.json({ ok: true }))
    const response = await authMiddleware(handler)(new Request('http://localhost/api/x'))
    expect(response.status).toBe(200)
    expect(handler).toHaveBeenCalledWith(expect.any(Request), session)
  })
})
