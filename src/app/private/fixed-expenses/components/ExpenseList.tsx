'use client'

import DeleteConfirmation from '@/app/components/DeleteConfirmation/DeleteConfirmation'
import { cn } from '@/lib/utils'
import type { FixedExpenseRow, FixedExpenseRunRow } from '@/lib/fixed-expenses/types'
import { Pause, Pencil, Play } from 'lucide-react'
import {
  formatShortDue,
  isAutomaticExpense,
  resolveUiStatus,
  runForCurrentPeriod,
  type UiStatus,
} from '../lib/status'

const iconBtn =
  'inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-[8px] bg-[#242424] text-[#f5f2f6] outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring max-lg:min-h-[44px] max-lg:min-w-[44px]'

const deleteBtn =
  'inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-[8px] bg-[#242424] px-[10px] text-[#f87171] outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring max-lg:min-h-[44px] max-lg:min-w-[44px]'

type Props = {
  expenses: FixedExpenseRow[]
  runs: FixedExpenseRunRow[]
  categoryName: (id: number | null) => string
  accountName: (id: number | null) => string
  formatAmount: (value: number) => string
  onEdit: (expense: FixedExpenseRow) => void
  onTogglePause: (expense: FixedExpenseRow) => void
  onDelete: (expense: FixedExpenseRow) => void | Promise<void | boolean>
  onConfirm: (expense: FixedExpenseRow, run: FixedExpenseRunRow | null) => void
  onRetry: (expense: FixedExpenseRow, run: FixedExpenseRunRow | null) => void
  onSkip: (run: FixedExpenseRunRow) => void
}

function StatusBlock({
  status,
  accountLabel,
}: {
  status: UiStatus
  accountLabel?: string
}) {
  const insufficientSubtext =
    status.kind === 'insufficient' && accountLabel
      ? `No se descontó: saldo insuficiente en ${accountLabel}`
      : status.subtext

  return (
    <div className="flex flex-col items-end gap-1 text-right">
      <span
        className={cn(
          'inline-flex rounded-[6px] px-2 py-1 text-[11px] font-semibold',
          status.badgeClass,
        )}
      >
        {status.label}
      </span>
      {insufficientSubtext ? (
        <p className="max-w-[190px] text-[11px] leading-snug text-[#a9a4ae]">
          {insufficientSubtext}
        </p>
      ) : null}
    </div>
  )
}

function ActionButtons({
  expense,
  run,
  status,
  onConfirm,
  onRetry,
  onSkip,
  onEdit,
  onTogglePause,
  onDelete,
}: {
  expense: FixedExpenseRow
  run: FixedExpenseRunRow | null
  status: UiStatus
  onConfirm: () => void
  onRetry: () => void
  onSkip: () => void
  onEdit: () => void
  onTogglePause: () => void
  onDelete: () => void | Promise<void | boolean>
}) {
  const automatic = isAutomaticExpense(expense)
  const hasPendingRun = run?.status === 'pending'
  const showConfirm =
    expense.status === 'active' &&
    hasPendingRun &&
    (status.kind === 'pending' ||
      status.kind === 'overdue' ||
      status.kind === 'insufficient') &&
    (!automatic || status.kind === 'insufficient' || status.kind === 'overdue')

  const showRetry =
    expense.status === 'active' &&
    hasPendingRun &&
    automatic &&
    (status.kind === 'insufficient' || status.kind === 'overdue')

  const showSkip =
    expense.status === 'active' &&
    hasPendingRun &&
    (status.kind === 'pending' || status.kind === 'overdue' || status.kind === 'insufficient')

  const primaryConfirm =
    !automatic &&
    expense.status === 'active' &&
    hasPendingRun &&
    (status.kind === 'pending' || status.kind === 'overdue')

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {showRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[38px] items-center justify-center rounded-[8px] bg-[#242424] px-3 text-[12px] font-semibold text-[#f5f2f6] outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring max-lg:min-h-[44px]"
        >
          Reintentar cobro
        </button>
      ) : null}
      {showConfirm ? (
        <button
          type="button"
          onClick={onConfirm}
          className={cn(
            'inline-flex min-h-[38px] items-center justify-center rounded-[8px] px-3 text-[12px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring max-lg:min-h-[44px]',
            primaryConfirm || status.kind === 'insufficient'
              ? 'bg-[#dcac0a] text-[#171309] hover:bg-[#e5b81a]'
              : 'bg-[#242424] text-[#f5f2f6] hover:bg-white/10',
          )}
        >
          Confirmar pago
        </button>
      ) : null}
      {showSkip ? (
        <button
          type="button"
          onClick={onSkip}
          className="inline-flex min-h-[38px] items-center justify-center rounded-[8px] bg-[#242424] px-3 text-[12px] font-semibold text-[#a9a4ae] outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring max-lg:min-h-[44px]"
        >
          Omitir
        </button>
      ) : null}
      <button type="button" aria-label={`Editar ${expense.name}`} onClick={onEdit} className={iconBtn}>
        <Pencil size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={expense.status === 'paused' ? `Reactivar ${expense.name}` : `Pausar ${expense.name}`}
        onClick={onTogglePause}
        className={iconBtn}
      >
        {expense.status === 'paused' ? (
          <Play size={16} aria-hidden="true" />
        ) : (
          <Pause size={16} aria-hidden="true" />
        )}
      </button>
      <DeleteConfirmation
        deleteItem={onDelete}
        title="¿Eliminar gasto fijo?"
        itemCategory="GASTO FIJO"
        itemName={expense.name}
        message="El gasto fijo y sus cobros pendientes se eliminarán. Esta acción no se puede deshacer."
        confirmLabel="Eliminar gasto fijo"
        label={`Eliminar ${expense.name}`}
        className={deleteBtn}
      />
    </div>
  )
}

