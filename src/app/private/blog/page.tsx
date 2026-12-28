'use client'

import { useEffect, useState } from 'react'
import { Calculator, Home, PiggyBank, Sparkles } from 'lucide-react'
import { formatCurrency } from '../resume/utils/formatPrice'
import PageHeader from '@/app/components/PrivateLayout/PageHeader'

const BUCKETS = [
  {
    pct: 50,
    title: 'Necesidades',
    bar: 'bg-[#a855f7]',
    iconBg: 'bg-[#2d2237]',
    iconColor: 'text-[#a855f7]',
    Icon: Home,
    amountKey: 'fifty' as const,
  },
  {
    pct: 30,
    title: 'Deseos',
    bar: 'bg-[#dcac0a]',
    iconBg: 'bg-[#3a3214]',
    iconColor: 'text-[#dcac0a]',
    Icon: Sparkles,
    amountKey: 'thirty' as const,
  },
  {
    pct: 20,
    title: 'Ahorro',
    bar: 'bg-[#4ade80]',
    iconBg: 'bg-[#203428]',
    iconColor: 'text-[#4ade80]',
    Icon: PiggyBank,
    amountKey: 'twenty' as const,
  },
] as const

export default function Blog() {
  const [salary, setSalary] = useState('')
  const [currency, setCurrency] = useState('COP')
  const [split, setSplit] = useState<{ fifty: number; thirty: number; twenty: number } | null>(
    null,
  )

  useEffect(() => {
    try {
      setCurrency(window.localStorage.getItem('userCurrency') || 'COP')
    } catch {
      setCurrency('COP')
    }
  }, [])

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

  return (
    <section className="mb-8 flex flex-col gap-[22px]">
      <PageHeader
        title="Blog"
        subtitle="Herramientas para tomar mejores decisiones con tu dinero."
      />

      <div className="flex flex-col gap-5 lg:flex-row">
        <div className="flex min-w-0 flex-col gap-4 rounded-[12px] border border-[#343034] bg-[#191919] p-5 lg:w-[390px] lg:shrink-0">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#2d2237] text-[#c994ff]">
            <Calculator size={20} aria-hidden="true" />
          </span>
          <h2 className="text-[26px] font-bold leading-tight text-[#c994ff]">
            Calculadora de salario 50-30-20
          </h2>
          <label className="flex flex-col gap-1.5 text-sm text-[#b7b0bc]">
            Salario mensual neto
            <span className="relative block">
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
                className="min-h-11 w-full rounded-[8px] border border-input bg-[#242424] py-2 pl-3 pr-14 text-[#f5f2f6] tabular-nums outline-none [color-scheme:dark] placeholder:text-[#766d7c] focus-visible:ring-2 focus-visible:ring-ring"
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm font-medium text-[#b7b0bc]">
                {currency}
              </span>
            </span>
          </label>
          <button
            type="button"
            onClick={calculate}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-sm font-semibold text-[#161209] transition-colors hover:bg-[#e5b81a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Calcular distribución
          </button>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4 rounded-[12px] border border-[#343034] bg-[#191919] p-5">
          <h2 className="text-[18px] font-semibold text-[#c994ff]">Tu distribución mensual</h2>

          <div className="flex h-[10px] w-full overflow-hidden rounded-full">
            <div className="h-full bg-[#a855f7]" style={{ width: '50%' }} />
            <div className="h-full bg-[#dcac0a]" style={{ width: '30%' }} />
            <div className="h-full bg-[#4ade80]" style={{ width: '20%' }} />
          </div>

          <div className="flex flex-col gap-3">
            {BUCKETS.map((bucket) => {
              const amount = split?.[bucket.amountKey]
              const Icon = bucket.Icon
              return (
                <div
                  key={bucket.pct}
                  className="flex min-w-0 items-center justify-between gap-3 rounded-[10px] bg-[#242424] p-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] ${bucket.iconBg} ${bucket.iconColor}`}
                    >
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold tabular-nums text-[#f5f2f6]">
                        {bucket.pct}%
                      </p>
                      <p className="truncate text-sm text-[#b7b0bc]">{bucket.title}</p>
                    </div>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums text-[#f5f2f6]">
                    {amount != null ? formatCurrency(amount) : '—'}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="rounded-[12px] border border-[#343034] bg-[#191919] p-5">
        <h2 className="text-[18px] font-semibold text-[#c994ff]">Una guía, no una regla fija</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#b7b0bc]">
          El 50-30-20 es un punto de partida. Ajústalo a tu ciudad, deudas y metas. Si tus
          necesidades superan el 50%, reduce deseos o sube ingresos antes de forzar el ahorro.
        </p>
      </div>
    </section>
  )
}
