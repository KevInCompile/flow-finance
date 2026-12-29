import { beforeEach, describe, expect, it, vi } from 'vitest'

const { queryMock } = vi.hoisted(() => ({
  queryMock: vi.fn(),
}))

vi.mock('@/lib/db', () => ({
  sql: queryMock,
}))

import {
  createNotification,
  debtDueDedupeKey,
  gmailErrorDedupeKey,
  goalReachedDedupeKey,
  isSafeInternalHref,
  isWithinDebtDueWindow,
  materializeUpcomingDebtNotifications,
  nextDebtPayYmd,
  notifyShortcutPendingMovement,
  sanitizeNotificationHref,
  sanitizeNotificationText,
  shortcutPendingDedupeKey,
} from './notifications'

function result(rows: unknown[] = [], rowCount = rows.length) {
  return { rows, rowCount }
}

describe('notification href whitelist', () => {
  it('allows only /private/ internal paths', () => {
    expect(isSafeInternalHref('/private/debts')).toBe(true)
    expect(isSafeInternalHref('/private/settings')).toBe(true)
    expect(isSafeInternalHref('/private/profile?tab=1')).toBe(true)
  })

  it('rejects open redirects, encoded traversal, and control characters', () => {
    expect(isSafeInternalHref('https://evil.com')).toBe(false)
    expect(isSafeInternalHref('//evil.com')).toBe(false)
    expect(isSafeInternalHref('/private//evil.com')).toBe(false)
    expect(isSafeInternalHref('javascript:alert(1)')).toBe(false)
    expect(isSafeInternalHref('/public/x')).toBe(false)
    expect(isSafeInternalHref('/private/../admin')).toBe(false)
    expect(isSafeInternalHref('/private/%2e%2e/admin')).toBe(false)
    expect(isSafeInternalHref('/private/%2E%2E/admin')).toBe(false)
    expect(isSafeInternalHref('/private/%2fadmin')).toBe(false)
    expect(isSafeInternalHref('/private/%2Fadmin')).toBe(false)
    expect(isSafeInternalHref('/private/%5cadmin')).toBe(false)
    expect(isSafeInternalHref('/private/%5Cadmin')).toBe(false)
    expect(isSafeInternalHref('/private/debts?x=%2e%2e')).toBe(false)
    expect(isSafeInternalHref('/private/debts\u0000')).toBe(false)
    expect(isSafeInternalHref('/private/debts\u007f')).toBe(false)
    expect(isSafeInternalHref('/private/debts?tab=1&x=2')).toBe(true)
    expect(() => sanitizeNotificationHref('https://evil.com')).toThrow(/href/)
    expect(sanitizeNotificationHref('/private/debts')).toBe('/private/debts')
    expect(sanitizeNotificationHref(null)).toBeNull()
  })
})

describe('debt due window and dedupe', () => {
  it('computes next pay date in America/Bogota and 0..3 day window', () => {
    const now = new Date('2024-06-10T17:00:00Z') // 2024-06-10 in Bogota (UTC-5)
    expect(nextDebtPayYmd({ pay_date: 12, start_date: '2024-01-12' }, now)).toBe('2024-06-12')
    expect(isWithinDebtDueWindow('2024-06-10', now)).toBe(true)
    expect(isWithinDebtDueWindow('2024-06-13', now)).toBe(true)
    expect(isWithinDebtDueWindow('2024-06-14', now)).toBe(false)
    expect(isWithinDebtDueWindow('2024-06-09', now)).toBe(false)
  })

  it('builds monthly debt_due dedupe keys', () => {
    expect(debtDueDedupeKey(7, '2024-06-12')).toBe('debt_due:7:2024-06')
    expect(goalReachedDedupeKey(3)).toBe('goal_reached:3')
    expect(gmailErrorDedupeKey(new Date('2024-06-10T17:00:00Z'))).toBe('gmail_error:2024-06-10')
    expect(shortcutPendingDedupeKey(11)).toBe('shortcut_pending:11')
  })

  it('materializes debt_due only once per debt/month via ON CONFLICT', async () => {
    queryMock.mockReset()
    queryMock
      .mockResolvedValueOnce(
        result([
          {
            id: 7,
            description: 'Tarjeta',
            pay_date: 12,
            start_date: '2024-01-12',
            total_amount: 1000,
            capital_paid: 100,
          },
        ]),
      )
      .mockResolvedValueOnce(result([{ id: 1, type: 'debt_due' }]))

    const now = new Date('2024-06-10T17:00:00Z')
    const created = await materializeUpcomingDebtNotifications('user-1', now)
    expect(created).toBe(1)

    const insertCall = queryMock.mock.calls[1]
    const sqlText = insertCall[0].join('?')
    expect(sqlText).toContain('ON CONFLICT')
    expect(sqlText).toContain('dedupe_key')
    expect(insertCall.slice(1)).toEqual(
      expect.arrayContaining(['user-1', 'debt_due', expect.any(String), expect.any(String), '/private/debts', 'debt_due:7:2024-06']),
    )

    queryMock.mockReset()
    queryMock
      .mockResolvedValueOnce(
        result([
          {
            id: 7,
            description: 'Tarjeta',
            pay_date: 12,
            start_date: '2024-01-12',
            total_amount: 1000,
            capital_paid: 100,
          },
        ]),
      )
      .mockResolvedValueOnce(result([]))

    const createdAgain = await materializeUpcomingDebtNotifications('user-1', now)
    expect(createdAgain).toBe(0)
  })

  it('skips paid-off debts', async () => {
    queryMock.mockReset()
    queryMock.mockResolvedValueOnce(
      result([
        {
          id: 7,
          description: 'Pagada',
          pay_date: 12,
          start_date: '2024-01-12',
          total_amount: 1000,
          capital_paid: 1000,
        },
      ]),
    )

    const created = await materializeUpcomingDebtNotifications(
      'user-1',
      new Date('2024-06-10T17:00:00Z'),
    )
    expect(created).toBe(0)
    expect(queryMock).toHaveBeenCalledTimes(1)
  })

  it('sanitizes <> in description and continues after per-debt failures', async () => {
    queryMock.mockReset()
    queryMock
      .mockResolvedValueOnce(
        result([
          {
            id: 1,
            description: '<script>x</script>',
            pay_date: 12,
            start_date: '2024-01-12',
            total_amount: 1000,
            capital_paid: 0,
          },
          {
            id: 2,
            description: 'OK',
            pay_date: 11,
            start_date: '2024-01-11',
            total_amount: 500,
            capital_paid: 0,
          },
        ]),
      )
      .mockRejectedValueOnce(new Error('insert failed'))
      .mockResolvedValueOnce(result([{ id: 99, type: 'debt_due' }]))

    const created = await materializeUpcomingDebtNotifications(
      'user-1',
      new Date('2024-06-10T17:00:00Z'),
    )
    expect(created).toBe(1)

    const firstInsertBody = String(queryMock.mock.calls[1][4])
    expect(firstInsertBody).not.toContain('<')
    expect(firstInsertBody).not.toContain('>')
    expect(firstInsertBody).toContain('scriptx/script')
  })
})

