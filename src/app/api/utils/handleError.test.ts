import { describe, expect, it, vi } from 'vitest'
import { handleError } from './handleError'

describe('handleError', () => {
  it('returns safe validation strings to clients', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const response = handleError('Account not found')
    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({ error: 'Account not found' })

    const required = handleError(new Error('Account and category are required'))
    expect(required.status).toBe(400)
    await expect(required.json()).resolves.toEqual({
      error: 'Account and category are required',
    })
    spy.mockRestore()
  })

  it('hides raw SQL / stack details from clients', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const response = handleError(new Error('relation "expenses" does not exist'))
    expect(response.status).toBe(500)
    await expect(response.json()).resolves.toEqual({ error: 'Something went wrong' })
    expect(spy).toHaveBeenCalled()
    spy.mockRestore()
  })
})
