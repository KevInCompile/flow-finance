import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resetRateLimitStore, RATE_LIMITS } from '@/lib/rate-limit'

const authenticateMock = vi.fn()
const stagePendingMovementMock = vi.fn()
const sqlMock = vi.fn()

vi.mock('@/lib/pending-movements', () => ({
  authenticatePersonalApiToken: (...args: unknown[]) => authenticateMock(...args),
  stagePendingMovement: (...args: unknown[]) => stagePendingMovementMock(...args),
}))

vi.mock('@/lib/db', () => ({
  sql: (...args: unknown[]) => sqlMock(...args),
}))

describe('POST /api/ingest/shortcut', () => {
  beforeEach(() => {
    vi.resetModules()
    resetRateLimitStore()
    authenticateMock.mockReset()
    stagePendingMovementMock.mockReset()
    sqlMock.mockReset()
    authenticateMock.mockResolvedValue({ userId: 'user-a', tokenId: 1 })
    sqlMock.mockResolvedValue({ rows: [{ id: 3 }], rowCount: 1 })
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
  })

  it('isolates rate limits per authenticated user', async () => {
    const { POST } = await import('./route')
    for (let i = 0; i < RATE_LIMITS.shortcutIngest.limit; i++) {
      const response = await POST(
        new Request('http://localhost/api/ingest/shortcut', {
          method: 'POST',
          headers: { Authorization: 'Bearer gf_token' },
          body: JSON.stringify({ amount: '1000', merchant: 'Cafe' }),
        }),
      )
      expect(response.status).toBe(201)
    }
    const limited = await POST(
      new Request('http://localhost/api/ingest/shortcut', {
        method: 'POST',
        headers: { Authorization: 'Bearer gf_token' },
        body: JSON.stringify({ amount: '1000', merchant: 'Cafe' }),
      }),
    )
    expect(limited.status).toBe(429)

    authenticateMock.mockResolvedValue({ userId: 'user-b', tokenId: 2 })
    const other = await POST(
      new Request('http://localhost/api/ingest/shortcut', {
        method: 'POST',
        headers: { Authorization: 'Bearer gf_other' },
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
