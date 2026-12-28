'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { CreditCard, DollarSign, PiggyBank } from 'lucide-react'
import { formatCurrency } from '@/app/private/resume/utils/formatPrice'
import {
  fieldClass,
  focusRing,
  labelClass,
  primaryButton,
  secondaryButton,
} from '@/app/private/accounts/styles'
import createPayment from './services/createPayment'

interface Props {
  debtID: number
  monthlyPayment: number
  onSuccess: () => void
  onCancel: () => void
}

const paymentTypes = [
  { value: 'Pago de cuota', icon: CreditCard, description: 'Cuota mensual completa' },
  { value: 'Abono a capital', icon: PiggyBank, description: 'Reduce el capital' },
  { value: 'Pago anticipado', icon: DollarSign, description: 'Varias cuotas adelantadas' },
  { value: 'Abono extra', icon: DollarSign, description: 'Pago adicional' },
]

export default function FormAbono({ debtID, monthlyPayment: rawMonthlyPayment, onSuccess, onCancel }: Props) {
  const monthlyPayment = Math.round(rawMonthlyPayment * 100) / 100
  const [data, setData] = useState({
    paymentType: 'Pago de cuota',
    payValue: monthlyPayment > 0 ? monthlyPayment : 0,
  })
  const [loading, setLoading] = useState(false)
  const isInstallment = data.paymentType === 'Pago de cuota' && monthlyPayment > 0

  const createAbono = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const [error] = await createPayment({
      debtID,
      paymentType: data.paymentType,
      payValue: data.payValue,
    })
    setLoading(false)
    if (error) {
      toast.warning('Error al hacer el abono...')
      return
    }
    toast.success('Abono registrado!')
    onSuccess()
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
                className={`flex min-h-[44px] items-center gap-2 rounded-md border p-3 text-left transition-colors ${focusRing} ${
                  selected
                    ? 'border-brand-bright bg-accent text-accent-foreground'
                    : 'border-border bg-secondary/40 text-foreground hover:bg-secondary'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-medium">{value}</span>
                  <span className={`block text-xs ${selected ? '' : 'text-muted-foreground'}`}>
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
          <div className="rounded-md bg-success-foreground p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-success">Cuota mensual calculada</span>
              <span className="font-semibold tabular-nums text-foreground">
                {formatCurrency(monthlyPayment)}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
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
          <p className="text-sm text-warning">
            El monto es menor a la cuota ({formatCurrency(monthlyPayment)}). Se registrará como abono parcial.
          </p>
        ) : null}
        {isInstallment && data.payValue > monthlyPayment ? (
          <p className="text-sm text-success">El excedente se aplicará como abono a capital.</p>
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
