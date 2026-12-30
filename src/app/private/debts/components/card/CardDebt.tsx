'use client'

import { useState } from 'react'
import axios from 'axios'
import { toast } from 'sonner'
import { CheckCircle2, Clock, CreditCard, Plus, Table2 } from 'lucide-react'
import DeleteConfirmation from '@/app/components/DeleteConfirmation/DeleteConfirmation'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatCurrency } from '@/app/private/resume/utils/formatPrice'
import { FormatDate } from '@/app/utils/FormatDate'
import FormAbono from './FormPayment/FormPayment'
import { PropsCardDebt } from './models/card-debt.model'

const DIALOG_TITLES = {
  pay: 'Registrar pago',
  amortization: 'Tabla de amortización',
  history: 'Historial de pagos',
}

type DialogKind = keyof typeof DIALOG_TITLES

const focus =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

const dialogClass =
  'grid-cols-[minmax(0,1fr)] gap-3 rounded-[12px] border border-[#39343b] bg-[#191919] p-[20px] [&>button:last-child]:right-2 [&>button:last-child]:top-2 [&>button:last-child]:flex [&>button:last-child]:h-11 [&>button:last-child]:w-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:rounded-md [&>button:last-child]:text-[#f5f2f6] [&>button:last-child]:opacity-100'