describe('createNotification validation', () => {
  beforeEach(() => {
    queryMock.mockReset()
  })

  it('rejects HTML in title/body', async () => {
    await expect(
      createNotification({
        userId: 'u1',
        type: 'gmail_sync',
        title: '<b>hi</b>',
        body: 'ok',
      }),
    ).rejects.toThrow(/plain text/)
  })

  it('inserts with ON CONFLICT for dedupe_key', async () => {
    queryMock.mockResolvedValueOnce(result([]))
    const row = await createNotification({
      userId: 'u1',
      type: 'goal_reached',
      title: 'Meta alcanzada',
      body: 'Listo',
      href: '/private/saving-goals',
      dedupeKey: 'goal_reached:9',
    })
    expect(row).toBeNull()
    const text = queryMock.mock.calls[0][0].join('?')
    expect(text).toMatch(/ON CONFLICT \(user_id, dedupe_key\) WHERE dedupe_key IS NOT NULL/)
  })
})

describe('notifyShortcutPendingMovement', () => {
  beforeEach(() => {
    queryMock.mockReset()
  })

  it('creates a Spanish review notification with sanitized merchant and per-movement dedupe', async () => {
    queryMock.mockResolvedValueOnce(result([{ id: 1, type: 'shortcut_pending' }]))

    await notifyShortcutPendingMovement({
      userId: 'user-a',
      movementId: 11,
      merchant: 'Exito <script>\u0000\u0007',
      amount: 18000,
    })

    const insertCall = queryMock.mock.calls[0]
    const sqlText = insertCall[0].join('?')
    expect(sqlText).toContain('ON CONFLICT')
    expect(insertCall.slice(1)).toEqual(
      expect.arrayContaining([
        'user-a',
        'shortcut_pending',
        'Movimiento por revisar',
        expect.stringMatching(/Exito script/),
        '/private/review',
        'shortcut_pending:11',
      ]),
    )
    const body = insertCall[4] as string
    expect(body).toContain('18.000')
    expect(body).toMatch(/Por revisar/)
    expect(body).not.toContain('<')
    expect(body).not.toContain('>')
    expect(body).not.toMatch(/[\u0000-\u001f\u007f]/)
  })

  it('strips angle brackets and control characters from notification text', () => {
    expect(sanitizeNotificationText('Cafe\u0000 <X>\u007f', 80)).toBe('Cafe X')
    expect(sanitizeNotificationText('  Ok  ', 80)).toBe('Ok')
  })

  it('swallows create failures so ingestion is never blocked', async () => {
    queryMock.mockRejectedValueOnce(new Error('db down'))
    await expect(
      notifyShortcutPendingMovement({
        userId: 'user-a',
        movementId: 11,
        merchant: 'Exito',
        amount: 18000,
      }),
    ).resolves.toBeUndefined()
  })
})
