'use client'

import { useState } from 'react'
import { updateUserCurrency } from '../resume/actions/updateUser.actions'
import { useParams } from 'next/navigation'
import { toast } from 'sonner'
import Button from '@/app/components/Button/Button'
import { CURRENCIES } from '../settings/currencies'

export default function ChooseCurrency({
  setDataSaved,
}: {
  setDataSaved: (p: boolean) => void
}) {
  const [currency, setCurrency] = useState('')
  const [loading, setLoading] = useState(false)
  const { user } = useParams()

  const handleCurrencySelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCurrency(e.target.value)
  }

  const handleSubmit = async (e: React.ChangeEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!currency) {
      toast.error('Selecciona una divisa')
      return
    }
    setLoading(true)
    try {
      const [error, result] = await updateUserCurrency(user as string, currency)
      if (error) {
        toast.error(error)
      } else {
        try {
          localStorage.setItem('userCurrency', currency)
          window.dispatchEvent(new Event('currency-changed'))
        } catch {
        }
        toast.success(result)
        setDataSaved(true)
      }
    } catch (e) {
      toast.error(e as string)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-[70vh] w-full items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md rounded-[12px] border border-border bg-card p-6 sm:p-8">
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-caption-foreground">
          CONFIGURACIÓN INICIAL
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          Elige tu divisa
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Se usará para mostrar montos en todo el panel. Podrás cambiarla después
          en ajustes.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <label htmlFor="currency" className="sr-only">
            Divisa
          </label>
          <select
            className="selectField min-h-[44px] w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            value={currency}
            id="currency"
            onChange={handleCurrencySelect}
            required
          >
            <option value="" disabled>
              Selecciona una divisa
            </option>
            {CURRENCIES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </select>
          <Button
            isLoading={loading}
            className="min-h-[44px] rounded-[8px] bg-primary px-6 text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            type="submit"
            text="Guardar"
          />
        </form>
      </div>
    </div>
  )
}
