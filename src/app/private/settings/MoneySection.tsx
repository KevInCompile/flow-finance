'use client'

import { FormEvent, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { CURRENCIES } from './currencies'

const fieldClass =
  'min-h-11 w-full min-w-0 max-w-full rounded-[8px] border border-input bg-[#242424] px-3 text-[#f5f2f6] outline-none [color-scheme:dark] focus-visible:ring-2 focus-visible:ring-ring'
const dateClass =
  'native-date h-11 w-full min-w-0 max-w-full rounded-[8px] border border-input bg-[#242424] px-3 text-[#f5f2f6] outline-none [color-scheme:dark] focus-visible:ring-2 focus-visible:ring-ring'

export default function MoneySection() {
  const [currency, setCurrency] = useState('COP')
  const [salary, setSalary] = useState('')
  const [hireDate, setHireDate] = useState('')
  const [frequency, setFrequency] = useState('monthly')
  const [loading, setLoading] = useState(true)
  const [savingCurrency, setSavingCurrency] = useState(false)
  const [savingSalary, setSavingSalary] = useState(false)

  useEffect(() => {
    const load = async () => {
      const [currencyResponse, salaryResponse] = await Promise.all([
        fetch('/api/get-user'),
        fetch('/api/salary'),
      ])
      const currencyData = await currencyResponse.json()
      const salaryData = await salaryResponse.json()
      if (currencyResponse.ok && currencyData.result) setCurrency(currencyData.result)
      const row = salaryData.result
      if (salaryResponse.ok && row) {
        setSalary(String(Number(row.salary_net_monthly)))
        setHireDate(String(row.hire_date).slice(0, 10))
        setFrequency(row.pay_frequency || 'monthly')
      }
      setLoading(false)
    }
    load()
  }, [])

  const saveCurrency = async (event: FormEvent) => {
    event.preventDefault()
    setSavingCurrency(true)
    const response = await fetch('/api/get-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currency }),
    })
    const data = await response.json()
    setSavingCurrency(false)
    if (!response.ok) return toast.error('No se pudo guardar la divisa')
    localStorage.setItem('userCurrency', currency)
    window.dispatchEvent(new Event('currency-changed'))
    toast.success(data.message || 'Divisa actualizada')
  }

  const saveSalary = async (event: FormEvent) => {
    event.preventDefault()
    setSavingSalary(true)
    const response = await fetch('/api/salary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        salary_net_monthly: Number(salary),
        hire_date: hireDate,
        pay_frequency: frequency,
      }),
    })
    setSavingSalary(false)
    if (!response.ok) return toast.error('Revisa el salario y la fecha')
    toast.success('Salario guardado')
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-[12px] border border-[#343034] bg-[#191919]" />
  }

  return (
    <section className="rounded-[12px] border border-[#343034] bg-[#191919] p-6">
      <h2 className="text-[18px] font-semibold text-[#c994ff]">Dinero</h2>
      <p className="mt-1 text-sm text-[#b7b0bc]">
        La divisa cambia cómo se muestran los montos. No convierte el historial de una moneda a
        otra.
      </p>

      <form onSubmit={saveCurrency} className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm text-[#b7b0bc]">
          Divisa
          <select
            className="selectField h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            value={currency}
            onChange={(event) => setCurrency(event.target.value)}
          >
            {CURRENCIES.map((item) => (
              <option key={item.code} value={item.code} className="bg-[#191919] text-[#f5f2f6]">
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <button
          disabled={savingCurrency}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-sm font-semibold text-[#161209] transition-colors hover:bg-[#e5b81a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
        >
          {savingCurrency ? 'Guardando…' : 'Guardar divisa'}
        </button>
      </form>

      <form
        onSubmit={saveSalary}
        className="mt-6 grid gap-3 border-t border-[#343034] pt-6"
      >
        <label className="flex flex-col gap-1.5 text-sm text-[#b7b0bc]">
          Salario mensual neto
          <input
            className={`${fieldClass} tabular-nums`}
            type="number"
            min="1"
            step="0.01"
            value={salary}
            onChange={(event) => setSalary(event.target.value)}
            required
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-1.5 text-sm text-[#b7b0bc]">
            Fecha de ingreso
            <input
              className={dateClass}
              type="date"
              value={hireDate}
              onChange={(event) => setHireDate(event.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-[#b7b0bc]">
            Frecuencia de pago
            <select
              className="selectField h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={frequency}
              onChange={(event) => setFrequency(event.target.value)}
            >
              <option value="weekly" className="bg-[#191919] text-[#f5f2f6]">
                Semanal
              </option>
              <option value="biweekly" className="bg-[#191919] text-[#f5f2f6]">
                Quincenal
              </option>
              <option value="monthly" className="bg-[#191919] text-[#f5f2f6]">
                Mensual
              </option>
            </select>
          </label>
        </div>
        <div className="flex justify-end">
          <button
            disabled={savingSalary}
            className="inline-flex min-h-11 items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-sm font-semibold text-[#161209] transition-colors hover:bg-[#e5b81a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            {savingSalary ? 'Guardando…' : 'Guardar salario'}
          </button>
        </div>
      </form>
    </section>
  )
}
