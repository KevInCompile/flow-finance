import { sql } from '@/lib/db'
import { bogotaDateFromInstant } from '@/lib/gmail/parser/date'
import { isSafeInternalHref } from '@/lib/safe-href'

export { isSafeInternalHref }

export const NOTIFICATION_TYPES = [
  'debt_due',
  'gmail_sync',
  'gmail_error',
  'goal_reached',
  'fixed_expense_upcoming',
  'fixed_expense_charged',
  'fixed_expense_pending',
  'fixed_expense_failed',
  'shortcut_pending',
] as const

export type NotificationType = (typeof NOTIFICATION_TYPES)[number]

export type CreateNotificationInput = {
  userId: string
  type: NotificationType
  title: string
  body: string
  href?: string | null
  dedupeKey?: string | null
}

export type NotificationRow = {
  id: number
  user_id: string
  type: string
  title: string
  body: string
  href: string | null
  dedupe_key: string | null
  read_at: string | null
  created_at: string
}

const TITLE_MAX = 200
const BODY_MAX = 1000
const DEDUPE_MAX = 200
const TYPE_MAX = 50

const DEBT_DUE_WINDOW_DAYS = 3

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function assertPlainText(label: string, value: string, max: number): string {
  const trimmed = value.trim()
  if (!trimmed) throw new Error(`Validation failed: ${label} is required`)
  if (trimmed.length > max) throw new Error(`Validation failed: ${label} is too long`)
  if (/[<>]/.test(trimmed)) throw new Error(`Validation failed: ${label} must be plain text`)
  return trimmed
}

export function sanitizeNotificationHref(href: string | null | undefined): string | null {
  if (href == null) return null
  const trimmed = String(href).trim()
  if (!trimmed) return null
  if (!isSafeInternalHref(trimmed)) {
    throw new Error('Validation failed: href must be an internal /private/ path')
  }
  return trimmed
}

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function parseYmd(ymd: string): { year: number; month: number; day: number } {
  const [year, month, day] = ymd.split('-').map(Number)
  return { year, month, day }
}

function ymdForPayDay(year: number, month: number, payDay: number): string {
  const day = Math.min(Math.max(1, payDay), daysInMonth(year, month))
  return `${year}-${pad(month)}-${pad(day)}`
}

function diffCalendarDays(fromYmd: string, toYmd: string): number {
  const from = parseYmd(fromYmd)
  const to = parseYmd(toYmd)
  const a = Date.UTC(from.year, from.month - 1, from.day)
  const b = Date.UTC(to.year, to.month - 1, to.day)
  return Math.round((b - a) / 86_400_000)
}

/** Next monthly pay date (YYYY-MM-DD, America/Bogota) for an active debt. */
export function nextDebtPayYmd(
  debt: { pay_date: number | string | null; start_date: string | null },
  now: Date = new Date(),
): string | null {
  const todayYmd = bogotaDateFromInstant(now)
  const today = parseYmd(todayYmd)

  let payDay = Number(debt.pay_date)
  if (!Number.isFinite(payDay) || payDay < 1) {
    if (debt.start_date) {
      const startDay = Number(String(debt.start_date).slice(8, 10))
      payDay = Number.isFinite(startDay) && startDay >= 1 ? startDay : 1
    } else {
      payDay = 1
    }
  }

  let candidate = ymdForPayDay(today.year, today.month, payDay)
  if (candidate < todayYmd) {
    let year = today.year
    let month = today.month + 1
    if (month > 12) {
      month = 1
      year += 1
    }
    candidate = ymdForPayDay(year, month, payDay)
  }

  if (debt.start_date) {
    const startYmd = String(debt.start_date).slice(0, 10)
    if (candidate < startYmd) return null
  }

  return candidate
}

export function isWithinDebtDueWindow(payYmd: string, now: Date = new Date()): boolean {
  const todayYmd = bogotaDateFromInstant(now)
  const days = diffCalendarDays(todayYmd, payYmd)
  return days >= 0 && days <= DEBT_DUE_WINDOW_DAYS
}

export function debtDueDedupeKey(debtId: number | string, payYmd: string): string {
  return `debt_due:${debtId}:${payYmd.slice(0, 7)}`
}

export function gmailErrorDedupeKey(now: Date = new Date()): string {
  return `gmail_error:${bogotaDateFromInstant(now)}`
}

export function goalReachedDedupeKey(goalId: number | string): string {
  return `goal_reached:${goalId}`
}

export function shortcutPendingDedupeKey(movementId: number | string): string {
  return `shortcut_pending:${movementId}`
}

