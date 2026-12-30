// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const deleteCategoryMock = vi.hoisted(() => vi.fn())

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))
vi.mock('./actions/deleteCategory', () => ({ deleteCategory: deleteCategoryMock }))
vi.mock('./actions/createCategory', () => ({ createCategory: vi.fn() }))
vi.mock('./actions/updateCategory', () => ({ updateCategory: vi.fn() }))

import Categories from './page'

let finishDelete: { resolve: (value: unknown) => void; reject: (error: Error) => void }

beforeEach(() => {
  deleteCategoryMock.mockReset()
  deleteCategoryMock.mockImplementation(
    () => new Promise((resolve, reject) => (finishDelete = { resolve, reject })),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

async function openDialog(counts: { expense_count: number; fixed_expense_count: number }) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json({
        rows: [{ id: 3, name: 'Comida', color: '#e9b868', type: 'expense', ...counts }],
      }),
    ),
  )
  const user = userEvent.setup()
  render(<Categories />)
  await user.click(await screen.findByRole('button', { name: 'Eliminar categoría Comida' }))
  return { user, dialog: screen.getByRole('dialog') }
}

async function confirmDelete() {
  const { user, dialog } = await openDialog({ expense_count: 0, fixed_expense_count: 0 })
  await user.click(within(dialog).getByRole('button', { name: 'Eliminar categoría' }))
  expect(within(dialog).getByRole('button', { name: 'Eliminando…' })).toHaveProperty('disabled', true)
  return dialog
}

describe('deleting a category', () => {
  it('shows the pending state and stays open when the delete fails', async () => {
    const dialog = await confirmDelete()
    finishDelete.reject(new Error('boom'))

    const retry = await within(dialog).findByRole('button', { name: 'Eliminar categoría' })
    expect(retry).toHaveProperty('disabled', false)
    expect(screen.getByRole('dialog')).toBe(dialog)
  })

  it('stays open with the server explanation on a 409', async () => {
    const dialog = await confirmDelete()
    finishDelete.resolve({ conflict: true, status: 409, message: 'Tiene 1 gasto asociado.' })

    await within(dialog).findByText('Tiene 1 gasto asociado.')
    expect(within(dialog).queryByRole('button', { name: 'Eliminar categoría' })).toBeNull()
  })

  it('closes and removes the category when the delete succeeds', async () => {
    await confirmDelete()
    finishDelete.resolve({ success: 'ok' })

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.queryByText('Comida')).toBeNull()
  })

  it.each([
    [{ expense_count: 2, fixed_expense_count: 0 }, /tiene 2 gastos asociados/],
    [{ expense_count: 0, fixed_expense_count: 1 }, /tiene 1 gasto fijo activo asociado/],
  ])('offers no delete button when the category is in use: %o', async (counts, message) => {
    const { dialog } = await openDialog(counts)
    within(dialog).getByText(message)
    expect(within(dialog).queryByRole('button', { name: 'Eliminar categoría' })).toBeNull()
  })
})
