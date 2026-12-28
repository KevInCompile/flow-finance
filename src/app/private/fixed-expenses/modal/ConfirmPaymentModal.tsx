'use client'

import { useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import type { AccountModel } from '@/app/private/accounts/models/account.model'
import type { FixedExpenseRow, FixedExpenseRunRow } from '@/lib/fixed-expenses/types'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  expense: FixedExpenseRow | null
  run: FixedExpenseRunRow | null
  accounts: AccountModel[]
  currency: string
  onConfirmed: () => Promise<void> | void
}

export default function ConfirmPaymentModal({
  open,
  onOpenChange,
  expense,
  run,
  accounts,
  currency,
  onConfirmed,
}: Props) {
  const [amount, setAmount] = useState('')
  const [accountId, setAccountId] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open || !expense) return
    const expected = Number(run?.expected_amount ?? expense.amount)
    setAmount(Number.isFinite(expected) ? String(expected) : '')
    setAccountId(expense.account_id != null ? String(expense.account_id) : '')
  }, [open, expense, run])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!run) {
      toast.error('No hay un cobro pendiente para confirmar')
      return
    }

    const parsedAmount = Number(amount)
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast.error('Ingresa un monto válido')
      return
    }

    try {
      setLoading(true)

      if (expense && accountId && Number(accountId) !== expense.account_id) {
        const patchRes = await fetch(`/api/fixed-expenses/${expense.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accountId: Number(accountId) }),
        })
        if (!patchRes.ok) {
          const body = await patchRes.json().catch(() => null)
          toast.error(body?.error || 'No se pudo actualizar la cuenta')
          return
        }
      }

      const response = await fetch(`/api/fixed-expenses/runs/${run.id}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: parsedAmount }),
      })
      const body = await response.json().catch(() => null)

      if (response.status === 409) {
        toast.error('La ventana de gracia ya expiró para este cobro')
        await onConfirmed()
        onOpenChange(false)
        return
      }

      if (!response.ok) {
        toast.error(body?.error || 'No se pudo registrar el pago')
        return
      }

      toast.success('Pago registrado')
      onOpenChange(false)
      await onConfirmed()
    } catch {
      toast.error('Error al registrar el pago')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="grid-cols-[minmax(0,1fr)] max-w-[500px] gap-0 border border-[#39343b] bg-[#191919] p-5 max-lg:max-w-[350px] max-lg:p-4 [&>button:last-child]:hidden"
      >
        <DialogTitle className="text-[24px] font-bold text-[#f5f2f6] max-lg:text-[21px]">
          Confirmar pago
        </DialogTitle>
        <p className="mt-1.5 break-words text-[13px] text-[#b7b0bc] [overflow-wrap:anywhere]">
          Registra el monto pagado este mes{expense ? ` para ${expense.name}` : ''}.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="confirm-amount" className="text-[13px] font-medium text-[#b7b0bc]">
              Monto pagado este mes ({currency})
            </label>
            <input
              id="confirm-amount"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              required
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="min-h-[46px] w-full rounded-[8px] border border-input bg-[#242424] px-3 text-[14px] text-[#f5f2f6] outline-none placeholder:text-[#766d7c] focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="confirm-account" className="text-[13px] font-medium text-[#b7b0bc]">
              Cuenta
            </label>
            <select
              id="confirm-account"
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
              disabled={loading || !run}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-[13px] font-semibold text-[#161209] outline-none transition-colors hover:bg-[#e5b81a] focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? 'Registrando...' : 'Registrar pago'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
