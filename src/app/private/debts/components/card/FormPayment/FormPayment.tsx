'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { CreditCard, DollarSign, PiggyBank } from 'lucide-react'
import { formatCurrency } from '@/app/private/resume/utils/formatPrice'
import createPayment from './services/createPayment'

interface Props {
  debtID: number
  monthlyPayment: number
  onSuccess: () => void
  onCancel: () => void
  onSubmittingChange?: (submitting: boolean) => void
}

const paymentTypes = [
  { value: 'Pago de cuota', icon: CreditCard, description: 'Cuota mensual completa' },
  { value: 'Abono a capital', icon: PiggyBank, description: 'Reduce el capital' },
  { value: 'Pago anticipado', icon: DollarSign, description: 'Varias cuotas adelantadas' },
  { value: 'Abono extra', icon: DollarSign, description: 'Pago adicional' },
]

const fieldClass =
  'min-h-[46px] w-full min-w-0 rounded-[8px] border border-input bg-[#242424] px-3 text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring'
const labelClass = 'text-[13px] font-medium text-[#b7b0bc]'
const focus =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const secondaryButton = `inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] bg-[#242424] px-3 text-sm font-semibold text-[#f5f2f6] transition-colors hover:bg-[#2e2e2e] disabled:cursor-not-allowed disabled:opacity-50 ${focus}`
const primaryButton = `inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] bg-[#dcac0a] px-4 text-sm font-semibold text-[#171309] transition-colors hover:bg-[#e5b81a] disabled:cursor-not-allowed disabled:opacity-70 ${focus}`

export default function FormAbono({
  debtID,
  monthlyPayment: rawMonthlyPayment,
  onSuccess,
  onCancel,
  onSubmittingChange,
}: Props) {
  const monthlyPayment = Math.round(rawMonthlyPayment * 100) / 100
  const [data, setData] = useState({
    paymentType: 'Pago de cuota',
    payValue: monthlyPayment > 0 ? monthlyPayment : 0,
  })
  const [loading, setLoading] = useState(false)
  const isInstallment = data.paymentType === 'Pago de cuota' && monthlyPayment > 0

  const setSubmitting = (next: boolean) => {
    setLoading(next)
    onSubmittingChange?.(next)
  }

  const createAbono = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const [error] = await createPayment({
        debtID,
        paymentType: data.paymentType,
        payValue: data.payValue,
      })
      if (error) {
        toast.warning('Error al hacer el abono...')
        return
      }
      toast.success('Abono registrado!')
      onSuccess()
    } finally {
      setSubmitting(false)
    }
  }

  const handlePaymentTypeChange = (type: string) => {
    setData({
      paymentType: type,
      payValue: type === 'Pago de cuota' && monthlyPayment > 0 ? monthlyPayment : data.payValue,
    })
  }

  const quickAmounts = [
    { label: 'Cuota', value: monthlyPayment },
    { label: 'Doble cuota', value: monthlyPayment * 2 },
    { label: 'Mitad', value: Math.round(monthlyPayment * 0.5) },
  ]

  return (
    <form onSubmit={createAbono} className="space-y-4">
      <fieldset>
        <legend className={`mb-2 ${labelClass}`}>Tipo de pago</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {paymentTypes.map(({ value, icon: Icon, description }) => {
            const selected = data.paymentType === value
            return (
              <button
                key={value}
                type="button"
                aria-pressed={selected}
                onClick={() => handlePaymentTypeChange(value)}
                className={`flex min-h-[44px] items-center gap-2 rounded-[8px] border p-3 text-left transition-colors ${focus} ${
                  selected
                    ? 'border-[#c994ff] bg-[#2d2237] text-[#f5f2f6]'
                    : 'border-input bg-[#242424] text-[#f5f2f6] hover:bg-[#2e2e2e]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-medium">{value}</span>
                  <span className={`block text-xs ${selected ? 'text-[#c994ff]' : 'text-[#b7b0bc]'}`}>
                    {description}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </fieldset>

      <div className="space-y-2">
        <label htmlFor={`pay-value-${debtID}`} className={`block ${labelClass}`}>
          Monto del pago
        </label>

        {isInstallment ? (
          <div className="rounded-[8px] border border-[#392f3b] bg-[#242424] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-[#b7b0bc]">Cuota mensual calculada</span>
              <span className="font-semibold tabular-nums text-[#dcac0a]">
                {formatCurrency(monthlyPayment)}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#b7b0bc]">
              Este monto incluye capital + intereses de la cuota actual
            </p>
          </div>
        ) : null}

        <input
          id={`pay-value-${debtID}`}
          type="number"
          name="payValue"
          onChange={(e) => setData({ ...data, payValue: Number(e.target.value) })}
          value={data.payValue}
          autoComplete="off"
          required
          min="0.01"
          step="any"
          className={`${fieldClass} tabular-nums`}
        />

        {monthlyPayment > 0 ? (
          <div className="flex flex-wrap gap-2">
            {quickAmounts.map(({ label, value }) => (
              <button
                key={label}
                type="button"
                onClick={() => setData({ ...data, payValue: value })}
                className={`${secondaryButton} flex-1 whitespace-nowrap`}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}

        {isInstallment && data.payValue > 0 && data.payValue < monthlyPayment ? (
          <p className="text-sm text-[#facc15]">
            El monto es menor a la cuota ({formatCurrency(monthlyPayment)}). Se registrará como abono parcial.
          </p>
        ) : null}
        {isInstallment && data.payValue > monthlyPayment ? (
          <p className="text-sm text-[#4ade80]">El excedente se aplicará como abono a capital.</p>
        ) : null}
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} className={secondaryButton}>
          Cancelar
        </button>
        <button type="submit" disabled={loading} className={primaryButton}>
          {loading ? 'Registrando…' : 'Registrar pago'}
        </button>
      </div>
    </form>
  )
}
