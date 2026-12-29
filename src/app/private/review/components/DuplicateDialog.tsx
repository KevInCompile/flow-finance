'use client'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatMovementDate } from '../formatMovementDate'
import type { PendingItem } from '../types'

type Props = {
  item: PendingItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  formatAmount: (value: number, direction: 'expense' | 'income') => string
  onDiscard: () => void
  onRegisterAnyway: () => void
  busy?: boolean
}

export default function DuplicateDialog({
  item,
  open,
  onOpenChange,
  formatAmount,
  onDiscard,
  onRegisterAnyway,
  busy = false,
}: Props) {
  if (!item) return null
  const dup = item.possibleDuplicate

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="grid-cols-[minmax(0,1fr)] gap-4 rounded-[12px] border border-[#39343b] bg-[#191919] p-[22px] [&>button:last-child]:right-2 [&>button:last-child]:top-2 [&>button:last-child]:flex [&>button:last-child]:h-11 [&>button:last-child]:w-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:rounded-md [&>button:last-child]:text-[#f5f2f6] [&>button:last-child]:opacity-100"
      >
        <DialogHeader className="space-y-0 text-left">
          <DialogTitle className="pr-10 text-left text-xl font-semibold text-[#f5f2f6]">
            ¿Es un duplicado?
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-3 text-sm text-[#b7b0bc]">
          <div className="rounded-[8px] border border-[#392f3b] bg-[#242124] px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#f1cb55]">
              Este movimiento
            </p>
            <p className="break-words font-medium text-[#f5f2f6] [overflow-wrap:anywhere]">
              {item.merchant || item.description}
            </p>
            <p className="mt-1 tabular-nums">
              {formatAmount(item.amount, item.direction)} · {formatMovementDate(item.movementDate)}
            </p>
          </div>

          <div className="rounded-[8px] border border-[#392f3b] bg-[#242124] px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#f1cb55]">
              Posible coincidencia
            </p>
            {dup && dup.description ? (
              <>
                <p className="break-words font-medium text-[#f5f2f6] [overflow-wrap:anywhere]">
                  {dup.description}
                </p>
                <p className="mt-1 tabular-nums">
                  {formatAmount(dup.amount, item.direction)} ·{' '}
                  {formatMovementDate(dup.movementDate)}
                </p>
              </>
            ) : (
              <p>Posible duplicado de un movimiento ya registrado.</p>
            )}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={busy}
            onClick={() => onOpenChange(false)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-4 text-[13px] font-semibold text-[#f5f2f6] outline-none hover:bg-[#2e2e2e] focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onRegisterAnyway}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-4 text-[13px] font-semibold text-[#f5f2f6] outline-none hover:bg-[#2e2e2e] focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            Registrar de todos modos
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onDiscard}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-[13px] font-semibold text-[#171309] outline-none hover:bg-[#e5b820] focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            Descartar este
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
