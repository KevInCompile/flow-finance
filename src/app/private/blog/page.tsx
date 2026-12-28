'use client'

import { useState } from 'react'
import { formatCurrency } from '../resume/utils/formatPrice'

const BUCKETS = [
  {
    pct: 50,
    title: 'Necesidades',
    accent: 'text-success',
    bar: 'bg-success',
    body: 'Gastos esenciales: comida, vivienda, salud, servicios públicos y pago de deudas.',
  },
  {
    pct: 30,
    title: 'Deseos',
    accent: 'text-brand-bright',
    bar: 'bg-brand-bright',
    body: 'Gastos no esenciales: gustos, vacaciones, salidas a comer y entretenimiento.',
  },
  {
    pct: 20,
    title: 'Ahorro',
    accent: 'text-primary',
    bar: 'bg-primary',
    body: 'Ahorro, inversión y fondo de emergencia para imprevistos.',
  },
] as const

export default function Blog() {
  const [salary, setSalary] = useState('')
  const [split, setSplit] = useState<{ fifty: number; thirty: number; twenty: number } | null>(
    null,
  )

  const calculate = () => {
    const amount = Number(salary)
    if (!Number.isFinite(amount) || amount <= 0) {
      setSplit(null)
      return
    }
    setSplit({
      fifty: amount * 0.5,
      thirty: amount * 0.3,
      twenty: amount * 0.2,
    })
  }

  const amounts = split
    ? [split.fifty, split.thirty, split.twenty]
    : [null, null, null]

  return (
    <section className="mx-auto flex max-w-3xl flex-col gap-6 px-4 pb-16 sm:px-5">
      <header className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Blog</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Tip práctico: reparte tu salario neto con la regla 50-30-20.
        </p>
      </header>

      <div className="rounded-[12px] border border-border bg-card p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-foreground">Calculadora 50-30-20</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Ingresa tu salario mensual neto para ver cuánto destinar a cada bloque.
        </p>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm text-muted-foreground">
            Salario mensual neto
            <input
              type="number"
              min="1"
              step="0.01"
              inputMode="decimal"
              value={salary}
              onChange={(event) => setSalary(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') calculate()
              }}
              placeholder="0"
              className="min-h-[44px] w-full rounded-md border-2 border-input bg-transparent px-3 text-foreground tabular-nums outline-none [color-scheme:dark] placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            />
          </label>
          <button
            type="button"
            onClick={calculate}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          >
            Calcular distribución
          </button>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {BUCKETS.map((bucket, index) => (
            <article
              key={bucket.pct}
              className="rounded-[12px] border border-border bg-secondary/40 p-4"
            >
              <div className="flex items-baseline justify-between gap-2">
                <p className={`text-2xl font-semibold tabular-nums ${bucket.accent}`}>
                  {bucket.pct} %
                </p>
                <p className="text-xs font-medium uppercase tracking-wide text-caption-foreground">
                  {bucket.title}
                </p>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className={`h-full ${bucket.bar}`} style={{ width: `${bucket.pct}%` }} />
              </div>
              <p className="mt-3 text-lg font-semibold tabular-nums text-foreground">
                {amounts[index] != null ? formatCurrency(amounts[index] as number) : '—'}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{bucket.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
