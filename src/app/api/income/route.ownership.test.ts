import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextResponse } from 'next/server'

const { queryMock, withTransactionMock, getSessionMock } = vi.hoisted(() => {
  const queryMock = vi.fn()
  const withTransactionMock = vi.fn(async (run: (query: typeof queryMock) => Promise<unknown>) =>
    run(queryMock),
  )
  const getSessionMock = vi.fn()
  return { queryMock, withTransactionMock, getSessionMock }
})

vi.mock('@/lib/db', () => ({
  withTransaction: (run: (query: typeof queryMock) => Promise<unknown>) => withTransactionMock(run),
  sql: queryMock,
}))

vi.mock('../session', () => ({
  getSession: () => getSessionMock(),
}))

import { DELETE, POST } from './route'

function result(rows: unknown[] = [], rowCount = rows.length) {
  return { rows, rowCount }
}

describe('income route ownership', () => {
  beforeEach(() => {
    queryMock.mockReset()
    withTransactionMock.mockClear()
    getSessionMock.mockReset()
    getSessionMock.mockResolvedValue({ user: { id: 'owner-1' } })
  })

  it('rejects unauthenticated calls', async () => {
    getSessionMock.mockResolvedValue(null)
    const response = await POST(
      new Request('http://localhost/api/income', {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    )
    expect(response.status).toBe(401)
  })

  it('scopes POST account checks and balance updates by user_id inside withTransaction', async () => {
    queryMock
      .mockResolvedValueOnce(result([{ id: 3 }], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(
        result([{ id: 9, value: 40, type_income: 'salary', account: 'Main', account_id: 3 }], 1),
      )

    const response = await POST(
      new Request('http://localhost/api/income', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          typeIncome: 'salary',
          value: 40,
          accountId: 3,
          date: '2024-02-01',
        }),
      }),
    )

    expect(response.status).toBe(200)
    expect(withTransactionMock).toHaveBeenCalledTimes(1)
    expect(queryMock.mock.calls[0].slice(1)).toEqual(['3', 'owner-1'])
    const texts = queryMock.mock.calls.map((call) => call[0].join('?'))
    expect(texts[0]).toContain('FROM accounts')
    expect(texts[2]).toContain('UPDATE accounts')
    expect(queryMock.mock.calls[2].slice(1)).toEqual([40, '3', 'owner-1'])
  })

  it('scopes DELETE income lookup and delete by user_id', async () => {
    queryMock
      .mockResolvedValueOnce(result([{ value: '12', account_id: 3 }], 1))
      .mockResolvedValueOnce(result([], 1))
      .mockResolvedValueOnce(result([], 1))

    const response = await DELETE(new Request('http://localhost/api/income?id=5'))
    expect(response.status).toBe(200)
    expect(queryMock.mock.calls[0].slice(1)).toEqual(['5', 'owner-1'])
    expect(queryMock.mock.calls[2].slice(1)).toEqual(['5', 'owner-1'])
  })

  it('returns validation errors through handleError', async () => {
    const response = await POST(
      new Request('http://localhost/api/income', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ typeIncome: '', value: -1, accountId: 'x' }),
      }),
    )
    expect(response.status).toBe(400)
    expect(withTransactionMock).not.toHaveBeenCalled()
  })
})
