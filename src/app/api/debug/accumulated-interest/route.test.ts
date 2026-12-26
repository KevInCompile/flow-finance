import { beforeEach, describe, expect, it, vi } from 'vitest'

const getSessionMock = vi.fn()
const sqlMock = vi.fn()

vi.mock('../../session', () => ({
  getSession: () => getSessionMock(),
}))

vi.mock('@/lib/db', () => ({
  sql: (...args: unknown[]) => sqlMock(...args),
}))

describe('debug accumulated-interest production guard', () => {
  beforeEach(() => {
    vi.resetModules()
    getSessionMock.mockReset()
    sqlMock.mockReset()
    getSessionMock.mockResolvedValue({ user: { id: 'user-1', name: 'Ada' } })
  })

  it('returns 404 in production before handling requests', async () => {
    const previous = process.env.NODE_ENV
    process.env.NODE_ENV = 'production'
    const { GET } = await import('./route')
    const response = await GET(new Request('http://localhost/api/debug/accumulated-interest'))
    expect(response.status).toBe(404)
    expect(sqlMock).not.toHaveBeenCalled()
    process.env.NODE_ENV = previous
  })

  it('allows authenticated access outside production', async () => {
    const previous = process.env.NODE_ENV
    process.env.NODE_ENV = 'test'
    sqlMock.mockResolvedValue({ rows: [] })
    const { GET } = await import('./route')
    const response = await GET(new Request('http://localhost/api/debug/accumulated-interest'))
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      total_debts: 0,
      problems_summary: { total: 0 },
    })
    process.env.NODE_ENV = previous
  })
})
