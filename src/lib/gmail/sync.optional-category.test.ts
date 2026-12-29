import { beforeEach, describe, expect, it, vi } from 'vitest'

const getGmailConnectionMock = vi.fn()
const updateGmailSyncResultMock = vi.fn()
const createNotificationMock = vi.fn()
const parseBankEmailMock = vi.fn()
const stagePendingMovementMock = vi.fn()

vi.mock('./connections', () => ({
  listEnabledGmailConnections: vi.fn(),
  getGmailConnection: (...args: unknown[]) => getGmailConnectionMock(...args),
  updateGmailAccessToken: vi.fn(),
  updateGmailSyncResult: (...args: unknown[]) => updateGmailSyncResultMock(...args),
}))

vi.mock('./oauth', () => ({
  fetchGmailProfileEmail: vi.fn(async () => 'user@example.com'),
  refreshAccessToken: vi.fn(),
  tokenExpiryFromExpiresIn: vi.fn(),
}))

vi.mock('./parser', () => ({
  parseBankEmail: (...args: unknown[]) => parseBankEmailMock(...args),
}))

vi.mock('@/lib/pending-movements', () => ({
  stagePendingMovement: (...args: unknown[]) => stagePendingMovementMock(...args),
  AI_CATEGORY_CALLS_PER_SYNC: 8,
}))

vi.mock('@/lib/notifications', () => ({
  createNotification: (...args: unknown[]) => createNotificationMock(...args),
  gmailErrorDedupeKey: vi.fn(() => 'gmail_error:2024-06-10'),
}))

describe('gmail sync without default category', () => {
  beforeEach(() => {
    vi.resetModules()
    getGmailConnectionMock.mockReset()
    updateGmailSyncResultMock.mockReset()
    createNotificationMock.mockReset()
    parseBankEmailMock.mockReset()
    stagePendingMovementMock.mockReset()
    createNotificationMock.mockResolvedValue({ id: 1 })
    stagePendingMovementMock.mockResolvedValue({ kind: 'created', row: { id: 1, category_id: null } })
  })

  it('stages expenses when defaultCategoryId is null (manual sync and cron share this path)', async () => {
    getGmailConnectionMock.mockResolvedValue({
      userId: 'user-1',
      gmailEmail: 'user@example.com',
      accessToken: 'access',
      refreshToken: 'refresh',
      tokenExpiry: new Date(Date.now() + 3_600_000),
      defaultAccountId: 1,
      defaultCategoryId: null,
      enabled: true,
    })
    parseBankEmailMock.mockReturnValue({
      direction: 'expense',
      amount: 18000,
      description: 'Compra Exito',
      merchant: 'Exito',
      date: '2024-06-10',
    })

    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ messages: [{ id: 'm1' }] }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            id: 'm1',
            payload: {
              headers: [
                { name: 'From', value: 'davivienda@example.com' },
                { name: 'Subject', value: 'Compra' },
              ],
              mimeType: 'text/plain',
              body: { data: Buffer.from('body').toString('base64url') },
            },
          }),
        }),
    )

    const { syncGmailForUser } = await import('./sync')
    const result = await syncGmailForUser('user-1')

    expect(result.imported).toBe(1)
    expect(result.failed).toBe(0)
    expect(stagePendingMovementMock).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        defaultCategoryId: null,
        source: 'gmail',
        externalId: 'm1',
        merchant: 'Exito',
        description: 'Compra Exito',
      }),
    )
  })
})
