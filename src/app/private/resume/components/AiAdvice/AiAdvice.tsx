'use client'

import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'sonner'
import { Sparkles } from 'lucide-react'
import AIResponse from '../AiResponse/AiResponse'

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
  isCustomPeriod = false,
}: {
  transactions: Movement[]
  monthName: string
  isCustomPeriod?: boolean
}) {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [needsKey, setNeedsKey] = useState(false)

  const ask = async () => {
    const expenses = transactions.filter((item) => item.type === 'expense')
    const incomes = transactions.filter((item) => item.type !== 'expense')
    const sum = (rows: Movement[]) =>
      rows.reduce((total, item) => total + Number(item.value || 0), 0)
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
      return toast.error(
        isCustomPeriod
          ? 'Este periodo todavía no tiene movimientos'
          : 'Este mes todavía no tiene movimientos',
      )
    }

    setLoading(true)
    setNeedsKey(false)
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currency: localStorage.getItem('userCurrency') || 'COP',
        month: monthName,
        isCustomPeriod,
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
    <section className="flex min-w-0 flex-col gap-3 rounded-[12px] border border-[#343034] bg-[#191919] p-[20px]">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 shrink-0 text-[#c58bff]" aria-hidden="true" />
        <h2 className="bg-gradient-to-r from-[#c58bff] via-[#f5a5cf] to-[#a2baff] bg-clip-text text-[16px] font-semibold text-transparent">
          {isCustomPeriod ? 'Consejo del periodo' : `Consejo de ${monthName}`}
        </h2>
      </div>

      {!needsKey && !text && !loading && (
        <p className="text-[13px] text-[#b7b0bc]">
          Qué está pasando, qué gasto se sale y una acción para esta semana.
        </p>
      )}
      {needsKey && (
        <p className="text-[13px] text-[#b7b0bc]">
          Para usar la IA necesitas configurar tu clave de proveedor. Agrega tu clave en{' '}
          <Link
            href="/private/settings"
            className="font-medium text-[#d3a5ff] underline underline-offset-4"
          >
            Configuración
          </Link>
          .
        </p>
      )}

      {needsKey ? (
        <Link
          href="/private/settings"
          className="inline-flex min-h-[44px] w-fit items-center justify-center rounded-[8px] border border-[#c58bff] bg-[#242424] px-4 text-[13px] font-medium text-[#f5f2f6] transition-colors hover:bg-[#2e2e2e] lg:min-h-[36px]"
        >
          Ir a Configuración
        </Link>
      ) : (
        <button
          type="button"
          onClick={ask}
          disabled={loading}
          className="inline-flex min-h-[44px] w-fit items-center justify-center rounded-[8px] border border-[#c58bff] bg-[#242424] px-4 text-[13px] font-medium text-[#f5f2f6] transition-colors hover:bg-[#2e2e2e] disabled:cursor-not-allowed disabled:opacity-60 lg:min-h-[36px]"
        >
          {loading ? 'Pensando…' : text ? 'Volver a pedir' : 'Pedir consejo'}
        </button>
      )}

      {(text || loading) && !needsKey && (
        <div className="min-w-0 rounded-[8px] bg-[#242424] p-3">
          <p className="mb-2 bg-gradient-to-r from-[#c58bff] via-[#f5a5cf] to-[#a2baff] bg-clip-text text-[12px] font-semibold text-transparent">
            Una acción para esta semana
          </p>
          <AIResponse content={text} loading={loading} />
        </div>
      )}
    </section>
  )
}
