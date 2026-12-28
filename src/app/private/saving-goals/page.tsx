'use client'

import SavingGoalCard from './components/saving-goal-card'
import ModalNewSavingGoal from './modal/modal-new-saving-goal'
import useSavingGoals from './hooks/useSavingGoals'
import SkeletonAccount from '../accounts/loading'
import { formatCurrency } from '../resume/utils/formatPrice'
import PageHeader from '@/app/components/PrivateLayout/PageHeader'
import SectionBar from '@/app/components/PrivateLayout/SectionBar'

export default function SavingGoals() {
  const { data, loading, setData } = useSavingGoals()

  const totalSaved = data.reduce((sum, item) => sum + Number(item.money_saved || 0), 0)
  const combinedGoal = data.reduce((sum, item) => sum + Number(item.goal || 0), 0)

  return (
    <section className="mb-8 flex flex-col gap-[22px]">
      <PageHeader
        title="Metas de ahorro"
        subtitle="Dale un propósito a cada peso que ahorras."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-[12px] border border-[#343034] bg-[#191919] p-4">
          <p className="text-sm text-[#b7b0bc]">Total ahorrado</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-[#dcac0a]">
            {loading ? '—' : formatCurrency(totalSaved)}
          </p>
        </div>
        <div className="rounded-[12px] border border-[#343034] bg-[#191919] p-4">
          <p className="text-sm text-[#b7b0bc]">Meta combinada</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-[#f5f2f6]">
            {loading ? '—' : formatCurrency(combinedGoal)}
          </p>
        </div>
      </div>

      <SectionBar
        title="Tus metas"
        action={<ModalNewSavingGoal setSavingGoals={setData} />}
      />

      {!loading && data.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-8">
          <img src="/mascot/cat-empty.svg" alt="" className="h-56 w-56" />
          <p className="max-w-md text-center text-sm italic text-[#b7b0bc]">
            ¡No has registrado ninguna meta de ahorro aún! Comienza a crear tus objetivos financieros.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {loading ? (
          <SkeletonAccount />
        ) : (
          <SavingGoalCard data={data} setData={setData} />
        )}
      </div>
    </section>
  )
}
