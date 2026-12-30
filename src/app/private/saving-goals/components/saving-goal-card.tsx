import DeleteConfirmation from '@/app/components/DeleteConfirmation/DeleteConfirmation'
import { toast } from 'sonner'
import { formatCurrency } from '../../resume/utils/formatPrice'
import { SavingGoalModel } from '../models/saving-goals.model'
import { deleteSavingGoal } from '../actions/delete.action'
import ModalAddMoneySavingGoal from '../modal/insert-money-saving'
import { Dispatch, SetStateAction } from 'react'
import { Target } from 'lucide-react'

const deleteButtonClass =
  'inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-[8px] bg-[#242424] px-[10px] text-[#f87171] outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring max-lg:min-h-[44px] max-lg:min-w-[44px]'

export default function SavingGoalCard({
  data,
  setData,
}: {
  data: SavingGoalModel[]
  setData: Dispatch<SetStateAction<SavingGoalModel[]>>
}) {
  const handleDelete = async (id: number) => {
    const [error, message] = await deleteSavingGoal(id)
    if (message) {
      toast.success(message)
      setData(data.filter((item) => item.id !== id))
      return
    }
    toast.error(error)
    return false
  }

  if (data.length < 1) return null

  return (
    <>
      {data.map((item) => {
        const saved = Number(item.money_saved || 0)
        const goal = Number(item.goal || 0)
        const percent = goal > 0 ? Math.min(100, Math.round((saved / goal) * 100)) : 0

        return (
          <article
            key={item.id}
            className="flex min-w-0 flex-col gap-4 rounded-[12px] border border-[#343034] bg-[#191919] p-5 text-[#f5f2f6]"
          >
            <div className="flex min-w-0 items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#2d2237] text-[#c994ff]">
                  <Target size={18} aria-hidden="true" />
                </span>
                <h3 className="break-words text-[16px] font-semibold leading-snug text-[#f5f2f6] [overflow-wrap:anywhere]">
                  {item.name_goal}
                </h3>
              </div>
              <span className="inline-flex shrink-0 items-center rounded-[8px] bg-[#2d2237] px-2.5 py-1 text-xs font-semibold tabular-nums text-[#c994ff]">
                {percent}%
              </span>
            </div>

            <div className="min-w-0">
              <p className="text-[34px] font-bold leading-none tabular-nums text-[#dcac0a]">
                {formatCurrency(saved)}
              </p>
              <p className="mt-1 text-sm tabular-nums text-[#b7b0bc]">
                de {formatCurrency(goal)}
              </p>
              <div className="mt-3 h-[8px] w-full overflow-hidden rounded-full bg-[#383039]">
                <div
                  className="h-full rounded-full bg-[#c994ff]"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>

            <div className="h-px w-full bg-[#343034]" />

            <div className="flex items-center justify-between gap-3">
              <ModalAddMoneySavingGoal
                data={data}
                item={item}
                id={item.id}
                setSaving={setData}
              />
              <DeleteConfirmation
                deleteItem={() => handleDelete(item.id)}
                title="¿Eliminar meta de ahorro?"
                itemCategory="META DE AHORRO"
                itemName={item.name_goal}
                message="La meta dejará de aparecer en tu lista de metas. Esta acción no se puede deshacer."
                confirmLabel="Eliminar meta de ahorro"
                label={`Eliminar meta ${item.name_goal}`}
                className={deleteButtonClass}
              />
            </div>
          </article>
        )
      })}
    </>
  )
}
