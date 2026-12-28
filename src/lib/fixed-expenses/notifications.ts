import { createNotification } from '@/lib/notifications'
import type { FixedExpenseRow, FixedExpenseRunRow } from './types'
import { FIXED_EXPENSE_HREF } from './types'

function safeName(name: string) {
  return String(name || 'Gasto fijo')
    .replace(/[<>]/g, '')
    .slice(0, 80)
}

export function upcomingDedupeKey(expenseId: number, dueYmd: string): string {
  return `fixed_expense_upcoming:${expenseId}:${dueYmd}`
}

export function chargedDedupeKey(expenseId: number, periodKey: string): string {
  return `fixed_expense_charged:${expenseId}:${periodKey}`
}

export function pendingDedupeKey(expenseId: number, periodKey: string): string {
  return `fixed_expense_pending:${expenseId}:${periodKey}`
}

export function failedDedupeKey(expenseId: number, periodKey: string): string {
  return `fixed_expense_failed:${expenseId}:${periodKey}`
}

export async function notifyFixedExpenseUpcoming(expense: FixedExpenseRow, dueYmd: string) {
  const name = safeName(expense.name)
  try {
    await createNotification({
      userId: expense.user_id,
      type: 'fixed_expense_upcoming',
      title: 'Gasto fijo próximo',
      body: `"${name}" vence el ${dueYmd}.`,
      href: FIXED_EXPENSE_HREF,
      dedupeKey: upcomingDedupeKey(expense.id, dueYmd),
    })
  } catch {}
}

export async function notifyFixedExpenseCharged(expense: FixedExpenseRow, run: FixedExpenseRunRow) {
  const name = safeName(expense.name)
  const amount = Number(run.charged_amount ?? run.expected_amount)
  try {
    await createNotification({
      userId: expense.user_id,
      type: 'fixed_expense_charged',
      title: 'Gasto fijo cobrado',
      body: `Se descontó ${amount} de "${name}" (${run.due_date}).`,
      href: FIXED_EXPENSE_HREF,
      dedupeKey: chargedDedupeKey(expense.id, run.period_key),
    })
  } catch {}
}

export async function notifyFixedExpensePending(
  expense: FixedExpenseRow,
  run: FixedExpenseRunRow,
) {
  const name = safeName(expense.name)
  const reason = run.reason || 'pending'
  let body = `"${name}" quedó pendiente (${run.due_date}).`
  if (reason === 'insufficient_balance') {
    body = `Saldo insuficiente para "${name}" (${run.due_date}). Confirma el cobro cuando puedas.`
  } else if (reason === 'variable_amount' || reason === 'manual_confirmation') {
    body = `"${name}" requiere confirmación del monto (${run.due_date}).`
  }

  try {
    await createNotification({
      userId: expense.user_id,
      type: 'fixed_expense_pending',
      title: 'Gasto fijo pendiente',
      body,
      href: FIXED_EXPENSE_HREF,
      dedupeKey: pendingDedupeKey(expense.id, run.period_key),
    })
  } catch {}
}

export async function notifyFixedExpenseFailed(expense: FixedExpenseRow, run: FixedExpenseRunRow) {
  const name = safeName(expense.name)
  const reason = run.reason || 'failed'
  let body = `No se pudo procesar "${name}" (${run.due_date}).`
  if (reason === 'account_deleted') {
    body = `"${name}" falló: la cuenta asociada ya no existe.`
  } else if (reason === 'category_deleted') {
    body = `"${name}" falló: la categoría asociada ya no existe.`
  } else if (reason === 'grace_window_expired') {
    body = `"${name}" se marcó como perdido: venció hace más de 7 días.`
  }

  try {
    await createNotification({
      userId: expense.user_id,
      type: 'fixed_expense_failed',
      title: 'Gasto fijo no procesado',
      body,
      href: FIXED_EXPENSE_HREF,
      dedupeKey: failedDedupeKey(expense.id, run.period_key),
    })
  } catch {}
}
