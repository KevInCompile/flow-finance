import { beforeEach, describe, expect, it, vi } from 'vitest'
import createExpense from './expense.actions'

describe('createExpense', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('returns an error tuple when the API responds with an error payload', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ error: 'Account and category are required' }),
      }),
    )

    const [error, data] = await createExpense({
      accountid: 0,
      categoryid: 0,
      value: 10,
    })

    expect(error).toBeInstanceOf(Error)
    expect(error).toMatchObject({ message: 'Account and category are required' })
    expect(data).toBeUndefined()
  })

  it('returns data when the API succeeds with a result', async () => {
    const payload = { result: { id: 1, type: 'expense' } }
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => payload,
      }),
    )

    const [error, data] = await createExpense({
      accountid: 1,
      categoryid: 2,
      value: 10,
    })

    expect(error).toBeUndefined()
    expect(data).toEqual(payload)
  })
})
