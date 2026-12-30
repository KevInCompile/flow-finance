'use client'

import DeleteConfirmation from '@/app/components/DeleteConfirmation/DeleteConfirmation'
import { formatMovementDate } from '../formatMovementDate'
import type { PendingItem } from '../types'

const deleteBtn =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-[10px] text-[#f87171] outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring xl:min-h-[38px] xl:min-w-[38px]'

type Props = {
  items: PendingItem[]
  formatAmount: (value: number, direction: 'expense' | 'income') => string
  busyId: number | null
  onConfirm: (item: PendingItem) => void
  onCorrect: (item: PendingItem) => void
  onDiscard: (item: PendingItem) => void | Promise<void | boolean>
  onReviewDuplicate: (item: PendingItem) => void
}

function sourceLabel(source: PendingItem['source']) {
  return source === 'shortcut' ? 'Atajo de iPhone' : 'Gmail'
}

function DuplicateNotice({ item, formatAmount }: { item: PendingItem; formatAmount: Props['formatAmount'] }) {
  if (item.possibleDuplicateOf == null) return null
  const dup = item.possibleDuplicate
  const text =
    dup && dup.description
      ? `Posible duplicado de: ${dup.description} · ${formatAmount(dup.amount, item.direction)} · ${formatMovementDate(dup.movementDate)}`
      : 'Posible duplicado de un movimiento ya registrado.'
  return (
    <div className="rounded-[8px] bg-[#342b18] px-3 py-2 text-[12px] text-[#f1cb55]">{text}</div>
  )
}

function Chips({ item }: { item: PendingItem }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <span className="rounded-[6px] bg-[#242424] px-1.5 py-0.5 text-[11px] text-[#b7b0bc]">
        {sourceLabel(item.source)}
      </span>
      <span className="rounded-[6px] bg-[#242424] px-1.5 py-0.5 text-[11px] text-[#b7b0bc]">
        {item.direction === 'expense' ? 'Gasto' : 'Ingreso'}
      </span>
    </div>
  )
}

function AccountCategory({ item }: { item: PendingItem }) {
  const showCategory = item.direction === 'expense'
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[12px]">
      <span className={item.accountName ? 'text-[#a9a4ae]' : 'text-[#f1cb55]'}>
        {item.accountName ? `Cuenta: ${item.accountName}` : 'Sin cuenta'}
      </span>
      {showCategory ? (
        <span className={item.categoryName ? 'text-[#a9a4ae]' : 'text-[#f1cb55]'}>
          {item.categoryName ? `Categoría: ${item.categoryName}` : 'Sin categoría'}
        </span>
      ) : null}
    </div>
  )
}

function Actions({
  item,
  busy,
  onConfirm,
  onCorrect,
  onDiscard,
  onReviewDuplicate,
}: {
  item: PendingItem
  busy: boolean
  onConfirm: () => void
  onCorrect: () => void
  onDiscard: () => void | Promise<void | boolean>
  onReviewDuplicate: () => void
}) {
  const primaryLabel = item.possibleDuplicateOf != null ? 'Revisar' : busy ? 'Confirmando…' : 'Confirmar'
  return (
    <div className="flex gap-2 xl:justify-end">
      <button
        type="button"
        disabled={busy}
        onClick={item.possibleDuplicateOf != null ? onReviewDuplicate : onConfirm}
        className="min-h-[44px] flex-1 rounded-[8px] bg-[#dcac0a] px-3 text-[13px] font-semibold text-[#171309] outline-none transition-colors hover:bg-[#e5b820] focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 xl:min-h-[38px] xl:flex-none"
      >
        {primaryLabel}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={onCorrect}
        className="min-h-[44px] rounded-[8px] bg-[#242424] px-3 text-[13px] font-semibold text-[#f5f2f6] outline-none transition-colors hover:bg-[#2e2e2e] focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 xl:min-h-[38px]"
      >
        Corregir
      </button>
      <DeleteConfirmation
        label="Descartar"
        title="¿Descartar este movimiento?"
        itemCategory="MOVIMIENTO"
        itemName={item.merchant || item.description}
        message="No se registrará en tus movimientos."
        confirmLabel="Descartar movimiento"
        deleteItem={onDiscard}
        className={deleteBtn}
      />
    </div>
  )
}

