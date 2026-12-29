import { beforeEach, describe, expect, it, vi } from 'vitest'

const getGmailConnectionMock = vi.fn()
const updateGmailSyncResultMock = vi.fn()
const createNotificationMock = vi.fn()
const gmailErrorDedupeKeyMock = vi.fn(() => 'gmail_error:2024-06-10')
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
  gmailErrorDedupeKey: (...args: unknown[]) => gmailErrorDedupeKeyMock(...args),
}))

function connection() {
  return {
    userId: 'user-1',
    gmailEmail: 'user@example.com',
    accessToken: 'access',
    refreshToken: 'refresh',
    tokenExpiry: new Date(Date.now() + 3_600_000),
    defaultAccountId: 1,
    defaultCategoryId: 2,
    enabled: true,
  }
}

describe('gmail sync notification hooks', () => {
  beforeEach(() => {
    vi.resetModules()
    getGmailConnectionMock.mockReset()
    updateGmailSyncResultMock.mockReset()
    createNotificationMock.mockReset()
    gmailErrorDedupeKeyMock.mockClear()
    parseBankEmailMock.mockReset()
    stagePendingMovementMock.mockReset()
    createNotificationMock.mockResolvedValue({ id: 1 })
    stagePendingMovementMock.mockResolvedValue({
      kind: 'created',
      row: { id: 1 },
    })
  })

  it('creates gmail_sync summary pointing to pending inbox', async () => {
    getGmailConnectionMock.mockResolvedValue(connection())
    parseBankEmailMock.mockReturnValue({
      direction: 'expense',
      amount: 10000,
      description: 'Compra',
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
    expect(stagePendingMovementMock).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        source: 'gmail',
        externalId: 'm1',
      }),
    )
    expect(createNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        type: 'gmail_sync',
        title: 'Movimientos por revisar',
        href: '/private/review',
        body: 'Se detectó 1 movimiento desde Gmail. Revísalo en Por revisar.',
      }),
    )
  })

  it('creates daily-deduped gmail_error with a generic body on hard sync failure', async () => {
    getGmailConnectionMock.mockResolvedValue(connection())
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        json: async () => ({ error: { message: 'Gmail API down <secret>' } }),
      })),
    )

    const { syncGmailForUser } = await import('./sync')
    await expect(syncGmailForUser('user-1')).rejects.toThrow(/Gmail API down/)

    expect(createNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        type: 'gmail_error',
        href: '/private/settings',
        dedupeKey: 'gmail_error:2024-06-10',
        body: 'No se pudo sincronizar Gmail. Revisa la conexión en Configuración.',
      }),
    )
    const notifArg = createNotificationMock.mock.calls[0][0] as { body: string }
    expect(notifArg.body).not.toContain('secret')
    expect(notifArg.body).not.toContain('<')
    spy.mockRestore()
  })

  it('creates gmail_error when all messages fail without throwing', async () => {
    getGmailConnectionMock.mockResolvedValue(connection())
    parseBankEmailMock.mockReturnValue({
      direction: 'expense',
      amount: 10000,
      description: 'Compra',
      date: '2024-06-10',
    })
    stagePendingMovementMock.mockRejectedValue(new Error('insert boom <internal>'))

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
    expect(result.imported).toBe(0)
    expect(result.failed).toBeGreaterThanOrEqual(1)
    expect(createNotificationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'gmail_error',
        body: 'No se pudo sincronizar Gmail. Revisa la conexión en Configuración.',
        dedupeKey: 'gmail_error:2024-06-10',
      }),
    )
  })

  it('does not break sync when notification creation fails', async () => {
    getGmailConnectionMock.mockResolvedValue(connection())
    createNotificationMock.mockRejectedValue(new Error('notif down'))

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        json: async () => ({ error: { message: 'boom' } }),
      })),
    )

    const { syncGmailForUser } = await import('./sync')
    await expect(syncGmailForUser('user-1')).rejects.toThrow(/boom/)
  })

  it('does not report ok when pending_limit is hit', async () => {
    getGmailConnectionMock.mockResolvedValue(connection())
    parseBankEmailMock.mockReturnValue({
      direction: 'expense',
      amount: 10000,
      description: 'Compra',
      merchant: 'Cafe',
      date: '2024-06-10',
    })
    stagePendingMovementMock.mockResolvedValue({
      kind: 'skipped',
      reason: 'pending_limit',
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
    expect(result.imported).toBe(0)
    expect(result.failed).toBe(1)
    expect(updateGmailSyncResultMock).toHaveBeenCalledWith(
      'user-1',
      'error',
      expect.stringMatching(/pendientes/i),
    )
  })
})
