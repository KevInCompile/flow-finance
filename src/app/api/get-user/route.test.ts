import { beforeEach, describe, expect, it, vi } from 'vitest'

const { queryMock, getSessionMock } = vi.hoisted(() => {
  const queryMock = vi.fn()
  const getSessionMock = vi.fn()
  return { queryMock, getSessionMock }
})

vi.mock('@/lib/db', () => ({
  sql: (...args: unknown[]) => queryMock(...args),
}))

vi.mock('../session', () => ({
  getSession: () => getSessionMock(),
}))

import { GET, POST } from './route'
import { isMissingPeriodStartDayColumn } from './period-start-day'

function result(rows: unknown[] = [], rowCount = rows.length) {
  return { rows, rowCount }
}

describe('isMissingPeriodStartDayColumn', () => {
  it('detects Postgres undefined_column for period_start_day', () => {
    expect(
      isMissingPeriodStartDayColumn({
        code: '42703',
        message: 'column "period_start_day" does not exist',
      }),
    ).toBe(true)
    expect(
      isMissingPeriodStartDayColumn({
        code: '42703',
        message: 'column "currency" does not exist',
      }),
    ).toBe(false)
    expect(isMissingPeriodStartDayColumn(new Error('boom'))).toBe(false)
  })
})

describe('get-user preferences', () => {
  beforeEach(() => {
    queryMock.mockReset()
    getSessionMock.mockReset()
    getSessionMock.mockResolvedValue({ user: { id: 'owner-1' } })
  })

  it('rejects unauthenticated calls', async () => {
    getSessionMock.mockResolvedValue(null)
    const response = await GET(new Request('http://localhost/api/get-user'))
    expect(response.status).toBe(401)
  })

  it('GET returns currency and period_start_day scoped to the session user', async () => {
    queryMock.mockResolvedValueOnce(
      result([{ currency: 'COP', period_start_day: 28 }], 1),
    )

    const response = await GET(new Request('http://localhost/api/get-user'))
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      result: 'COP',
      period_start_day: 28,
    })
    expect(queryMock.mock.calls[0].slice(1)).toEqual(['owner-1'])
  })

  it('GET degrades to day 1 when period_start_day column is missing', async () => {
    queryMock
      .mockRejectedValueOnce({
        code: '42703',
        message: 'column "period_start_day" does not exist',
      })
      .mockResolvedValueOnce(result([{ currency: 'USD' }], 1))

    const response = await GET(new Request('http://localhost/api/get-user'))
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      result: 'USD',
      period_start_day: 1,
    })
    const fallbackSql = queryMock.mock.calls[1][0].join('?')
    expect(fallbackSql).toContain('SELECT currency FROM user_currency_preferences')
    expect(fallbackSql).not.toContain('period_start_day')
  })

  it('GET defaults period_start_day to 1 when the user has no row', async () => {
    queryMock.mockResolvedValueOnce(result([], 0))
    const response = await GET(new Request('http://localhost/api/get-user'))
    await expect(response.json()).resolves.toEqual({
      result: null,
      period_start_day: 1,
    })
  })

  it('POST currency still upserts only currency for the session user', async () => {
    queryMock.mockResolvedValueOnce(result([], 1))
    const response = await POST(
      new Request('http://localhost/api/get-user', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ currency: 'MXN' }),
      }),
    )
    expect(response.status).toBe(200)
    expect(queryMock.mock.calls[0].slice(1)).toEqual(['owner-1', 'MXN'])
    const text = queryMock.mock.calls[0][0].join('?')
    expect(text).toContain('INSERT INTO user_currency_preferences')
    expect(text).not.toContain('period_start_day')
  })

  it('POST rejects invalid period_start_day', async () => {
    const response = await POST(
      new Request('http://localhost/api/get-user', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ period_start_day: 32 }),
      }),
    )
    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: 'El día de inicio debe ser un entero entre 1 y 31',
    })
    expect(queryMock).not.toHaveBeenCalled()
  })

  it('POST rejects coerced or non-integer period_start_day values', async () => {
    for (const period_start_day of ['28', true, [28], 28.5, null]) {
      queryMock.mockReset()
      const response = await POST(
        new Request('http://localhost/api/get-user', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ period_start_day }),
        }),
      )
      expect(response.status).toBe(400)
      expect(queryMock).not.toHaveBeenCalled()
    }
  })

  it('POST returns 400 for malformed JSON or a null body', async () => {
    const malformed = await POST(
      new Request('http://localhost/api/get-user', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{',
      }),
    )
    expect(malformed.status).toBe(400)
    await expect(malformed.json()).resolves.toEqual({ error: 'Invalid request' })

    const nullBody = await POST(
      new Request('http://localhost/api/get-user', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: 'null',
      }),
    )
    expect(nullBody.status).toBe(400)
    await expect(nullBody.json()).resolves.toEqual({ error: 'Invalid request' })
    expect(queryMock).not.toHaveBeenCalled()
  })

  it('POST period_start_day updates only the session user row', async () => {
    queryMock.mockResolvedValueOnce(result([{ period_start_day: 28 }], 1))
    const response = await POST(
      new Request('http://localhost/api/get-user', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ period_start_day: 28 }),
      }),
    )
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      message: 'Inicio de mes guardado',
      result: 28,
    })
    expect(queryMock.mock.calls[0].slice(1)).toEqual([28, 'owner-1'])
  })

  it('POST period_start_day returns 400 when the user has no currency row', async () => {
    queryMock.mockResolvedValueOnce(result([], 0))
    const response = await POST(
      new Request('http://localhost/api/get-user', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ period_start_day: 15 }),
      }),
    )
    expect(response.status).toBe(400)
  })

  it('POST period_start_day returns 503 when the column is missing', async () => {
    queryMock.mockRejectedValueOnce({
      code: '42703',
      message: 'column "period_start_day" does not exist',
    })
    const response = await POST(
      new Request('http://localhost/api/get-user', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ period_start_day: 15 }),
      }),
    )
    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toEqual({
      error: 'No se pudo guardar el inicio de mes',
    })
  })
})