export default function ExpenseList({
  expenses,
  runs,
  categoryName,
  accountName,
  formatAmount,
  onEdit,
  onTogglePause,
  onDelete,
  onConfirm,
  onRetry,
  onSkip,
}: Props) {
  return (
    <div className="overflow-hidden rounded-[12px] border border-[#2d2a2e] bg-[#191919]">
      <div className="hidden items-center gap-4 bg-[#242424] px-5 py-3 text-[12px] font-semibold text-[#b7b0bc] lg:flex">
        <div className="min-w-0 flex-1">Gasto</div>
        <div className="w-[158px]">Vencimiento</div>
        <div className="w-[160px] text-right">Monto mensual</div>
        <div className="w-[160px] text-right">Estado</div>
        <div className="w-[190px] text-right">Acciones</div>
      </div>

      {expenses.map((expense) => {
        const run = runForCurrentPeriod(expense, runs)
        const status = resolveUiStatus(expense, run)
        const automatic = isAutomaticExpense(expense)
        const dueLabel = formatShortDue(String(run?.due_date ?? expense.next_due_date))
        const amount = Number(run?.charged_amount ?? run?.expected_amount ?? expense.amount)

        return (
          <div key={expense.id} className="border-t border-[#2d2a2e]">
            <div className="hidden min-h-[66px] items-center gap-4 px-5 py-3 lg:flex">
              <div className="min-w-0 flex-1">
                <p className="break-words text-[15px] font-semibold text-[#f5f2f6]">
                  {expense.name}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="text-[12px] text-[#b7b0bc]">
                    {categoryName(expense.category_id)}
                  </span>
                  <span className="rounded-[6px] bg-[#242424] px-1.5 py-0.5 text-[11px] text-[#b7b0bc]">
                    {automatic ? 'Automático' : 'Manual'}
                  </span>
                </div>
              </div>
              <div className="w-[158px] text-[13px] font-medium text-[#b7b0bc]">{dueLabel}</div>
              <div className="w-[160px] text-right text-[16px] font-bold tabular-nums text-[#f5f2f6]">
                {formatAmount(amount)}
              </div>
              <div className="w-[160px]">
                <StatusBlock
                  status={status}
                  accountLabel={accountName(expense.account_id)}
                />
              </div>
              <div className="w-[190px]">
                <ActionButtons
                  expense={expense}
                  run={run}
                  status={status}
                  onConfirm={() => onConfirm(expense, run)}
                  onRetry={() => onRetry(expense, run)}
                  onSkip={() => run && onSkip(run)}
                  onEdit={() => onEdit(expense)}
                  onTogglePause={() => onTogglePause(expense)}
                  onDelete={() => onDelete(expense)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 p-[13px] lg:hidden">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words text-[15px] font-semibold text-[#f5f2f6]">
                    {expense.name}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="text-[12px] text-[#b7b0bc]">
                      {categoryName(expense.category_id)}
                    </span>
                    <span className="rounded-[6px] bg-[#242424] px-1.5 py-0.5 text-[11px] text-[#b7b0bc]">
                      {automatic ? 'Automático' : 'Manual'}
                    </span>
                  </div>
                </div>
                <p className="shrink-0 text-[16px] font-bold tabular-nums text-[#f5f2f6]">
                  {formatAmount(amount)}
                </p>
              </div>
              <div className="flex items-start justify-between gap-3">
                <p className="text-[13px] font-medium text-[#b7b0bc]">Vence: {dueLabel}</p>
                <StatusBlock
                  status={status}
                  accountLabel={accountName(expense.account_id)}
                />
              </div>
              <ActionButtons
                expense={expense}
                run={run}
                status={status}
                onConfirm={() => onConfirm(expense, run)}
                onRetry={() => onRetry(expense, run)}
                onSkip={() => run && onSkip(run)}
                onEdit={() => onEdit(expense)}
                onTogglePause={() => onTogglePause(expense)}
                onDelete={() => onDelete(expense)}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}
