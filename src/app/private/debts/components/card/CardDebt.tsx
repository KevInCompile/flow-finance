'use client'

import { useState } from 'react'
import axios from 'axios'
import { toast } from 'sonner'
import { Calendar, Clock, PiggyBank, TrendingUp } from 'lucide-react'
import DeleteConfirmation from '@/app/components/DeleteConfirmation/DeleteConfirmation'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatCurrency } from '@/app/private/resume/utils/formatPrice'
import { FormatDate } from '@/app/utils/FormatDate'
import FormAbono from './FormPayment/FormPayment'
import { PropsCardDebt } from './models/card-debt.model'

function safeNumber(value: unknown): number {
  if (value === null || value === undefined) return 0
  if (typeof value === 'number') {
    return isNaN(value) || !isFinite(value) ? 0 : value
  }
  if (typeof value === 'string') {
    const num = parseFloat(value)
    return isNaN(num) || !isFinite(num) ? 0 : num
  }
  return 0
}

function paymentTypeLabel(type?: string) {
  if (!type) return 'Pago regular'
  if (type.toLowerCase() === 'automatic') return 'Automático'
  return type
}

export default function CardDebt(props: PropsCardDebt & { onRefresh?: () => void }) {
  const { data, setData, fullData, deleteDebt, onRefresh } = props
  const {
    description,
    total_amount,
    start_date,
    installments,
    id,
    payments,
    interest = 0,
    accumulated_interest = 0,
    total_with_interest = 0,
    monthly_payment = 0,
    total_interest = 0,
    amortization_table = [],
  } = data

  const [payOpen, setPayOpen] = useState(false)
  const [amortOpen, setAmortOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)

  const safeAccumulatedInterest = safeNumber(accumulated_interest)
  const safeTotalWithInterest = safeNumber(total_with_interest)
  const safeTotalAmount = safeNumber(total_amount)

  const deletePayment = async (idPayment: number) => {
    try {
      const call = await axios.delete(`/api/payments?id=${idPayment}`)
      if (call.data?.message) {
        toast.success('Abono eliminado!')
        return true
      }
      toast.error('Error al eliminar el abono')
      return false
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Error al eliminar el abono'
      toast.error(message)
      return false
    }
  }

  const handleDelete = async (paymentId: number, debtId: number) => {
    const isDelete = await deletePayment(paymentId)
    if (!isDelete) return
    setData(
      fullData.map((item) =>
        item.id === debtId
          ? { ...item, payments: item.payments.filter((pay: any) => pay.id !== paymentId) }
          : item
      )
    )
  }

  const totalAmountPayments = (payments || []).reduce((sum, debt: any) => {
    const payValue = parseFloat(debt.pay_value) || 0
    return sum + (isNaN(payValue) ? 0 : payValue)
  }, 0)

  const totalWithInterest =
    safeTotalWithInterest > 0 ? safeTotalWithInterest : safeTotalAmount + safeAccumulatedInterest
  const remainingWithInterest = Math.max(0, totalWithInterest - totalAmountPayments)
  const monthlyPaymentWithInterest =
    monthly_payment > 0 ? monthly_payment : safeTotalAmount / Math.max(installments, 1)

  const progress =
    totalWithInterest > 0 ? Math.min(100, (totalAmountPayments / totalWithInterest) * 100) : 0

  return (
    <article className="overflow-hidden rounded-[12px] border border-border bg-card text-foreground">
      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-semibold text-foreground">{description}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {FormatDate(start_date)}
              </span>
              <span className="inline-flex items-center rounded-md bg-[#352e19] px-2 py-0.5 text-xs font-medium text-[#facc15]">
                {safeNumber(interest)}% anual
              </span>
            </div>
          </div>
          <div className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-secondary">
            <DeleteConfirmation
              deleteItem={deleteDebt}
              message="¿Está seguro de eliminar esta deuda?"
            />
          </div>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">Saldo pendiente</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
            {formatCurrency(remainingWithInterest)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-muted-foreground">Capital inicial</p>
            <p className="mt-1 font-medium tabular-nums text-foreground">
              {formatCurrency(safeTotalAmount)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Cuota mensual</p>
            <p className="mt-1 font-medium tabular-nums text-success">
              {formatCurrency(monthlyPaymentWithInterest)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Interés acumulado</p>
            <p className="mt-1 font-medium tabular-nums text-warning">
              {formatCurrency(safeAccumulatedInterest)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Pagado</p>
            <p className="mt-1 font-medium tabular-nums text-foreground">
              {formatCurrency(totalAmountPayments)}
            </p>
          </div>
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs text-muted-foreground">
            <span className="tabular-nums">{formatCurrency(totalAmountPayments)}</span>
            <span className="tabular-nums">{formatCurrency(totalWithInterest)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => setPayOpen(true)}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <PiggyBank className="h-4 w-4" />
            Registrar pago
          </button>
          <button
            type="button"
            onClick={() => setAmortOpen(true)}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-md border border-border bg-secondary px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <TrendingUp className="h-4 w-4" />
            Amortización
          </button>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-md border border-border bg-secondary px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Clock className="h-4 w-4" />
            Historial
          </button>
        </div>
      </div>

      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-foreground">
              Registrar pago
            </DialogTitle>
          </DialogHeader>
          <FormAbono
            debtID={id}
            monthlyPayment={monthlyPaymentWithInterest}
            onCancel={() => setPayOpen(false)}
            onSuccess={() => {
              setPayOpen(false)
              onRefresh?.()
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={amortOpen} onOpenChange={setAmortOpen}>
        <DialogContent className="max-w-[720px]">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-foreground">
              Tabla de amortización
            </DialogTitle>
          </DialogHeader>

          {amortization_table && amortization_table.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle">
                      <th className="px-2 py-3 text-left font-medium text-muted-foreground">Mes</th>
                      <th className="px-2 py-3 text-right font-medium text-muted-foreground">Cuota</th>
                      <th className="px-2 py-3 text-right font-medium text-muted-foreground">Interés</th>
                      <th className="px-2 py-3 text-right font-medium text-muted-foreground">Capital</th>
                      <th className="px-2 py-3 text-right font-medium text-muted-foreground">Saldo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {amortization_table.map((row: any, i: number) => (
                      <tr key={i} className="border-b border-border-subtle/60">
                        <td className="px-2 py-3 tabular-nums text-foreground">{row.month}</td>
                        <td className="px-2 py-3 text-right tabular-nums text-success">
                          {formatCurrency(row.payment)}
                        </td>
                        <td className="px-2 py-3 text-right tabular-nums text-warning">
                          {formatCurrency(row.interest)}
                        </td>
                        <td className="px-2 py-3 text-right tabular-nums text-foreground">
                          {formatCurrency(row.principal)}
                        </td>
                        <td className="px-2 py-3 text-right tabular-nums text-foreground">
                          {formatCurrency(row.remainingBalance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-border-subtle pt-4">
                <div>
                  <p className="text-xs text-muted-foreground">Total con interés</p>
                  <p className="font-semibold tabular-nums text-destructive">
                    {formatCurrency(
                      total_with_interest > 0 ? total_with_interest : total_amount + total_interest
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Interés total</p>
                  <p className="font-semibold tabular-nums text-warning">
                    {formatCurrency(total_interest)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Cuota mensual</p>
                  <p className="font-medium tabular-nums text-success">
                    {formatCurrency(monthlyPaymentWithInterest)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">% Interés total</p>
                  <p className="font-medium tabular-nums text-foreground">
                    {total_amount > 0
                      ? ((total_interest / total_amount) * 100).toFixed(1)
                      : 0}
                    %
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="py-8 text-center">
              <TrendingUp className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
              <p className="text-muted-foreground">No hay tabla de amortización disponible</p>
              <p className="mt-1 text-sm text-caption-foreground">
                Esta deuda no tiene tasa de interés configurada
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-foreground">
              Historial de pagos
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({payments?.length || 0})
              </span>
            </DialogTitle>
          </DialogHeader>

          {payments?.length > 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-success">
                Total: <span className="font-medium tabular-nums">{formatCurrency(totalAmountPayments)}</span>
              </p>
              <div className="max-h-[50dvh] space-y-2 overflow-y-auto pr-1">
                {payments.map((pay: any, i: number) => (
                  <div
                    key={pay.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-border bg-secondary/40 p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
                        {i + 1}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">
                          {FormatDate(pay.pay_day)}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {paymentTypeLabel(pay?.payment_type)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold tabular-nums text-success">
                        {formatCurrency(pay.pay_value)}
                      </span>
                      <div className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-secondary">
                        <DeleteConfirmation
                          deleteItem={() => handleDelete(pay.id, pay.debts_id || id)}
                          message="¿Está seguro de eliminar este pago?"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-8 text-center">
              <PiggyBank className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
              <p className="text-muted-foreground">No hay pagos registrados</p>
              <p className="mt-1 text-sm text-caption-foreground">
                Usa «Registrar pago» para el primer abono
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </article>
  )
}
