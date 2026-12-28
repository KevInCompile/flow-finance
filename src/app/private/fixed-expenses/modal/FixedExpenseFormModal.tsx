'use client'

import { useEffect, useMemo, useState } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { todayBogota } from '@/lib/fixed-expenses/dates'
import type { FixedExpenseRow } from '@/lib/fixed-expenses/types'
import type { AccountModel } from '@/app/private/accounts/models/account.model'
import type { Category } from '@/app/private/resume/hooks/useCategories'

type ChargeMode = 'automatic' | 'manual'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  expense?: FixedExpenseRow | null
  accounts: AccountModel[]
  categories: Category[]
  currency: string
  onSaved: () => Promise<void> | void
}

export default function FixedExpenseFormModal({
  open,
  onOpenChange,
  expense = null,
  accounts,
  categories,
  currency,
  onSaved,
}: Props) {
  const isEdit = Boolean(expense)
  const [loading, setLoading] = useState(false)
  const [name, setName] = useState('')
  const [mode, setMode] = useState<ChargeMode>('automatic')
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [accountId, setAccountId] = useState('')
  const [anchorDay, setAnchorDay] = useState('')

  const expenseCategories = useMemo(
    () =>
      categories.filter((item) => {
        const type = (item as Category).type
        return type !== 'income'
      }),
    [categories],
  )

  useEffect(() => {
    if (!open) return
    if (expense) {
      setName(expense.name)
      setMode(expense.amount_mode === 'variable' || !expense.auto_debit ? 'manual' : 'automatic')
      setAmount(String(Number(expense.amount)))
      setCategoryId(expense.category_id != null ? String(expense.category_id) : '')
      setAccountId(expense.account_id != null ? String(expense.account_id) : '')
      setAnchorDay(String(expense.anchor_day))
      return
    }
    setName('')
    setMode('automatic')
    setAmount('')
    setCategoryId('')
    setAccountId('')
    setAnchorDay('')
  }, [open, expense])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const parsedAmount = Number(amount)
    const day = Number(anchorDay)

    if (!name.trim()) {
      toast.error('Ingresa un nombre')
      return
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast.error('Ingresa un monto válido')
      return
    }
    if (!categoryId) {
      toast.error(
        expenseCategories.length === 0
          ? 'Crea una categoría de gasto antes de continuar'
          : 'Selecciona una categoría',
      )
      return
    }
    if (!accountId) {
      toast.error(
        accounts.length === 0
          ? 'Crea una cuenta antes de continuar'
          : 'Selecciona una cuenta a debitar',
      )
      return
    }
    if (!Number.isInteger(day) || day < 1 || day > 31) {
      toast.error('El día de vencimiento debe ser un entero entre 1 y 31')
      return
    }

    const payload = {
      name: name.trim(),
      amount: parsedAmount,
      amountMode: mode === 'automatic' ? 'fixed' : 'variable',
      anchorDay: day,
      autoDebit: mode === 'automatic',
      accountId: Number(accountId),
      categoryId: Number(categoryId),
      ...(isEdit ? {} : { frequency: 'monthly' as const, startDate: todayBogota() }),
    }

    try {
      setLoading(true)
      const response = await fetch(
        isEdit && expense ? `/api/fixed-expenses/${expense.id}` : '/api/fixed-expenses',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      )
      const body = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(body?.error || 'No se pudo guardar el gasto fijo')
        return
      }
      toast.success(isEdit ? 'Gasto fijo actualizado' : 'Gasto fijo creado')
      onOpenChange(false)
      await onSaved()
    } catch {
      toast.error('Error al guardar el gasto fijo')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[90dvh] max-w-[500px] gap-0 overflow-y-auto border border-[#39343b] bg-[#191919] p-5 max-lg:max-w-[350px] max-lg:p-4 [&>button:last-child]:hidden"
      >
        <DialogTitle className="text-[24px] font-bold text-[#f5f2f6] max-lg:text-[21px]">
          {isEdit ? 'Editar gasto fijo' : 'Nuevo gasto fijo'}
        </DialogTitle>
        <p className="mt-1.5 text-[13px] text-[#b7b0bc]">
          Agrega un pago que se repite cada mes.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="fixed-name" className="text-[13px] font-medium text-[#b7b0bc]">
              Nombre
            </label>
            <input
              id="fixed-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ej. Internet hogar"
              required
              maxLength={100}
              autoComplete="off"
              className="min-h-[46px] w-full rounded-[8px] border border-input bg-[#242424] px-3 text-[14px] text-[#f5f2f6] outline-none placeholder:text-[#766d7c] focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-[#b7b0bc]">Modo de cobro</span>
            <div
              role="group"
              aria-label="Modo de cobro"
              className="grid grid-cols-2 gap-[3px] rounded-[10px] bg-[#242424] p-[3px]"
            >
              <button
                type="button"
                aria-pressed={mode === 'automatic'}
                onClick={() => setMode('automatic')}
                className={cn(
                  'inline-flex min-h-[44px] items-center justify-center rounded-[8px] px-2 text-center text-[12px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                  mode === 'automatic'
                    ? 'bg-[#2b2037] text-[#d9b2ff]'
                    : 'text-[#b7b0bc] hover:bg-white/5',
                )}
              >
                Automático (monto fijo)
              </button>
              <button
                type="button"
                aria-pressed={mode === 'manual'}
                onClick={() => setMode('manual')}
                className={cn(
                  'inline-flex min-h-[44px] items-center justify-center rounded-[8px] px-2 text-center text-[12px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                  mode === 'manual'
                    ? 'bg-[#2b2037] text-[#d9b2ff]'
                    : 'text-[#b7b0bc] hover:bg-white/5',
                )}
              >
                Manual (monto variable)
              </button>
            </div>
            <p className="text-[12px] text-[#a9a4ae]">
              Automático descuenta el monto el día de vencimiento. Manual te pide confirmar el
              monto real cada mes.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="fixed-amount" className="text-[13px] font-medium text-[#b7b0bc]">
              {mode === 'manual'
                ? `Monto estimado (${currency})`
                : `Monto mensual (${currency})`}
            </label>
            <input
              id="fixed-amount"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              required
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="$ 0"
              className="min-h-[46px] w-full rounded-[8px] border border-input bg-[#242424] px-3 text-[14px] text-[#f5f2f6] outline-none placeholder:text-[#766d7c] focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="fixed-category" className="text-[13px] font-medium text-[#b7b0bc]">
              Categoría
            </label>
            {expenseCategories.length === 0 ? (
              <p className="rounded-[8px] bg-[#242424] px-3 py-3 text-[13px] text-[#f1cb55]">
                No tienes categorías de gasto. Crea una en Categorías para continuar.
              </p>
            ) : (
              <select
                id="fixed-category"
                required
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className="native-select h-[46px] w-full min-w-0 max-w-full rounded-[8px] border border-input bg-[#242424] px-3 pr-10 text-[14px] leading-normal text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="" disabled>
                  Selecciona una categoría
                </option>
                {expenseCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="fixed-account" className="text-[13px] font-medium text-[#b7b0bc]">
              Cuenta a debitar
            </label>
            {accounts.length === 0 ? (
              <p className="rounded-[8px] bg-[#242424] px-3 py-3 text-[13px] text-[#f1cb55]">
                No tienes cuentas. Crea una en Cuentas para continuar.
              </p>
            ) : (
              <select
                id="fixed-account"
                required
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                className="native-select h-[46px] w-full min-w-0 max-w-full rounded-[8px] border border-input bg-[#242424] px-3 pr-10 text-[14px] leading-normal text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="" disabled>
                  Selecciona una cuenta
                </option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="fixed-frequency" className="text-[13px] font-medium text-[#b7b0bc]">
              Frecuencia
            </label>
            <select
              id="fixed-frequency"
              value={expense?.frequency ?? 'monthly'}
              disabled
              className="native-select h-[46px] w-full min-w-0 max-w-full rounded-[8px] border border-input bg-[#242424] px-3 pr-10 text-[14px] leading-normal text-[#f5f2f6] outline-none disabled:opacity-80"
            >
              <option value="weekly">Semanal</option>
              <option value="biweekly">Quincenal</option>
              <option value="monthly">Mensual</option>
              <option value="yearly">Anual</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="fixed-day" className="text-[13px] font-medium text-[#b7b0bc]">
              Día de vencimiento
            </label>
            <input
              id="fixed-day"
              type="number"
              inputMode="numeric"
              min={1}
              max={31}
              required
              value={anchorDay}
              onChange={(event) => setAnchorDay(event.target.value)}
              placeholder="Ej. 15"
              className="min-h-[46px] w-full rounded-[8px] border border-input bg-[#242424] px-3 text-[14px] text-[#f5f2f6] outline-none placeholder:text-[#766d7c] focus-visible:ring-2 focus-visible:ring-ring"
            />
            <p className="text-[12px] text-[#a9a4ae]">
              Ingresa el día del mes en que vence el pago.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-4 text-[13px] font-semibold text-[#f5f2f6] outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-[13px] font-semibold text-[#161209] outline-none transition-colors hover:bg-[#e5b81a] focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? 'Guardando...' : 'Guardar gasto'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
