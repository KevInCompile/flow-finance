import { describe, expect, it, vi } from 'vitest'

const withAuthMock = vi.fn((config: unknown) => config)

vi.mock('next-auth/middleware', () => ({
  withAuth: (config: unknown) => withAuthMock(config),
}))

describe('middleware auth gate', () => {
  it('protects /private with next-auth withAuth', async () => {
    vi.resetModules()
    withAuthMock.mockClear()
    const middleware = await import('./middleware')

    expect(withAuthMock).toHaveBeenCalledWith({
      pages: { signIn: '/forbbiden' },
    })
    expect(middleware.config.matcher).toEqual(['/private/:path*'])
    expect(middleware.config.matcher.join(',')).not.toContain('/app/')
  })
})
