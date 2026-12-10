'use client'

import Link from 'next/link'
import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { toast } from 'sonner'

type Movement = {
  type?: string
  value: number | string
  categoryname?: string
  description?: string
  type_income?: string
}

export default function AiAdvice({
  transactions,
  monthName,
}: {
  transactions: Movement[]
  monthName: string
}) {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [needsKey, setNeedsKey] = useState(false)

  const ask = async () => {
    const expenses = transactions.filter((item) => item.type === 'expense')
    const incomes = transactions.filter((item) => item.type !== 'expense')
    const sum = (rows: Movement[]) => rows.reduce((total, item) => total + Number(item.value || 0), 0)
    const byCategoryMap = new Map<string, number>()
    expenses.forEach((item) => {
      const name = item.categoryname || 'Sin categoría'
      byCategoryMap.set(name, (byCategoryMap.get(name) || 0) + Number(item.value || 0))
    })
    const byCategory = Array.from(byCategoryMap.entries())
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
    const largest = [...expenses]
      .sort((a, b) => Number(b.value) - Number(a.value))
      .slice(0, 8)
      .map((item) => ({
        description: item.description || item.categoryname || 'Gasto',
        category: item.categoryname || '',
        value: Number(item.value),
      }))

    if (sum(expenses) === 0 && sum(incomes) === 0) {
      return toast.error('Este mes todavía no tiene movimientos')
    }

    setLoading(true)
    setNeedsKey(false)
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currency: localStorage.getItem('userCurrency') || 'COP',
        month: monthName,
        incomeTotal: sum(incomes),
        expenseTotal: sum(expenses),
        byCategory,
        largest,
      }),
    })
    const data = await response.json()
    setLoading(false)
    if (response.status === 409) return setNeedsKey(true)
    if (!response.ok) return toast.error(data.error || 'No se pudo generar el consejo')
    setText(data.message || '')
  }

  return (
    <section className="mt-10 rounded-xl bg-[#191919] p-6 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-purple-500">Consejo de {monthName}</h2>
          <p className="text-sm text-gray-400">Qué está pasando, qué gasto se sale y una acción para esta semana.</p>
        </div>
        <button
          onClick={ask}
          disabled={loading}
          className="rounded-md bg-purple-500 px-4 py-2 text-sm text-white disabled:opacity-60"
        >
          {loading ? 'Pensando…' : text ? 'Volver a pedir' : 'Pedir consejo'}
        </button>
      </div>
      {needsKey && (
        <p className="mt-4 text-sm text-gray-300">
          Para usar la IA, agrega tu clave en{' '}
          <Link href="/private/settings" className="text-purple-400 underline">
            Configuración
          </Link>
          .
        </p>
      )}
      {text && (
        <div className="prose prose-invert prose-sm mt-4 max-w-none text-gray-300">
          <ReactMarkdown>{text}</ReactMarkdown>
        </div>
      )}
    </section>
  )
}
