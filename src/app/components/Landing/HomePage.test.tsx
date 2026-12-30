// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { APP_VERSION } from '@/lib/version'

const auth = vi.hoisted(() => ({
  signIn: vi.fn(),
  session: null as { user: { name: string } } | null,
}))

vi.mock('next-auth/react', () => ({
  signIn: auth.signIn,
  useSession: () => ({ data: auth.session }),
}))

import HomePage from './HomePage'

beforeEach(() => {
  auth.signIn.mockReset()
  auth.session = null
})

afterEach(cleanup)

describe('HomePage', () => {
  it('renders the hero and every section heading', () => {
    render(<HomePage />)

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Ghost Finance' }),
    ).toBeTruthy()
    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual([
      'Todo lo que puedes hacer',
      'Dos formas de planear tu mes',
      'Organiza tu primer mes',
    ])
    for (const name of [
      'Entiende tu dinero',
      'Avanza hacia tus metas',
      'Sigue lo importante',
      'Gastos fijos',
      'Calculadora 50-30-20',
    ]) {
      expect(screen.getByRole('heading', { level: 3, name })).toBeTruthy()
    }
  })

  it('lists the three getting started steps in order', () => {
    render(<HomePage />)

    const steps = within(
      screen.getByRole('list', { name: 'Organiza tu primer mes' }),
    ).getAllByRole('listitem')
    expect(steps.map((step) => step.textContent)).toEqual([
      expect.stringContaining('Elige tu divisa'),
      expect.stringContaining('Agrega tus cuentas'),
      expect.stringContaining('Planea lo que viene'),
    ])
  })

  it.each(['Iniciar sesión', 'Iniciar sesión con Google'])(
    'signs in with Google from "%s"',
    async (name) => {
      render(<HomePage />)

      await userEvent.click(screen.getByRole('button', { name }))

      expect(auth.signIn).toHaveBeenCalledTimes(1)
      expect(auth.signIn).toHaveBeenCalledWith('google')
    },
  )

  it('links to the panel instead of signing in when there is a session', () => {
    auth.session = { user: { name: 'Ana' } }
    render(<HomePage />)

    expect(screen.queryByRole('button', { name: /iniciar sesión/i })).toBeNull()
    for (const name of ['Ir al panel', 'Ir al panel de Ghost Finance']) {
      expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(
        '/private/profile',
      )
    }
  })

  it('shows the app version in the header and the footer', () => {
    render(<HomePage />)

    const version = `v${APP_VERSION}`
    expect(
      within(screen.getByRole('navigation')).getByText(version),
    ).toBeTruthy()
    expect(
      within(screen.getByRole('contentinfo')).getByText(version),
    ).toBeTruthy()
    expect(screen.queryByText('v1.0.3')).toBeNull()
  })
})
