'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { CreditCard, DollarSign, PiggyBank } from 'lucide-react'
import { formatCurrency } from '@/app/private/resume/utils/formatPrice'
import createPayment from './services/createPayment'

interface Props {
  debtID: number
  monthlyPayment?: number
  onSuccess?: () => void
  onCancel?: () => void
}

const fieldClass =
  'h-12 w-full rounded-md border border-input bg-transparent px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'

const paymentTypes = [
  {
    value: 'Pago de cuota',
    label: 'Pago de cuota',
    icon: CreditCard,
    description: 'Cuota mensual completa',
  },
  {
    value: 'Abono a capital',
    label: 'Abono a capital',
    icon: PiggyBank,
    description: 'Reduce el capital',
  },
  {
    value: 'Pago anticipado',
    label: 'Pago anticipado',
    icon: DollarSign,
    description: 'Varias cuotas adelantadas',
  },
  {
    value: 'Abono extra',
    label: 'Abono extra',
    icon: DollarSign,
    description: 'Pago adicional',
  },
]

export default function FormAbono({
  debtID,
  monthlyPayment = 0,
  onSuccess,
  onCancel,
}: Props) {
  const [data, setData] = useState({
    paymentType: 'Pago de cuota',
    payValue: monthlyPayment > 0 ? monthlyPayment : 0,
  })
  const [loading, setLoading] = useState(false)

  const createAbono = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const [error] = await createPayment({
      debtID,
      paymentType: data.paymentType,
      payValue: data.payValue,
    })
    if (error) {
      toast.warning('Error al hacer el abono...')
    } else {
      toast.success('Abono registrado!')
      onSuccess?.()
    }
    setLoading(false)
  }

  const handlePaymentTypeChange = (type: string) => {
    setData({
      ...data,
      paymentType: type,
      payValue: type === 'Pago de cuota' && monthlyPayment > 0 ? monthlyPayment : data.payValue,
    })
  }

  return (
    <form id={`payment-form-${debtID}`} onSubmit={createAbono} className="space-y-4">
      <div>
        <p className="mb-2 text-sm font-medium text-muted-foreground">Tipo de pago</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {paymentTypes.map((type) => {
            const Icon = type.icon
            const selected = data.paymentType === type.value
            return (
              <button
                key={type.value}
                type="button"
                onClick={() => handlePaymentTypeChange(type.value)}
                className={`min-h-[44px] rounded-md border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  selected
                    ? 'border-brand-bright bg-accent text-accent-foreground'
                    : 'border-border bg-secondary/40 text-muted-foreground hover:border-border hover:text-foreground'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0" />
                  <div>
                    <div className="text-sm font-medium">{type.label}</div>
                    <div className="text-xs opacity-80">{type.description}</div>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <label htmlFor={`pay-value-${debtID}`} className="mb-2 block text-sm font-medium text-muted-foreground">
          Monto del pago
        </label>

        {monthlyPayment > 0 && data.paymentType === 'Pago de cuota' ? (
          <div className="mb-3 rounded-md border border-border bg-success-foreground/40 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-success">Cuota mensual calculada</span>
              <span className="font-semibold tabular-nums text-foreground">
                {formatCurrency(monthlyPayment)}
              </span>
            </div>
          </div>
        ) : null}

        <div className="mb-3 flex flex-wrap gap-2">
          {monthlyPayment > 0 ? (
            <button
              type="button"
              onClick={() => setData({ ...data, payValue: monthlyPayment })}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-md border border-border bg-secondary px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Cuota
            </button>
          ) : null}
          <button
            type="button"
            disabled={monthlyPayment <= 0}
            onClick={() => setData({ ...data, payValue: monthlyPayment * 2 })}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-md border border-border bg-secondary px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary/80 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Doble cuota
          </button>
          <button
            type="button"
            disabled={monthlyPayment <= 0}
            onClick={() => setData({ ...data, payValue: Math.round(monthlyPayment * 0.5) })}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-md border border-border bg-secondary px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary/80 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Mitad
          </button>
        </div>

        <input
          id={`pay-value-${debtID}`}
          type="number"
          name="payValue"
          onChange={(e) => setData({ ...data, payValue: Number(e.target.value) })}
          value={data.payValue}
          autoComplete="off"
          required
          min="1"
          step="0.01"
          className={`${fieldClass} tabular-nums`}
        />

        {data.paymentType === 'Pago de cuota' && monthlyPayment > 0 ? (
          <div className="mt-2">
            {data.payValue < monthlyPayment && data.payValue > 0 ? (
              <p className="text-sm text-warning">
                El monto es menor a la cuota ({formatCurrency(monthlyPayment)}). Se registrará como abono parcial.
              </p>
            ) : data.payValue > monthlyPayment ? (
              <p className="text-sm text-success">
                El excedente se aplicará como abono a capital.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-border bg-secondary px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Cancelar
          </button>
        ) : null}
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {loading ? 'Registrando…' : 'Registrar pago'}
        </button>
      </div>
    </form>
  )
}