const secondaryBtn = `inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] bg-[#242424] px-3 text-[12px] font-semibold text-[#f5f2f6] transition-colors hover:bg-[#2e2e2e] lg:min-h-[38px] ${focus}`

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
  const [paymentSubmitting, setPaymentSubmitting] = useState(false)

  const openDialog = (kind: DialogKind) => {
    setDialog(kind)
    setPaymentSubmitting(false)
    setOpen(true)
  }

  const handleDialogOpenChange = (next: boolean) => {
    if (!next && paymentSubmitting) return
    setOpen(next)
    if (!next) setPaymentSubmitting(false)
  }

  const safeAccumulatedInterest = safeNumber(accumulated_interest)
  const safeTotalWithInterest = safeNumber(total_with_interest)
  const safeTotalAmount = safeNumber(total_amount)

  const handleDelete = async (idPayment: number) => {
    try {
      const call = await axios.delete(`/api/payments?id=${idPayment}`)
      if (!call.data?.message) {
        toast.error('Error al eliminar el abono')
        return false
      }
      toast.success('Abono eliminado!')
      onRefresh()
    } catch {
      toast.error('Error al eliminar el abono')
      return false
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
  const progressPct = Math.round(progress)

  const metrics = [
    { label: 'Capital inicial', value: formatCurrency(safeTotalAmount), tone: 'text-[#f5f2f6]' },
    {
      label: 'Cuota mensual',
      value: formatCurrency(monthlyPaymentWithInterest),
      tone: 'text-[#dcac0a]',
    },
    { label: 'Próximo pago', value: calculateNextPaymentDate(), tone: 'text-[#f5f2f6]' },
    {
      label: 'Saldo con interés',
      value: formatCurrency(remainingWithInterest),
      tone: 'text-[#dcac0a]',
    },
    {
      label: 'Interés acumulado',
      value: formatCurrency(safeAccumulatedInterest),
      tone: 'text-[#facc15]',
    },
    {
      label: 'Cuotas pagadas',
      value: `${payments.length} de ${installments}`,
      tone: 'text-[#f5f2f6]',
    },
  ]

  const amortizationSummary = [
    {
      label: 'Total con interés',
      value: formatCurrency(total_with_interest > 0 ? total_with_interest : total_amount + total_interest),
      tone: 'text-[#dcac0a]',
    },
    { label: 'Interés total', value: formatCurrency(total_interest), tone: 'text-[#facc15]' },
    { label: 'Cuota mensual', value: formatCurrency(monthlyPaymentWithInterest), tone: 'text-[#dcac0a]' },
    {
      label: '% Interés total',
      value: `${total_amount > 0 ? ((total_interest / total_amount) * 100).toFixed(1) : 0}%`,
      tone: 'text-[#f5f2f6]',
    },
  ]

  return (
    <article className="flex min-w-0 flex-col gap-[13px] rounded-[12px] border border-[#343034] bg-[#191919] p-[20px]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="rounded-[8px] bg-[#2d2237] p-[8px] text-[#c994ff]">
            <CreditCard className="h-[18px] w-[18px]" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-[18px] font-semibold text-[#f5f2f6] [overflow-wrap:anywhere]">
              {description}
            </h2>
            <p className="mt-1 text-[12px] text-[#b7b0bc]">Inicio: {FormatDate(start_date)}</p>
          </div>
        </div>
        <span className="shrink-0 rounded-[8px] bg-[#352e19] px-2 py-1 text-[11px] font-semibold tabular-nums text-[#facc15]">
          {safeNumber(interest)} % anual
        </span>
      </div>

      <div className="grid grid-cols-2 gap-[10px] rounded-[8px] bg-[#242424] p-[12px]">
        {metrics.map((stat) => (
          <div key={stat.label} className="min-w-0">
            <p className="text-[11px] text-[#b7b0bc]">{stat.label}</p>
            <p
              className={`mt-0.5 break-words text-[14px] font-semibold tabular-nums [overflow-wrap:anywhere] ${stat.tone}`}
            >
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-2 text-[12px]">
          <span className="text-[#b7b0bc]">Progreso de pago</span>
          <span className="font-semibold tabular-nums text-[#c994ff]">{progressPct} %</span>
        </div>
        <div
          role="progressbar"
          aria-label={`Progreso de pago de ${description}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct}
          className="h-[8px] overflow-hidden rounded-[4px] bg-[#383039]"
        >
          <div
            className="h-full rounded-[4px] bg-[#a855f7] transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2 text-[11px] text-[#b7b0bc]">
          <div className="min-w-0">
            <p>Pagado</p>
            <p className="break-words font-semibold tabular-nums text-[#f5f2f6] [overflow-wrap:anywhere]">
              {formatCurrency(totalAmountPayments)}
            </p>
          </div>
          <div className="min-w-0 text-center">
            <p>Saldo</p>
            <p className="break-words font-semibold tabular-nums text-[#f5f2f6] [overflow-wrap:anywhere]">
              {formatCurrency(remainingWithInterest)}
            </p>
          </div>
          <div className="min-w-0 text-right">
            <p>Total</p>
            <p className="break-words font-semibold tabular-nums text-[#f5f2f6] [overflow-wrap:anywhere]">
              {formatCurrency(totalWithInterest)}
            </p>
          </div>
        </div>
      </div>

      <div className="h-px w-full bg-[#343034]" />

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => openDialog('pay')}
          className={`inline-flex w-fit min-h-[44px] items-center gap-2 rounded-[8px] bg-[#dcac0a] px-3 text-[12px] font-semibold text-[#171309] transition-colors hover:bg-[#e5b81a] lg:min-h-[38px] ${focus}`}
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          Registrar pago
        </button>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => openDialog('amortization')} className={secondaryBtn}>
            <Table2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Amortización
          </button>
          <button type="button" onClick={() => openDialog('history')} className={secondaryBtn}>
            <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
            Historial
          </button>
          <DeleteConfirmation
            label={`Eliminar ${description}`}
            deleteItem={deleteDebt}
            message="La deuda y sus pagos se eliminarán. Esta acción no se puede deshacer."
            title="¿Eliminar deuda?"
            itemCategory="DEUDA"
            itemName={description}
            confirmLabel="Eliminar deuda"
            className={`ml-auto inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border border-[#343034] bg-[#242424] text-[#f87171] transition-colors hover:bg-[#2e2e2e] ${focus}`}
          />
        </div>
      </div>

      <Dialog open={open} onOpenChange={handleDialogOpenChange}>
        <DialogContent
          aria-describedby={undefined}
          onPointerDownOutside={(e) => {
            if (dialog === 'pay') e.preventDefault()
          }}
          onInteractOutside={(e) => {
            if (dialog === 'pay') e.preventDefault()
          }}
          onEscapeKeyDown={(e) => {
            if (paymentSubmitting) e.preventDefault()
          }}
          className={`${dialogClass} ${dialog === 'amortization' ? 'max-w-[720px]' : ''}`}
        >
          <DialogHeader>
            <DialogTitle className="pr-10 text-left text-[24px] font-bold text-[#f5f2f6]">
              {DIALOG_TITLES[dialog]}
            </DialogTitle>
          </DialogHeader>

          {dialog === 'pay' ? (
            <FormAbono
              debtID={id}
              monthlyPayment={monthlyPaymentWithInterest}
              onSubmittingChange={setPaymentSubmitting}
              onCancel={() => handleDialogOpenChange(false)}
              onSuccess={() => {
                setPaymentSubmitting(false)
                setOpen(false)
                onRefresh()
              }}
            />
          ) : null}

          {dialog === 'amortization' && amortization_table.length > 0 ? (
            <>
              <dl className="grid grid-cols-2 gap-3 rounded-[8px] bg-[#242424] p-3">
                {amortizationSummary.map((stat) => (
                  <div key={stat.label} className="min-w-0">
                    <dt className="text-[11px] text-[#b7b0bc]">{stat.label}</dt>
                    <dd
                      className={`break-words text-sm font-semibold tabular-nums [overflow-wrap:anywhere] ${stat.tone}`}
                    >
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
              <div
                tabIndex={0}
                role="region"
                aria-label="Tabla de amortización"
                className={`min-w-0 overflow-x-auto rounded-[8px] ${focus}`}
              >
                <table className="w-full whitespace-nowrap text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-[#343034] text-[#b7b0bc]">
                      <th scope="col" className="px-2 py-3 text-left font-medium">
                        Mes
                      </th>
                      <th scope="col" className="px-2 py-3 text-right font-medium">
                        Cuota
                      </th>
                      <th scope="col" className="px-2 py-3 text-right font-medium">
                        Interés
                      </th>
                      <th scope="col" className="px-2 py-3 text-right font-medium">
                        Capital
                      </th>
                      <th scope="col" className="px-2 py-3 text-right font-medium">
                        Saldo
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {amortization_table.map((row) => (
                      <tr key={row.month} className="border-b border-[#343034] even:bg-[#242424]">
                        <td className="px-2 py-3 text-[#f5f2f6]">{row.month}</td>
                        <td className="px-2 py-3 text-right text-[#dcac0a]">
                          {formatCurrency(row.payment)}
                        </td>
                        <td className="px-2 py-3 text-right text-[#facc15]">
                          {formatCurrency(row.interest)}
                        </td>
                        <td className="px-2 py-3 text-right text-[#f5f2f6]">
                          {formatCurrency(row.principal)}
                        </td>
                        <td className="px-2 py-3 text-right text-[#f5f2f6]">
                          {formatCurrency(row.remainingBalance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}

          {dialog === 'amortization' && amortization_table.length === 0 ? (
            <p className="py-8 text-center text-[#b7b0bc]">No hay tabla de amortización disponible</p>
          ) : null}

          {dialog === 'history' && payments.length > 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-[#b7b0bc]">
                {payments.length} pago{payments.length !== 1 ? 's' : ''} · Total:{' '}
                <span className="font-medium tabular-nums text-[#dcac0a]">
                  {formatCurrency(totalAmountPayments)}
                </span>
              </p>
              <ul className="space-y-2">
                {payments.map((pay) => (
                  <li
                    key={pay.id}
                    className="flex items-center justify-between gap-2 rounded-[8px] bg-[#242424] p-[10px]"
                  >
                    <div className="flex min-w-0 items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="break-words font-semibold tabular-nums text-[#f5f2f6] [overflow-wrap:anywhere]">
                          {formatCurrency(safeNumber(pay.pay_value))}
                        </p>
                        <p className="text-xs text-[#b7b0bc]">
                          {FormatDate(pay.pay_day)} · {paymentTypeLabel(pay.payment_type)}
                        </p>
                      </div>
                    </div>
                    <DeleteConfirmation
                      label={`Eliminar pago del ${FormatDate(pay.pay_day)}`}
                      deleteItem={() => handleDelete(pay.id)}
                      message="El pago se quitará del historial de la deuda. Esta acción no se puede deshacer."
                      title="¿Eliminar pago?"
                      itemCategory="PAGO"
                      itemName={`${formatCurrency(safeNumber(pay.pay_value))} · ${FormatDate(pay.pay_day)}`}
                      confirmLabel="Eliminar pago"
                      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border border-[#343034] bg-[#242424] text-[#f87171] transition-colors hover:bg-[#2e2e2e] ${focus}`}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {dialog === 'history' && payments.length === 0 ? (
            <p className="py-8 text-center text-[#b7b0bc]">No hay pagos registrados</p>
          ) : null}
        </DialogContent>
      </Dialog>
    </article>
  )
}
