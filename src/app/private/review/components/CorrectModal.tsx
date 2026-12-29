'use client'

import { useEffect, useRef, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { AccountModel } from '@/app/private/accounts/models/account.model'
import type { Category } from '@/app/private/resume/hooks/useCategories'
import type { CorrectForm, PendingItem } from '../types'

const fieldClass =
  'h-[46px] w-full min-w-0 max-w-full rounded-[8px] border border-input bg-[#242424] px-3 text-[16px] text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'
const selectClass =
  'native-select h-[46px] w-full min-w-0 max-w-full rounded-[8px] border border-input bg-[#242424] px-3 pr-10 text-[16px] leading-normal text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'
const dateClass =
  'native-date h-[46px] w-full min-w-0 max-w-full rounded-[8px] border border-input bg-[#242424] px-3 text-[16px] text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'

type Props = {
  item: PendingItem | null
  accounts: AccountModel[]
  categories: Category[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (form: CorrectForm) => Promise<void>
  onSaveAndConfirm: (form: CorrectForm) => Promise<void>
  highlightMissing?: boolean
}

function toForm(item: PendingItem): CorrectForm {
  return {
    amount: String(item.amount),
    description: item.description || item.merchant || '',
    movementDate: item.movementDate,
    accountId: item.accountId != null ? String(item.accountId) : '',
    categoryId: item.categoryId != null ? String(item.categoryId) : '',
  }
}

export default function CorrectModal({
  item,
  accounts,
  categories,
  open,
  onOpenChange,
  onSave,
  onSaveAndConfirm,
  highlightMissing = false,
}: Props) {
  const [form, setForm] = useState<CorrectForm | null>(null)
  const [busy, setBusy] = useState<'save' | 'confirm' | null>(null)
  const firstEmptyRef = useRef<HTMLSelectElement | null>(null)
  const focusedForIdRef = useRef<number | null>(null)

  useEffect(() => {
    if (item && open) setForm(toForm(item))
    if (!open) {
      setForm(null)
      setBusy(null)
      focusedForIdRef.current = null
    }
  }, [item, open])

  useEffect(() => {
    if (!open || !highlightMissing || !item || !form) return
    if (focusedForIdRef.current === item.id) return
    focusedForIdRef.current = item.id
    const timer = window.setTimeout(() => firstEmptyRef.current?.focus(), 50)
    return () => window.clearTimeout(timer)
  }, [open, highlightMissing, item, form])

  if (!item || !form) return null

  const isExpense = item.direction === 'expense'
  const filteredCategories = categories.filter((category) =>
    isExpense ? category.type !== 'income' : category.type === 'income',
  )

  const missingAccount = !form.accountId
  const missingCategory = isExpense && !form.categoryId
  const missingHint = highlightMissing && (missingAccount || missingCategory)

  const missingMessage = missingAccount
    ? missingCategory
      ? 'Elige una cuenta y una categoría para confirmar.'
      : 'Elige una cuenta para confirmar.'
    : 'Elige una categoría para confirmar.'

  const submit = async (mode: 'save' | 'confirm') => {
    setBusy(mode)
    try {
      if (mode === 'save') await onSave(form)
      else await onSaveAndConfirm(form)
    } finally {
      setBusy(null)
    }
  }

  let emptyRefAssigned = false
  const assignEmptyRef = (el: HTMLSelectElement | null, empty: boolean) => {
    if (empty && !emptyRefAssigned) {
      firstEmptyRef.current = el
      emptyRefAssigned = true
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="grid-cols-[minmax(0,1fr)] max-h-[90dvh] gap-3 overflow-y-auto rounded-[12px] border border-[#39343b] bg-[#191919] p-[20px] [&>button:last-child]:right-2 [&>button:last-child]:top-2 [&>button:last-child]:flex [&>button:last-child]:h-11 [&>button:last-child]:w-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:rounded-md [&>button:last-child]:text-[#f5f2f6] [&>button:last-child]:opacity-100"
      >
        <DialogHeader className="space-y-0 text-left">
          <DialogTitle className="pr-10 text-left text-xl font-semibold text-[#f5f2f6]">
            Corregir movimiento
          </DialogTitle>
        </DialogHeader>

        {missingHint ? (
          <p className="rounded-[8px] bg-[#342b18] px-3 py-2 text-[12px] text-[#f1cb55]">
            {missingMessage}
          </p>
        ) : null}

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5 text-sm text-[#b7b0bc]">
            Tipo
            <p className="text-[16px] text-[#f5f2f6]">
              {item.direction === 'expense' ? 'Gasto' : 'Ingreso'}
            </p>
          </div>

          <label className="flex flex-col gap-1.5 text-sm text-[#b7b0bc]">
            Monto
            <input
              className={fieldClass}
              inputMode="decimal"
              value={form.amount}
              onChange={(event) => setForm({ ...form, amount: event.target.value })}
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm text-[#b7b0bc]">
            Descripción
            <input
              className={fieldClass}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </label>

          <label className="flex min-w-0 flex-col gap-1.5 text-sm text-[#b7b0bc]">
            Fecha
            <input
              type="date"
              className={dateClass}
              value={form.movementDate}
              onChange={(event) => setForm({ ...form, movementDate: event.target.value })}
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm text-[#b7b0bc]">
            Cuenta
            <select
              ref={(el) => assignEmptyRef(el, missingAccount)}
              className={selectClass}
              value={form.accountId}
              onChange={(event) => setForm({ ...form, accountId: event.target.value })}
            >
              <option value="">Elige una cuenta</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </label>

          {isExpense ? (
            <label className="flex flex-col gap-1.5 text-sm text-[#b7b0bc]">
              Categoría
              <select
                ref={(el) => assignEmptyRef(el, missingCategory)}
                className={selectClass}
                value={form.categoryId}
                onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
              >
                <option value="">Elige una categoría</option>
                {filteredCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={busy != null}
            onClick={() => void submit('save')}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-4 text-[13px] font-semibold text-[#f5f2f6] outline-none transition-colors hover:bg-[#2e2e2e] focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            {busy === 'save' ? 'Guardando…' : 'Guardar cambios'}
          </button>
          <button
            type="button"
            disabled={busy != null}
            onClick={() => void submit('confirm')}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-[13px] font-semibold text-[#171309] outline-none transition-colors hover:bg-[#e5b820] focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            {busy === 'confirm' ? 'Confirmando…' : 'Guardar y confirmar'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
