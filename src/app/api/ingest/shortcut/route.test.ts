import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resetRateLimitStore, RATE_LIMITS } from '@/lib/rate-limit'

const authenticateMock = vi.fn()
const stagePendingMovementMock = vi.fn()
const countPendingMovementsMock = vi.fn()
const resolveShortcutAccountIdMock = vi.fn()
const notifyShortcutPendingMovementMock = vi.fn()

vi.mock('@/lib/pending-movements', async () => {
  const { parseWalletCopAmountText } = await import('@/lib/pending-movements/wallet-amount')
  return {
    authenticatePersonalApiToken: (...args: unknown[]) => authenticateMock(...args),
    stagePendingMovement: (...args: unknown[]) => stagePendingMovementMock(...args),
    countPendingMovements: (...args: unknown[]) => countPendingMovementsMock(...args),
    resolveShortcutAccountId: (...args: unknown[]) => resolveShortcutAccountIdMock(...args),
    parseWalletCopAmountText,
    MAX_PENDING_PER_USER: 200,
  }
})

vi.mock('@/lib/notifications', () => ({
  notifyShortcutPendingMovement: (...args: unknown[]) =>
    notifyShortcutPendingMovementMock(...args),
}))

describe('POST /api/ingest/shortcut', () => {
  beforeEach(() => {
    vi.resetModules()
    resetRateLimitStore()
    authenticateMock.mockReset()
    stagePendingMovementMock.mockReset()
    countPendingMovementsMock.mockReset()
    resolveShortcutAccountIdMock.mockReset()
    notifyShortcutPendingMovementMock.mockReset()
    notifyShortcutPendingMovementMock.mockResolvedValue(undefined)
    authenticateMock.mockResolvedValue({ userId: 'user-a', tokenId: 1 })
    countPendingMovementsMock.mockResolvedValue(0)
    resolveShortcutAccountIdMock.mockResolvedValue(3)
    stagePendingMovementMock.mockResolvedValue({
      kind: 'created',
      row: {
        id: 11,
        amount: 18000,
        merchant: 'Exito',
        movement_date: '2024-06-10',
        status: 'pending',
        possible_duplicate_of: null,
      },
    })
  })

  it('rate-limits by IP before authentication', async () => {
    authenticateMock.mockResolvedValue(null)
    const { POST } = await import('./route')
    for (let i = 0; i < RATE_LIMITS.shortcutIngestIp.limit; i++) {
      const response = await POST(
        new Request('http://localhost/api/ingest/shortcut', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer bad',
            'x-forwarded-for': '203.0.113.10',
          },
          body: JSON.stringify({ amount: '1000', merchant: 'Cafe' }),
        }),
      )
      expect(response.status).toBe(401)
    }
    const limited = await POST(
      new Request('http://localhost/api/ingest/shortcut', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer bad',
          'x-forwarded-for': '203.0.113.10',
        },
        body: JSON.stringify({ amount: '1000', merchant: 'Cafe' }),
      }),
    )
    expect(limited.status).toBe(429)
    expect(authenticateMock).toHaveBeenCalledTimes(RATE_LIMITS.shortcutIngestIp.limit)
  })

  it('rejects missing or invalid bearer tokens', async () => {
    authenticateMock.mockResolvedValueOnce(null)
    const { POST } = await import('./route')
    const response = await POST(
      new Request('http://localhost/api/ingest/shortcut', {
        method: 'POST',
        headers: { Authorization: 'Bearer bad' },
        body: JSON.stringify({ amount: '$18.000', merchant: 'Exito' }),
      }),
    )
    expect(response.status).toBe(401)
    expect(stagePendingMovementMock).not.toHaveBeenCalled()
  })

  it('parses Colombian amount text and stages a pending expense', async () => {
    const { POST } = await import('./route')
    const response = await POST(
      new Request('http://localhost/api/ingest/shortcut', {
        method: 'POST',
        headers: { Authorization: 'Bearer gf_token' },
        body: JSON.stringify({
          amount: '$ 18.000,00',
          merchant: 'Exito',
          card: 'Apple Pay *1234',
          date: '2024-06-10',
        }),
      }),
    )
    expect(response.status).toBe(201)
    expect(stagePendingMovementMock).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-a',
        amount: 18000,
        merchant: 'Exito',
        source: 'shortcut',
        accountId: 3,
        movementDate: '2024-06-10',
        cardHint: 'Apple Pay *1234',
      }),
    )
    expect(notifyShortcutPendingMovementMock).toHaveBeenCalledWith({
      userId: 'user-a',
      movementId: 11,
      merchant: 'Exito',
      amount: 18000,
    })
  })

  it('notifies on possible duplicates and skips notification when staging is skipped', async () => {
    stagePendingMovementMock.mockResolvedValueOnce({
      kind: 'duplicate_flagged',
      row: {
        id: 22,
        amount: 5000,
        merchant: 'Cafe',
        movement_date: '2024-06-11',
        status: 'pending',
        possible_duplicate_of: 9,
      },
    })
    const { POST } = await import('./route')
    const flagged = await POST(
      new Request('http://localhost/api/ingest/shortcut', {
        method: 'POST',
        headers: { Authorization: 'Bearer gf_token' },
        body: JSON.stringify({ amount: '5000', merchant: 'Cafe' }),
      }),
    )
    expect(flagged.status).toBe(201)
    expect(await flagged.json()).toEqual(
      expect.objectContaining({ message: 'possible_duplicate' }),
    )
    expect(notifyShortcutPendingMovementMock).toHaveBeenCalledWith({
      userId: 'user-a',
      movementId: 22,
      merchant: 'Cafe',
      amount: 5000,
    })

    notifyShortcutPendingMovementMock.mockClear()
    stagePendingMovementMock.mockResolvedValueOnce({
      kind: 'skipped',
      reason: 'external_id',
    })
    const skipped = await POST(
      new Request('http://localhost/api/ingest/shortcut', {
        method: 'POST',
        headers: { Authorization: 'Bearer gf_token' },
        body: JSON.stringify({ amount: '5000', merchant: 'Cafe' }),
      }),
    )
    expect(skipped.status).toBe(200)
    expect(notifyShortcutPendingMovementMock).not.toHaveBeenCalled()
  })

  it('rejects negative, USD, and letter-junk amount text with 400', async () => {
    const { POST } = await import('./route')
    for (const amount of ['-$18.000', '-18.000', 'abc12', 'US$12.99']) {
      const response = await POST(
        new Request('http://localhost/api/ingest/shortcut', {
          method: 'POST',
          headers: { Authorization: 'Bearer gf_token' },
          body: JSON.stringify({ amount, merchant: 'Exito' }),
        }),
      )
      expect(response.status).toBe(400)
    }
    expect(stagePendingMovementMock).not.toHaveBeenCalled()
  })

  it('leaves account empty when resolveShortcutAccountId returns null', async () => {
    resolveShortcutAccountIdMock.mockResolvedValueOnce(null)
    const { POST } = await import('./route')
    const response = await POST(
      new Request('http://localhost/api/ingest/shortcut', {
        method: 'POST',
        headers: { Authorization: 'Bearer gf_token' },
        body: JSON.stringify({ amount: '$18.000', merchant: 'Exito', card: 'Visa *11' }),
      }),
    )
    expect(response.status).toBe(201)
    expect(stagePendingMovementMock).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: null, cardHint: 'Visa *11' }),
    )
  })

  it('rejects oversized bodies before staging', async () => {
    const { POST } = await import('./route')
    const response = await POST(
      new Request('http://localhost/api/ingest/shortcut', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer gf_token',
          'content-length': '20000',
        },
        body: JSON.stringify({ amount: '1000', merchant: 'Cafe' }),
      }),
    )
    expect(response.status).toBe(400)
    expect(authenticateMock).toHaveBeenCalled()
    expect(stagePendingMovementMock).not.toHaveBeenCalled()
  })

  it('isolates per-user rate limits after auth', async () => {
    const { POST } = await import('./route')
    for (let i = 0; i < RATE_LIMITS.shortcutIngest.limit; i++) {
      const response = await POST(
        new Request('http://localhost/api/ingest/shortcut', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer gf_token',
            'x-forwarded-for': `198.51.100.${i}`,
          },
          body: JSON.stringify({ amount: '1000', merchant: 'Cafe' }),
        }),
      )
      expect(response.status).toBe(201)
    }
    const limited = await POST(
      new Request('http://localhost/api/ingest/shortcut', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer gf_token',
          'x-forwarded-for': '198.51.100.200',
        },
        body: JSON.stringify({ amount: '1000', merchant: 'Cafe' }),
      }),
    )
    expect(limited.status).toBe(429)

    authenticateMock.mockResolvedValue({ userId: 'user-b', tokenId: 2 })
    const other = await POST(
      new Request('http://localhost/api/ingest/shortcut', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer gf_other',
          'x-forwarded-for': '198.51.100.201',
        },
        body: JSON.stringify({ amount: '1000', merchant: 'Cafe' }),
      }),
    )
    expect(other.status).toBe(201)
  })

  it('rejects invalid payloads', async () => {
    const { POST } = await import('./route')
    const response = await POST(
      new Request('http://localhost/api/ingest/shortcut', {
        method: 'POST',
        headers: { Authorization: 'Bearer gf_token' },
        body: JSON.stringify({ amount: 'not-money', merchant: '' }),
      }),
    )
    expect(response.status).toBe(400)
    expect(stagePendingMovementMock).not.toHaveBeenCalled()
  })
})
