import { beforeEach, describe, expect, it, vi } from 'vitest'

const assertCronAuthMock = vi.fn()
const runPendingMigrationsMock = vi.fn()

vi.mock('@/lib/cron-auth', () => ({
  assertCronAuth: (...args: unknown[]) => assertCronAuthMock(...args),
}))

vi.mock('./run-migrations', () => ({
  runPendingMigrations: (...args: unknown[]) => runPendingMigrationsMock(...args),
}))

import { POST } from './route'
import { NextResponse } from 'next/server'

describe('migrations route hardening', () => {
  beforeEach(() => {
    assertCronAuthMock.mockReset()
    runPendingMigrationsMock.mockReset()
  })

  it('returns unauthorized when cron auth fails', async () => {
    assertCronAuthMock.mockReturnValue(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }))
    const response = await POST(new Request('http://localhost/api/migrations', { method: 'POST' }))
    expect(response.status).toBe(401)
    expect(runPendingMigrationsMock).not.toHaveBeenCalled()
  })

  it('delegates to the atomic runner and returns aggregate result', async () => {
    assertCronAuthMock.mockReturnValue(null)
    runPendingMigrationsMock.mockResolvedValue({
      applied: ['008_gmail_connections.sql'],
      skipped: ['006_user_ai_settings.sql'],
      baselined: [],
      excluded: ['run-migrations.sql'],
    })

    const response = await POST(new Request('http://localhost/api/migrations', { method: 'POST' }))
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      message: 'Migrations executed',
      applied: ['008_gmail_connections.sql'],
      skipped: ['006_user_ai_settings.sql'],
      baselined: [],
      excluded: ['run-migrations.sql'],
    })
  })

  it('returns a generic error without leaking SQL details', async () => {
    assertCronAuthMock.mockReturnValue(null)
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    runPendingMigrationsMock.mockRejectedValue(new Error('syntax error at or near "FOO"'))

    const response = await POST(new Request('http://localhost/api/migrations', { method: 'POST' }))
    expect(response.status).toBe(500)
    await expect(response.json()).resolves.toEqual({ error: 'Migration failed' })
    expect(spy).toHaveBeenCalled()
    spy.mockRestore()
  })
})
