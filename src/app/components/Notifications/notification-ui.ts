import type { NotificationRow } from '@/lib/notifications'

export type NotificationFilter = 'all' | 'unread'

export type NotificationVisual = {
  icon: 'CalendarClock' | 'Target' | 'MailCheck' | 'MailWarning' | 'Bell' | 'Wallet'
  chipClass: string
  ctaLabel: string
}

const TYPE_VISUALS: Record<string, NotificationVisual> = {
  debt_due: {
    icon: 'CalendarClock',
    chipClass: 'bg-[#332b1c] text-[#facc15]',
    ctaLabel: 'Ver deuda',
  },
  goal_reached: {
    icon: 'Target',
    chipClass: 'bg-[#2b2037] text-[#c994ff]',
    ctaLabel: 'Ver meta',
  },
  gmail_sync: {
    icon: 'MailCheck',
    chipClass: 'bg-[#213126] text-[#4ade80]',
    ctaLabel: 'Ver movimientos',
  },
  gmail_error: {
    icon: 'MailWarning',
    chipClass: 'bg-[#2b2021] text-[#f87171]',
    ctaLabel: 'Revisar Gmail',
  },
  fixed_expense_upcoming: {
    icon: 'CalendarClock',
    chipClass: 'bg-[#1c2833] text-[#38bdf8]',
    ctaLabel: 'Ver gasto fijo',
  },
  fixed_expense_charged: {
    icon: 'Wallet',
    chipClass: 'bg-[#213126] text-[#4ade80]',
    ctaLabel: 'Ver gasto fijo',
  },
  fixed_expense_pending: {
    icon: 'Bell',
    chipClass: 'bg-[#332b1c] text-[#facc15]',
    ctaLabel: 'Confirmar cobro',
  },
  fixed_expense_failed: {
    icon: 'MailWarning',
    chipClass: 'bg-[#2b2021] text-[#f87171]',
    ctaLabel: 'Revisar gasto fijo',
  },
  shortcut_pending: {
    icon: 'Wallet',
    chipClass: 'bg-[#213126] text-[#4ade80]',
    ctaLabel: 'Revisar',
  },
}

const FALLBACK_VISUAL: NotificationVisual = {
  icon: 'Bell',
  chipClass: 'bg-[#242424] text-[#c4bec8]',
  ctaLabel: 'Ver detalle',
}

export function getNotificationVisual(
  type: string,
  href?: string | null,
): NotificationVisual {
  const base = TYPE_VISUALS[type] ?? FALLBACK_VISUAL
  if (type === 'gmail_sync' && href === '/private/review') {
    return { ...base, ctaLabel: 'Revisar' }
  }
  return base
}

export function isSafeClientHref(href: string | null | undefined): href is string {
  if (!href) return false
  if (!href.startsWith('/private/')) return false
  if (/[\u0000-\u001f\u007f]/.test(href)) return false
  if (/%2e|%2f|%5c/i.test(href)) return false
  if (href.includes('//') || href.includes('\\') || href.includes('..')) {
    return false
  }
  return true
}

export function formatNotificationDate(iso: string): string {
  const date = new Date(iso)
  const parts = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date)

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ''

  const day = get('day')
  const month = get('month').replace(/\./g, '')
  const hour = get('hour')
  const minute = get('minute')
  return `${day} ${month} · ${hour}:${minute}`
}

export function groupNotifications(
  items: NotificationRow[],
  filter: NotificationFilter,
): { recent: NotificationRow[]; earlier: NotificationRow[] } {
  const recent = items.filter((item) => item.read_at === null)
  if (filter === 'unread') {
    return { recent, earlier: [] }
  }
  return {
    recent,
    earlier: items.filter((item) => item.read_at !== null),
  }
}

export function formatUnreadBadge(count: number): string {
  if (count <= 0) return ''
  if (count > 99) return '99+'
  return String(count)
}
