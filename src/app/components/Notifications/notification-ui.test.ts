import { describe, expect, it } from 'vitest'
import type { NotificationRow } from '@/lib/notifications'
import {
  formatNotificationDate,
  formatUnreadBadge,
  getNotificationVisual,
  groupNotifications,
  isSafeClientHref,
} from './notification-ui'

function row(
  overrides: Partial<NotificationRow> & Pick<NotificationRow, 'id' | 'read_at'>,
): NotificationRow {
  return {
    user_id: 'user-1',
    type: 'debt_due',
    title: 'Aviso',
    body: 'Detalle',
    href: '/private/debts',
    dedupe_key: null,
    created_at: '2024-12-28T15:20:00.000Z',
    ...overrides,
  }
}

describe('notification visual mapping', () => {
  it('maps MVP and fixed-expense types plus a fallback', () => {
    expect(getNotificationVisual('debt_due')).toEqual({
      icon: 'CalendarClock',
      chipClass: 'bg-[#332b1c] text-[#facc15]',
      ctaLabel: 'Ver deuda',
    })
    expect(getNotificationVisual('goal_reached')).toEqual({
      icon: 'Target',
      chipClass: 'bg-[#2b2037] text-[#c994ff]',
      ctaLabel: 'Ver meta',
    })
    expect(getNotificationVisual('gmail_sync')).toEqual({
      icon: 'MailCheck',
      chipClass: 'bg-[#213126] text-[#4ade80]',
      ctaLabel: 'Ver movimientos',
    })
    expect(getNotificationVisual('gmail_sync', '/private/review').ctaLabel).toBe('Revisar')
    expect(getNotificationVisual('gmail_error')).toEqual({
      icon: 'MailWarning',
      chipClass: 'bg-[#2b2021] text-[#f87171]',
      ctaLabel: 'Revisar Gmail',
    })
    expect(getNotificationVisual('fixed_expense_upcoming').ctaLabel).toBe('Ver gasto fijo')
    expect(getNotificationVisual('fixed_expense_charged').icon).toBe('Wallet')
    expect(getNotificationVisual('fixed_expense_pending').ctaLabel).toBe('Confirmar cobro')
    expect(getNotificationVisual('fixed_expense_failed').icon).toBe('MailWarning')
    expect(getNotificationVisual('shortcut_pending')).toEqual({
      icon: 'Wallet',
      chipClass: 'bg-[#213126] text-[#4ade80]',
      ctaLabel: 'Revisar',
    })
    expect(getNotificationVisual('unknown_type')).toEqual({
      icon: 'Bell',
      chipClass: 'bg-[#242424] text-[#c4bec8]',
      ctaLabel: 'Ver detalle',
    })
  })
})

describe('safe client href', () => {
  it('allows only /private/ paths without protocol-relative doubles', () => {
    expect(isSafeClientHref('/private/debts')).toBe(true)
    expect(isSafeClientHref('/private/saving-goals')).toBe(true)
    expect(isSafeClientHref('/private/profile?tab=1')).toBe(true)
    expect(isSafeClientHref(null)).toBe(false)
    expect(isSafeClientHref(undefined)).toBe(false)
    expect(isSafeClientHref('https://evil.com')).toBe(false)
    expect(isSafeClientHref('//evil.com')).toBe(false)
    expect(isSafeClientHref('/private//evil.com')).toBe(false)
    expect(isSafeClientHref('/public/x')).toBe(false)
    expect(isSafeClientHref('javascript:alert(1)')).toBe(false)
  })

  it('rejects traversal, backslashes, encoded separators, and control chars', () => {
    expect(isSafeClientHref('/private/../admin')).toBe(false)
    expect(isSafeClientHref('/private/foo\\bar')).toBe(false)
    expect(isSafeClientHref('/private/%2e%2e/admin')).toBe(false)
    expect(isSafeClientHref('/private/%2E%2E/admin')).toBe(false)
    expect(isSafeClientHref('/private/%2fadmin')).toBe(false)
    expect(isSafeClientHref('/private/%2Fadmin')).toBe(false)
    expect(isSafeClientHref('/private/%5cadmin')).toBe(false)
    expect(isSafeClientHref('/private/%5Cadmin')).toBe(false)
    expect(isSafeClientHref('/private/debts\u0000')).toBe(false)
    expect(isSafeClientHref('/private/debts\u007f')).toBe(false)
  })
})

describe('notification date formatting', () => {
  it('formats created_at in es-CO America/Bogota', () => {
    expect(formatNotificationDate('2024-12-28T15:20:00.000Z')).toBe(
      '28 dic · 10:20',
    )
  })
})

describe('notification grouping', () => {
  const items = [
    row({ id: 1, read_at: null, title: 'Nueva' }),
    row({ id: 2, read_at: '2024-12-27T12:00:00.000Z', title: 'Vieja' }),
    row({ id: 3, read_at: null, title: 'Otra' }),
  ]

  it('groups Recientes and Anteriores for Todas', () => {
    expect(groupNotifications(items, 'all')).toEqual({
      recent: [items[0], items[2]],
      earlier: [items[1]],
    })
  })

  it('keeps only Recientes for No leídas', () => {
    expect(groupNotifications(items, 'unread')).toEqual({
      recent: [items[0], items[2]],
      earlier: [],
    })
  })
})

describe('unread badge', () => {
  it('caps counts above 99', () => {
    expect(formatUnreadBadge(0)).toBe('')
    expect(formatUnreadBadge(3)).toBe('3')
    expect(formatUnreadBadge(99)).toBe('99')
    expect(formatUnreadBadge(100)).toBe('99+')
  })
})
