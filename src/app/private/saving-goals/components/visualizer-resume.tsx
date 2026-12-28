'use client'

import useSavingGoals from '../hooks/useSavingGoals'
import { formatCurrency } from '../../resume/utils/formatPrice'
import Link from 'next/link'

const BAR_COLORS = ['#dcac0a', '#a855f7']

export default function VisualizerSavingGoals() {
  const { data, loading } = useSavingGoals()

  if (loading || data.length < 1) return null

  return (
    <div className="flex flex-col gap-[14px] rounded-[12px] border border-[#343034] bg-[#1f1d1d] p-[20px]">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[17px] font-semibold text-[#d3a5ff]">Metas de ahorro</h3>
        <Link
          href="/private/saving-goals"
          className="inline-flex min-h-[44px] items-center px-1 text-[12px] font-medium text-[#d3a5ff] transition-colors hover:text-[#e2c2ff] lg:min-h-0"
        >
          Ver todas ↗
        </Link>
      </div>

      <div className="flex flex-col">
        {data.slice(0, 3).map((goal, index) => {
          const saved = +goal.money_saved || 0
          const target = +goal.goal || 0
          const pct = target > 0 ? Math.min(100, (saved / target) * 100) : 0
          const barColor = BAR_COLORS[index % BAR_COLORS.length]

          return (
            <div
              key={goal.id}
              className={
                index < Math.min(3, data.length) - 1
                  ? 'border-b border-[#343034] pb-[14px] pt-[14px] first:pt-0'
                  : 'pt-[14px] first:pt-0'
              }
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <h4 className="truncate text-[13px] font-medium text-[#f5f2f6]">
                  {goal.name_goal}
                </h4>
                <span className="shrink-0 text-[11px] tabular-nums text-[#b7b0bc]">
                  {Math.round(pct)}%
                </span>
              </div>
              <div className="h-[6px] w-full overflow-hidden rounded-[4px] bg-[#383039]">
                <div
                  className="h-full rounded-[4px] transition-all"
                  style={{ width: `${pct}%`, backgroundColor: barColor }}
                />
              </div>
              <p className="pt-1 text-[11px] tabular-nums text-[#b7b0bc]">
                {formatCurrency(saved)} de {formatCurrency(target)}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