export function sanitizeNotificationText(value: string, max: number): string {
  return String(value || '')
    .replace(/[<>\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, max)
}

function formatCopAmount(amount: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(amount)
}

/** Notify owner that a shortcut-staged movement awaits review. Never throws. */
export async function notifyShortcutPendingMovement(input: {
  userId: string
  movementId: number | string
  merchant: string | null | undefined
  amount: number
}): Promise<void> {
  try {
    const merchant = sanitizeNotificationText(input.merchant || 'Comercio', 80) || 'Comercio'
    const amountLabel = formatCopAmount(Number(input.amount) || 0)
    await createNotification({
      userId: input.userId,
      type: 'shortcut_pending',
      title: 'Movimiento por revisar',
      body: `${merchant} · ${amountLabel}. Revísalo en Por revisar.`,
      href: '/private/review',
      dedupeKey: shortcutPendingDedupeKey(input.movementId),
    })
  } catch {}
}

export async function createNotification(input: CreateNotificationInput): Promise<NotificationRow | null> {
  if (!NOTIFICATION_TYPES.includes(input.type)) {
    throw new Error('Validation failed: invalid notification type')
  }

  const type = assertPlainText('type', input.type, TYPE_MAX)
  const title = assertPlainText('title', input.title, TITLE_MAX)
  const body = assertPlainText('body', input.body, BODY_MAX)
  const href = sanitizeNotificationHref(input.href)
  const dedupeKey =
    input.dedupeKey == null || String(input.dedupeKey).trim() === ''
      ? null
      : assertPlainText('dedupe_key', String(input.dedupeKey), DEDUPE_MAX)

  const result = await sql`
    INSERT INTO notifications (user_id, type, title, body, href, dedupe_key)
    VALUES (
      ${input.userId},
      ${type},
      ${title},
      ${body},
      ${href},
      ${dedupeKey}
    )
    ON CONFLICT (user_id, dedupe_key) WHERE dedupe_key IS NOT NULL
    DO NOTHING
    RETURNING *
  `

  return (result.rows[0] as NotificationRow | undefined) ?? null
}

export async function materializeUpcomingDebtNotifications(
  userId: string,
  now: Date = new Date(),
): Promise<number> {
  const debts = await sql`
    SELECT
      d.id,
      d.description,
      d.pay_date,
      d.start_date,
      d.total_amount,
      COALESCE(SUM(p.capital_paid), 0) AS capital_paid
    FROM debts d
    LEFT JOIN payments p ON p.debts_id = d.id
    WHERE d.user_id = ${userId}
    GROUP BY d.id
  `

  let created = 0

  for (const debt of debts.rows) {
    try {
      const totalAmount = Number(debt.total_amount) || 0
      const capitalPaid = Number(debt.capital_paid) || 0
      if (totalAmount <= 0 || capitalPaid >= totalAmount) continue

      const payYmd = nextDebtPayYmd(
        { pay_date: debt.pay_date as number | null, start_date: debt.start_date as string | null },
        now,
      )
      if (!payYmd || !isWithinDebtDueWindow(payYmd, now)) continue

      const description = String(debt.description || 'Deuda')
        .replace(/[<>]/g, '')
        .slice(0, 80)
      const row = await createNotification({
        userId,
        type: 'debt_due',
        title: 'Pago de deuda próximo',
        body: `Tu deuda "${description}" vence el ${payYmd}.`,
        href: '/private/debts',
        dedupeKey: debtDueDedupeKey(debt.id as number, payYmd),
      })
      if (row) created += 1
    } catch {}
  }

  return created
}

export async function listNotifications(
  userId: string,
  options: { unreadOnly?: boolean; limit?: number } = {},
): Promise<{ items: NotificationRow[]; unreadCount: number }> {
  const limit = Math.min(50, Math.max(1, options.limit ?? 20))
  const unreadOnly = Boolean(options.unreadOnly)

  const itemsResult = unreadOnly
    ? await sql`
        SELECT *
        FROM notifications
        WHERE user_id = ${userId} AND read_at IS NULL
        ORDER BY created_at DESC
        LIMIT ${limit}
      `
    : await sql`
        SELECT *
        FROM notifications
        WHERE user_id = ${userId}
        ORDER BY created_at DESC
        LIMIT ${limit}
      `

  const countResult = await sql`
    SELECT COUNT(*)::int AS count
    FROM notifications
    WHERE user_id = ${userId} AND read_at IS NULL
  `

  return {
    items: itemsResult.rows as NotificationRow[],
    unreadCount: Number(countResult.rows[0]?.count ?? 0),
  }
}

export async function setNotificationRead(
  userId: string,
  notificationId: number,
  read: boolean,
): Promise<NotificationRow | null> {
  const result = read
    ? await sql`
        UPDATE notifications
        SET read_at = COALESCE(read_at, NOW())
        WHERE id = ${notificationId} AND user_id = ${userId}
        RETURNING *
      `
    : await sql`
        UPDATE notifications
        SET read_at = NULL
        WHERE id = ${notificationId} AND user_id = ${userId}
        RETURNING *
      `

  return (result.rows[0] as NotificationRow | undefined) ?? null
}

export async function markAllNotificationsRead(userId: string): Promise<number> {
  const result = await sql`
    UPDATE notifications
    SET read_at = NOW()
    WHERE user_id = ${userId} AND read_at IS NULL
    RETURNING id
  `
  return result.rowCount ?? result.rows.length
}
