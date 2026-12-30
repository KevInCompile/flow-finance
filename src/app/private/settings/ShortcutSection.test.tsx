// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

import ShortcutSection from './ShortcutSection'

const token = {
  id: 1,
  name: 'Atajo iPhone',
  tokenPrefix: 'gf_abc',
  createdAt: '2026-12-01T12:00:00Z',
  lastUsedAt: null,
  revokedAt: null,
  active: true,
}

let actionStatus: number

beforeEach(() => {
  actionStatus = 200
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method
        ? Response.json({ token: 'gf_new_token', meta: { ...token, id: 2 } }, { status: actionStatus })
        : Response.json({ tokens: [token] }),
    ),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

async function openDialog(name: string) {
  const user = userEvent.setup()
  render(<ShortcutSection />)
  const opener = await screen.findByRole('button', { name })
  await user.click(opener)
  return { user, opener, dialog: screen.getByRole('dialog') }
}

describe.each([
  ['Revocar token', 'Generar token'],
  ['Regenerar token', 'Copiar'],
])('%s', (name, nextAction) => {
  it('returns focus to the opening button on cancel', async () => {
    const { user, opener, dialog } = await openDialog(name)
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(document.activeElement).toBe(opener))
  })

  it('stays open when the request fails', async () => {
    actionStatus = 500
    const { user, dialog } = await openDialog(name)
    await user.click(within(dialog).getByRole('button', { name }))
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name })).toHaveProperty('disabled', false),
    )
    expect(screen.getByRole('dialog')).toBe(dialog)
  })

  it('moves focus to the button that replaces the opener on success', async () => {
    const { user, dialog } = await openDialog(name)
    await user.click(within(dialog).getByRole('button', { name }))
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: nextAction })),
    )
  })
})
