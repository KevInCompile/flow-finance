'use client'

import SavingGoalCard from './components/saving-goal-card'
import ModalNewSavingGoal from './modal/modal-new-saving-goal'
import useSavingGoals from './hooks/useSavingGoals'
import SkeletonAccount from '../accounts/loading'
import { formatCurrency } from '../resume/utils/formatPrice'

export default function SavingGoals() {
  const { data, loading, setData } = useSavingGoals()

  const totalSaved = data.reduce((sum, item) => sum + Number(item.money_saved || 0), 0)
  const combinedGoal = data.reduce((sum, item) => sum + Number(item.goal || 0), 0)

  return (
    <section className="px-4 pb-8 sm:px-6 lg:px-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-foreground">Metas de ahorro</h1>
        <ModalNewSavingGoal setSavingGoals={setData} />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-[12px] border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total ahorrado</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
            {loading ? '—' : formatCurrency(totalSaved)}
          </p>
        </div>
        <div className="rounded-[12px] border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Meta combinada</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
            {loading ? '—' : formatCurrency(combinedGoal)}
          </p>
        </div>
      </div>

      {!loading && data.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-8">
          <img src="/mascot/cat-empty.svg" alt="" className="h-56 w-56" />
          <p className="max-w-md text-center text-sm italic text-muted-foreground">
            ¡No has registrado ninguna meta de ahorro aún! Comienza a crear tus objetivos financieros.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <SkeletonAccount />
        ) : (
          <SavingGoalCard data={data} setData={setData} />
        )}
      </div>
    </section>
  )
}
