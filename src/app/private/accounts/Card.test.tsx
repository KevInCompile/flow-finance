// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() } }))

import Card from './Card'

function Accounts() {
  const [data, setData] = useState([{ id: 1, name: 'Bancolombia', value: '100', type: 'main' }])
  return <Card data={data} setData={setData} />
}

let answerDelete: (response: Response) => void

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise<Response>((resolve) => (answerDelete = resolve))),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

async function confirmDelete() {
  const user = userEvent.setup()
  render(<Accounts />)
  await user.click(screen.getByRole('button', { name: 'Eliminar Bancolombia' }))
  const dialog = screen.getByRole('dialog')
  await user.click(within(dialog).getByRole('button', { name: 'Eliminar cuenta' }))
  return dialog
}

describe('deleting an account', () => {
  it('shows the pending state and stays open when the request fails', async () => {
    const dialog = await confirmDelete()
    expect(within(dialog).getByRole('button', { name: 'Eliminando…' })).toHaveProperty('disabled', true)

    answerDelete(Response.json({ error: 'boom' }, { status: 500 }))

    const retry = await within(dialog).findByRole('button', { name: 'Eliminar cuenta' })
    expect(retry).toHaveProperty('disabled', false)
    expect(screen.getByRole('dialog')).toBe(dialog)
  })

  it('closes and removes the account when the request succeeds', async () => {
    await confirmDelete()
    answerDelete(Response.json({ message: 'ok' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.queryByText('Bancolombia')).toBeNull()
  })
})
