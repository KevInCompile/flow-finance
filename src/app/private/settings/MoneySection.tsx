'use client'

import { FormEvent, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { CURRENCIES } from './currencies'

const fieldClass = 'h-12 w-full rounded-md border-2 border-white bg-transparent px-3 text-white outline-none [color-scheme:dark]'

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

  if (loading) return <div className="h-64 animate-pulse rounded-xl bg-[#191919]" />

  return (
    <section className="rounded-xl bg-[#191919] p-6 shadow-lg">
      <h2 className="text-lg font-semibold text-purple-500">Dinero</h2>
      <p className="mt-1 text-sm text-gray-400">
        La divisa cambia cómo se muestran los montos. No convierte el historial de una moneda a otra.
      </p>

      <form onSubmit={saveCurrency} className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1 text-sm text-gray-300">
          Divisa
          <select className="selectField" value={currency} onChange={(event) => setCurrency(event.target.value)}>
            {CURRENCIES.map((item) => (
              <option key={item.code} value={item.code} className="text-black">
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <button disabled={savingCurrency} className="h-12 rounded-md bg-palette px-4 font-medium text-black disabled:opacity-60">
          {savingCurrency ? 'Guardando…' : 'Guardar divisa'}
        </button>
      </form>

      <form onSubmit={saveSalary} className="mt-6 grid gap-3 border-t border-zinc-800 pt-6">
        <label className="flex flex-col gap-1 text-sm text-gray-300">
          Salario mensual neto
          <input className={fieldClass} type="number" min="1" step="0.01" value={salary} onChange={(event) => setSalary(event.target.value)} required />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm text-gray-300">
            Fecha de ingreso
            <input className={fieldClass} type="date" value={hireDate} onChange={(event) => setHireDate(event.target.value)} required />
          </label>
          <label className="flex flex-col gap-1 text-sm text-gray-300">
            Frecuencia de pago
            <select className="selectField" value={frequency} onChange={(event) => setFrequency(event.target.value)}>
              <option value="weekly" className="text-black">Semanal</option>
              <option value="biweekly" className="text-black">Quincenal</option>
              <option value="monthly" className="text-black">Mensual</option>
            </select>
          </label>
        </div>
        <div className="flex justify-end">
          <button disabled={savingSalary} className="rounded-md bg-purple-500 px-4 py-2 text-sm text-white disabled:opacity-60">
            {savingSalary ? 'Guardando…' : 'Guardar salario'}
          </button>
        </div>
      </form>
    </section>
  )
}
