import { afterEach, describe, expect, it, vi } from 'vitest'
import { getUser } from './get-user.service'

describe('getUser service', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns currency and period_start_day from the preferences payload', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ result: 'COP', period_start_day: 28 }),
      }),
    )

    const [error, prefs] = await getUser()
    expect(error).toBeUndefined()
    expect(prefs).toEqual({ currency: 'COP', periodStartDay: 28 })
  })

  it('defaults periodStartDay to 1 when the field is missing', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ result: 'USD' }),
      }),
    )

    const [error, prefs] = await getUser()
    expect(error).toBeUndefined()
    expect(prefs).toEqual({ currency: 'USD', periodStartDay: 1 })
  })

  it('returns an error on failed responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ error: 'Forbidden' }),
      }),
    )

    const [error, prefs] = await getUser()
    expect(error).toBeInstanceOf(Error)
    expect(prefs).toBeUndefined()
  })
})
