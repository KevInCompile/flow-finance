'use client'

import { useState } from 'react'
import axios from 'axios'
import { toast } from 'sonner'
import { Calendar, Clock, PiggyBank, TrendingUp } from 'lucide-react'
import DeleteConfirmation from '@/app/components/DeleteConfirmation/DeleteConfirmation'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatCurrency } from '@/app/private/resume/utils/formatPrice'
import { FormatDate } from '@/app/utils/FormatDate'
import {
  cardClass,
  dialogClass,
  dialogTitleClass,
  focusRing,
  primaryButton,
  secondaryButton,
} from '@/app/private/accounts/styles'
import FormAbono from './FormPayment/FormPayment'
import { PropsCardDebt } from './models/card-debt.model'

const DIALOG_TITLES = {
  pay: 'Registrar pago',
  amortization: 'Tabla de amortización',
  history: 'Historial de pagos',
}

type DialogKind = keyof typeof DIALOG_TITLES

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

export default function CardDebt({ data, deleteDebt, onRefresh }: PropsCardDebt) {
  const {
    description,
    total_amount,
    pay_date,
    start_date,
    installments,
    id,
    payments = [],
    interest = 0,
    accumulated_interest = 0,
    total_with_interest = 0,
    monthly_payment = 0,
    total_interest = 0,
    amortization_table = [],
  } = data

  const [dialog, setDialog] = useState<DialogKind>('pay')
  const [open, setOpen] = useState(false)

  const openDialog = (kind: DialogKind) => {
    setDialog(kind)
    setOpen(true)
  }

  const safeAccumulatedInterest = safeNumber(accumulated_interest)
  const safeTotalWithInterest = safeNumber(total_with_interest)
  const safeTotalAmount = safeNumber(total_amount)

  const handleDelete = async (idPayment: number) => {
    try {
      const call = await axios.delete(`/api/payments?id=${idPayment}`)
      if (!call.data?.message) {
        toast.error('Error al eliminar el abono')
        return
      }
      toast.success('Abono eliminado!')
      onRefresh()
    } catch {
      toast.error('Error al eliminar el abono')
    }
  }

  const totalAmountPayments = payments.reduce((sum, debt) => {
    const payValue = parseFloat(String(debt.pay_value)) || 0
    return sum + (isNaN(payValue) ? 0 : payValue)
  }, 0)
  const totalWithInterest =
    safeTotalWithInterest > 0 ? safeTotalWithInterest : safeTotalAmount + safeAccumulatedInterest
  const remainingWithInterest = totalWithInterest - totalAmountPayments
  const monthlyPaymentWithInterest =
    monthly_payment > 0 ? monthly_payment : safeTotalAmount / installments

  const calculateDueInstallments = () => {
    const startDate = new Date(start_date)
    const currentDate = new Date()
    const payDay = parseInt(pay_date) || 1

    let dueInstallments = 0
    const nextPaymentDate = new Date(startDate)

    const startDay = startDate.getDate()
    if (startDay !== payDay) {
      nextPaymentDate.setDate(payDay)
      if (nextPaymentDate <= startDate) {
        nextPaymentDate.setMonth(nextPaymentDate.getMonth() + 1)
        nextPaymentDate.setDate(payDay)
      }
    }

    while (nextPaymentDate <= currentDate && dueInstallments < installments) {
      dueInstallments++
      nextPaymentDate.setMonth(nextPaymentDate.getMonth() + 1)
      const daysInMonth = new Date(nextPaymentDate.getFullYear(), nextPaymentDate.getMonth() + 1, 0).getDate()
      nextPaymentDate.setDate(payDay > daysInMonth ? daysInMonth : payDay)
    }

    return dueInstallments
  }

  const calculateNextPaymentDate = () => {
    if (calculateDueInstallments() >= installments) {
      return 'Deuda completada'
    }

    const today = new Date()
    const payDay = new Date(start_date)
    const nextDate = new Date(today)

    if (today.getDate() >= payDay.getDate()) {
      nextDate.setMonth(nextDate.getMonth() + 1)
      nextDate.setDate(payDay.getDate())
    } else {
      nextDate.setDate(payDay.getDate() + 1)
    }
    return FormatDate(nextDate.toISOString().split('T')[0])
  }

  const progress =
    totalWithInterest > 0 ? Math.min(100, (totalAmountPayments / totalWithInterest) * 100) : 0

  const stats = [
    { label: 'Capital inicial', value: formatCurrency(safeTotalAmount), tone: 'text-foreground' },
    { label: 'Cuota mensual', value: formatCurrency(monthlyPaymentWithInterest), tone: 'text-success' },
    { label: 'Interés acumulado', value: formatCurrency(safeAccumulatedInterest), tone: 'text-warning' },
    { label: 'Próximo pago', value: calculateNextPaymentDate(), tone: 'text-foreground' },
  ]

  const amortizationSummary = [
    {
      label: 'Total con interés',
      value: formatCurrency(total_with_interest > 0 ? total_with_interest : total_amount + total_interest),
      tone: 'text-destructive',
    },
    { label: 'Interés total', value: formatCurrency(total_interest), tone: 'text-warning' },
    { label: 'Cuota mensual', value: formatCurrency(monthlyPaymentWithInterest), tone: 'text-success' },
    {
      label: '% Interés total',
      value: `${total_amount > 0 ? ((total_interest / total_amount) * 100).toFixed(1) : 0}%`,
      tone: 'text-foreground',
    },
  ]

  return (
    <article className={`${cardClass} flex flex-col gap-4 p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold text-foreground">{description}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {FormatDate(start_date)}
            </span>
            <span className="inline-flex items-center rounded-md bg-[#352e19] px-2 py-0.5 text-xs font-medium tabular-nums text-[#facc15]">
              {safeNumber(interest)}% anual
            </span>
          </div>
        </div>
        <DeleteConfirmation
          label={`Eliminar ${description}`}
          deleteItem={deleteDebt}
          message="¿Está seguro de eliminar esta deuda?"
        />
      </div>

      <div>
        <p className="text-xs text-muted-foreground">Saldo con interés</p>
        <p className="mt-1 break-words text-2xl font-semibold tabular-nums text-foreground">
          {formatCurrency(remainingWithInterest)}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd className={`mt-1 break-words text-sm font-medium tabular-nums ${stat.tone}`}>{stat.value}</dd>
          </div>
        ))}
      </dl>

      <div>
        <div className="mb-1 flex flex-wrap justify-between gap-x-2 text-xs tabular-nums text-muted-foreground">
          <span>Pagado: {formatCurrency(totalAmountPayments)}</span>
          <span>Total: {formatCurrency(totalWithInterest)}</span>
        </div>
        <div
          role="progressbar"
          aria-label={`Progreso de pago de ${description}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          className="h-2 overflow-hidden rounded-full bg-secondary"
        >
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="mt-auto grid grid-cols-2 gap-2">
        <button type="button" onClick={() => openDialog('pay')} className={`${primaryButton} col-span-2`}>
          <PiggyBank className="h-4 w-4 shrink-0" aria-hidden="true" />
          Registrar pago
        </button>
        <button type="button" onClick={() => openDialog('amortization')} className={`${secondaryButton} px-2`}>
          <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
          Amortización
        </button>
        <button type="button" onClick={() => openDialog('history')} className={`${secondaryButton} px-2`}>
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          Historial
        </button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          aria-describedby={undefined}
          className={`${dialogClass} ${dialog === 'amortization' ? 'max-w-[720px]' : ''}`}
        >
          <DialogHeader>
            <DialogTitle className={dialogTitleClass}>{DIALOG_TITLES[dialog]}</DialogTitle>
          </DialogHeader>

          {dialog === 'pay' ? (
            <FormAbono
              debtID={id}
              monthlyPayment={monthlyPaymentWithInterest}
              onCancel={() => setOpen(false)}
              onSuccess={() => {
                setOpen(false)
                onRefresh()
              }}
            />
          ) : null}

          {dialog === 'amortization' && amortization_table.length > 0 ? (
            <>
              <dl className="grid grid-cols-2 gap-3 rounded-container bg-secondary p-3">
                {amortizationSummary.map((stat) => (
                  <div key={stat.label} className="min-w-0">
                    <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                    <dd className={`break-words text-sm font-semibold tabular-nums ${stat.tone}`}>{stat.value}</dd>
                  </div>
                ))}
              </dl>
              <div
                tabIndex={0}
                role="region"
                aria-label="Tabla de amortización"
                className={`min-w-0 overflow-x-auto rounded-md ${focusRing}`}
              >
                <table className="w-full whitespace-nowrap text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th scope="col" className="px-2 py-3 text-left font-medium">Mes</th>
                      <th scope="col" className="px-2 py-3 text-right font-medium">Cuota</th>
                      <th scope="col" className="px-2 py-3 text-right font-medium">Interés</th>
                      <th scope="col" className="px-2 py-3 text-right font-medium">Capital</th>
                      <th scope="col" className="px-2 py-3 text-right font-medium">Saldo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {amortization_table.map((row) => (
                      <tr key={row.month} className="border-b border-border-subtle">
                        <td className="px-2 py-3 text-foreground">{row.month}</td>
                        <td className="px-2 py-3 text-right text-success">{formatCurrency(row.payment)}</td>
                        <td className="px-2 py-3 text-right text-warning">{formatCurrency(row.interest)}</td>
                        <td className="px-2 py-3 text-right text-foreground">{formatCurrency(row.principal)}</td>
                        <td className="px-2 py-3 text-right text-foreground">{formatCurrency(row.remainingBalance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}

          {dialog === 'amortization' && amortization_table.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">No hay tabla de amortización disponible</p>
          ) : null}

          {dialog === 'history' && payments.length > 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                {payments.length} pago{payments.length !== 1 ? 's' : ''} · Total:{' '}
                <span className="font-medium tabular-nums text-success">{formatCurrency(totalAmountPayments)}</span>
              </p>
              <ul className="space-y-2">
                {payments.map((pay) => (
                  <li
                    key={pay.id}
                    className="flex items-center justify-between gap-2 rounded-container border border-border bg-secondary/40 p-3"
                  >
                    <div className="min-w-0">
                      <p className="break-words font-semibold tabular-nums text-success">
                        {formatCurrency(safeNumber(pay.pay_value))}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {FormatDate(pay.pay_day)} · {paymentTypeLabel(pay.payment_type)}
                      </p>
                    </div>
                    <DeleteConfirmation
                      label={`Eliminar pago del ${FormatDate(pay.pay_day)}`}
                      deleteItem={() => handleDelete(pay.id)}
                      message="¿Está seguro de eliminar este pago?"
                    />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {dialog === 'history' && payments.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">No hay pagos registrados</p>
          ) : null}
        </DialogContent>
      </Dialog>
    </article>
  )
}
