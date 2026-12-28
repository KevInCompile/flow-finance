'use client'

import { Progress } from '@/components/ui/progress'
import useSavingGoals from '../hooks/useSavingGoals'
import { formatCurrency } from '../../resume/utils/formatPrice'
import Link from 'next/link'

export default function VisualizerSavingGoals() {
  const { data, loading } = useSavingGoals()

  if (loading || data.length < 1) return null

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-foreground md:text-xl">Metas de ahorro</h3>
        <Link
          href="/private/saving-goals"
          className="text-sm font-medium text-primary transition-colors hover:text-primary/90"
        >
          Ver todas ↗
        </Link>
      </div>
      <div className="rounded-[12px] border border-border bg-card p-4">
        <div className="space-y-4">
          {data.slice(0, 3).map((goal) => (
            <div key={goal.id}>
              <div className="mb-1 flex items-center justify-between gap-2">
                <h4 className="truncate text-sm font-medium text-foreground">{goal.name_goal}</h4>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  {Math.min(100, Math.round((+goal.money_saved / +goal.goal) * 100))}%
                </span>
              </div>
              <Progress value={(+goal.money_saved / +goal.goal) * 100} className="h-2 bg-secondary" />
              <p className="pt-1 text-xs tabular-nums text-muted-foreground">
                {formatCurrency(+goal.money_saved)} de {formatCurrency(+goal.goal)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
