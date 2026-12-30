// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

import ReviewPage from './page'

const item = {
  id: 7,
  direction: 'expense',
  amount: 18000,
  description: 'Compra',
  merchant: 'Tostao',
  movementDate: '2026-12-01',
  accountId: 1,
  accountName: 'Main',
  categoryId: 1,
  categoryName: 'Comida',
  source: 'gmail',
  status: 'pending',
  possibleDuplicateOf: null,
  possibleDuplicate: null,
}

let answerDiscard: (response: Response) => void

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      if (url.endsWith('/discard')) {
        return new Promise<Response>((resolve) => (answerDiscard = resolve))
      }
      return Promise.resolve(Response.json({ items: [item], rows: [] }))
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

async function confirmDiscard() {
  const user = userEvent.setup()
  render(<ReviewPage />)
  await user.click((await screen.findAllByRole('button', { name: 'Descartar' }))[0])
  const dialog = screen.getByRole('dialog')
  await user.click(within(dialog).getByRole('button', { name: 'Descartar movimiento' }))
  return dialog
}

describe('discarding a movement', () => {
  it('shows the pending state and stays open when the request fails', async () => {
    const dialog = await confirmDiscard()
    expect(within(dialog).getByRole('button', { name: 'Eliminando…' })).toHaveProperty('disabled', true)

    answerDiscard(Response.json({ error: 'boom' }, { status: 500 }))

    const retry = await within(dialog).findByRole('button', { name: 'Descartar movimiento' })
    expect(retry).toHaveProperty('disabled', false)
    expect(screen.getByRole('dialog')).toBe(dialog)
  })

  it('closes and removes the movement when the request succeeds', async () => {
    await confirmDiscard()
    answerDiscard(Response.json({}))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.queryByText('Tostao')).toBeNull()
  })
})