export default function ReviewList({
  items,
  formatAmount,
  busyId,
  onConfirm,
  onCorrect,
  onDiscard,
  onReviewDuplicate,
}: Props) {
  return (
    <>
      <div className="rounded-[12px] border border-[#2d2a2e] bg-[#191919] xl:hidden">
        {items.map((item, index) => {
          const busy = busyId === item.id
          return (
            <article
              key={item.id}
              className={`flex flex-col gap-2 p-[13px] ${index > 0 ? 'border-t border-[#2d2a2e]' : ''}`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 text-[15px] font-semibold text-[#f5f2f6] [overflow-wrap:anywhere]">
                  {item.merchant || item.description}
                </p>
                <p
                  className={`shrink-0 whitespace-nowrap text-[16px] font-bold tabular-nums ${
                    item.direction === 'expense' ? 'text-[#f87171]' : 'text-[#4ade80]'
                  }`}
                >
                  {formatAmount(item.amount, item.direction)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#a9a4ae]">
                <span>{formatMovementDate(item.movementDate)}</span>
                <Chips item={item} />
              </div>
              <AccountCategory item={item} />
              <DuplicateNotice item={item} formatAmount={formatAmount} />
              <Actions
                item={item}
                busy={busy}
                onConfirm={() => onConfirm(item)}
                onCorrect={() => onCorrect(item)}
                onDiscard={() => onDiscard(item)}
                onReviewDuplicate={() => onReviewDuplicate(item)}
              />
            </article>
          )
        })}
      </div>

      <div className="hidden overflow-hidden rounded-[12px] border border-[#2d2a2e] bg-[#191919] xl:block">
        <div className="flex items-center gap-4 bg-[#242424] px-5 py-3 text-[12px] font-semibold text-[#b7b0bc]">
          <span className="min-w-0 flex-1">Movimiento</span>
          <span className="w-[120px]">Fecha</span>
          <span className="w-[120px]">Cuenta</span>
          <span className="w-[120px]">Categoría</span>
          <span className="w-[130px] text-right">Monto</span>
          <span className="w-[240px] text-right">Acciones</span>
        </div>
        {items.map((item) => {
          const busy = busyId === item.id
          const showCategory = item.direction === 'expense'
          return (
            <div key={item.id} className="border-t border-[#2d2a2e]">
              <div className="flex min-h-[66px] items-center gap-4 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-[#f5f2f6]">
                    {item.merchant || item.description}
                  </p>
                  <div className="mt-1">
                    <Chips item={item} />
                  </div>
                </div>
                <span className="w-[120px] text-[13px] text-[#a9a4ae]">
                  {formatMovementDate(item.movementDate)}
                </span>
                <span
                  className={`w-[120px] truncate text-[13px] ${
                    item.accountName ? 'text-[#a9a4ae]' : 'text-[#f1cb55]'
                  }`}
                >
                  {item.accountName || 'Sin cuenta'}
                </span>
                <span
                  className={`w-[120px] truncate text-[13px] ${
                    !showCategory
                      ? 'text-[#a9a4ae]'
                      : item.categoryName
                        ? 'text-[#a9a4ae]'
                        : 'text-[#f1cb55]'
                  }`}
                >
                  {showCategory
                    ? item.categoryName || 'Sin categoría'
                    : '—'}
                </span>
                <span
                  className={`w-[130px] text-right text-[14px] font-bold tabular-nums ${
                    item.direction === 'expense' ? 'text-[#f87171]' : 'text-[#4ade80]'
                  }`}
                >
                  {formatAmount(item.amount, item.direction)}
                </span>
                <div className="w-[240px]">
                  <Actions
                    item={item}
                    busy={busy}
                    onConfirm={() => onConfirm(item)}
                    onCorrect={() => onCorrect(item)}
                    onDiscard={() => onDiscard(item)}
                    onReviewDuplicate={() => onReviewDuplicate(item)}
                  />
                </div>
              </div>
              {item.possibleDuplicateOf != null ? (
                <div className="px-5 pb-3">
                  <DuplicateNotice item={item} formatAmount={formatAmount} />
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </>
  )
}
