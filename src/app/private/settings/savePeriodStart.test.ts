import { describe, expect, it, vi } from 'vitest'
import { savePeriodStartDay } from './savePeriodStart'

describe('savePeriodStartDay', () => {
  it('returns the error message on network failure', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(savePeriodStartDay(28, fetchImpl)).resolves.toEqual({
      ok: false,
      message: 'No se pudo guardar el inicio de mes',
    })
  })

  it('returns the error message on non-JSON error responses', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => {
        throw new SyntaxError('Unexpected token')
      },
    })
    await expect(savePeriodStartDay(15, fetchImpl)).resolves.toEqual({
      ok: false,
      message: 'No se pudo guardar el inicio de mes',
    })
  })

  it('surfaces API error messages when the body is JSON', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'El día de inicio debe ser un entero entre 1 y 31' }),
    })
    await expect(savePeriodStartDay(32, fetchImpl)).resolves.toEqual({
      ok: false,
      message: 'El día de inicio debe ser un entero entre 1 y 31',
    })
  })

  it('returns the success message when the save works', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message: 'Inicio de mes guardado', result: 28 }),
    })
    await expect(savePeriodStartDay(28, fetchImpl)).resolves.toEqual({
      ok: true,
      message: 'Inicio de mes guardado',
    })
  })
})
