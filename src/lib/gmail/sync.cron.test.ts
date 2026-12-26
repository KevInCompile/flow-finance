import { beforeEach, describe, expect, it, vi } from 'vitest'

const listEnabledGmailConnectionsMock = vi.fn()
const getGmailConnectionMock = vi.fn()
const updateGmailSyncResultMock = vi.fn()

vi.mock('./connections', () => ({
  listEnabledGmailConnections: (...args: unknown[]) => listEnabledGmailConnectionsMock(...args),
  getGmailConnection: (...args: unknown[]) => getGmailConnectionMock(...args),
  updateGmailAccessToken: vi.fn(),
  updateGmailSyncResult: (...args: unknown[]) => updateGmailSyncResultMock(...args),
}))

vi.mock('./oauth', () => ({
  fetchGmailProfileEmail: vi.fn(async () => 'user@example.com'),
  refreshAccessToken: vi.fn(),
  tokenExpiryFromExpiresIn: vi.fn(),
}))

vi.mock('@/lib/db', () => ({
  sql: vi.fn(),
}))

describe('syncAllEnabledGmailUsers aggregate response', () => {
  beforeEach(() => {
    vi.resetModules()
    listEnabledGmailConnectionsMock.mockReset()
    getGmailConnectionMock.mockReset()
    updateGmailSyncResultMock.mockReset()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ messages: [] }),
      })),
    )
  })

  it('returns total/synced/failed without exposing userIds', async () => {
    listEnabledGmailConnectionsMock.mockResolvedValue([
      { userId: 'secret-user-1' },
      { userId: 'secret-user-2' },
    ])

    getGmailConnectionMock
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        userId: 'secret-user-2',
        gmailEmail: 'user@example.com',
        accessToken: 'access',
        refreshToken: 'refresh',
        tokenExpiry: new Date(Date.now() + 60_000 * 60),
        defaultAccountId: 1,
        defaultCategoryId: 2,
        enabled: true,
        lastSyncedAt: null,
        lastSyncStatus: null,
        lastSyncError: null,
      })

    const { syncAllEnabledGmailUsers } = await import('./sync')
    const summary = await syncAllEnabledGmailUsers()

    expect(summary).toEqual({ total: 2, synced: 1, failed: 1 })
    expect(Object.keys(summary).sort()).toEqual(['failed', 'synced', 'total'])
    expect(JSON.stringify(summary)).not.toContain('secret-user')
    expect(JSON.stringify(summary)).not.toContain('userId')
  })
})
