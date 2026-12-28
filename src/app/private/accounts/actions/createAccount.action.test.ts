import { beforeEach, describe, expect, it, vi } from 'vitest'
import createItem from './createAccount.action'

describe('createItem (createAccount.action)', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('returns data when the API responds OK', async () => {
    const payload = { message: 'account inserted', result: { id: 1, name: 'Caja', value: '100' } }
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => payload,
      }),
    )

    const formData = new FormData()
    formData.set('name', 'Caja')
    formData.set('value', '100')
    formData.set('type', 'main')

    const [error, data] = await createItem(formData)

    expect(error).toBeUndefined()
    expect(data).toEqual(payload)
    expect(fetch).toHaveBeenCalledWith('/api/account', {
      method: 'POST',
      body: formData,
    })
  })

  it('returns an Error when the API responds !res.ok', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ error: 'Validation failed' }),
      }),
    )

    const formData = new FormData()
    formData.set('name', '')
    formData.set('value', 'x')

    const [error, data] = await createItem(formData)

    expect(data).toBeUndefined()
    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe('Validation failed')
  })

  it('falls back to a generic message when !res.ok has no body message', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({}),
      }),
    )

    const [error] = await createItem(new FormData())
    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe('Error al crear la cuenta')
  })
})
