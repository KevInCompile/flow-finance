'use client'

import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'sonner'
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
    <section className="mt-10 rounded-[12px] border border-border bg-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-xl">
          <h2 className="text-lg font-semibold text-foreground">Consejo de {monthName}</h2>
          {!needsKey && !text && !loading && (
            <p className="mt-1 text-sm text-muted-foreground">
              Qué está pasando, qué gasto se sale y una acción para esta semana.
            </p>
          )}
          {needsKey && (
            <p className="mt-1 text-sm text-muted-foreground">
              Para usar la IA necesitas configurar tu clave de proveedor.
            </p>
          )}
          {text && !needsKey && (
            <p className="mt-1 text-sm text-muted-foreground">
              Análisis generado a partir de tus movimientos del mes.
            </p>
          )}
        </div>

        {needsKey ? (
          <Link
            href="/private/settings"
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Ir a Configuración
          </Link>
        ) : (
          <button
            onClick={ask}
            disabled={loading}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Pensando…' : text ? 'Volver a pedir' : 'Pedir consejo'}
          </button>
        )}
      </div>

      {needsKey && (
        <p className="mt-4 text-sm text-muted-foreground">
          Agrega tu clave en{' '}
          <Link href="/private/settings" className="font-medium text-primary underline underline-offset-4">
            Configuración
          </Link>
          {' '}para generar consejos personalizados.
        </p>
      )}

      <div className="mt-4">
        <AIResponse content={text} loading={loading} />
      </div>
    </section>
  )
}
