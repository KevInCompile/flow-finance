import { Progress } from '@/components/ui/progress'
import DeleteConfirmation from '@/app/components/DeleteConfirmation/DeleteConfirmation'
import { toast } from 'sonner'
import { formatCurrency } from '../../resume/utils/formatPrice'
import { SavingGoalModel } from '../models/saving-goals.model'
import { deleteSavingGoal } from '../actions/delete.action'
import ModalAddMoneySavingGoal from '../modal/insert-money-saving'
import { Dispatch, SetStateAction } from 'react'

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
    } else {
      toast.error(error)
    }
  }

  if (data.length < 1) return null

  return (
    <>
      {data.map((item) => {
        const saved = Number(item.money_saved || 0)
        const goal = Number(item.goal || 0)
        const percent = goal > 0 ? Math.min(100, Math.round((saved / goal) * 100)) : 0

        return (
          <div
            key={item.id}
            className="rounded-[12px] border border-border bg-card p-5 text-foreground"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate text-lg font-medium text-foreground">{item.name_goal}</h3>
                <span className="mt-1 inline-flex items-center rounded-md bg-secondary px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
                  {percent}%
                </span>
              </div>
              <DeleteConfirmation
                deleteItem={() => handleDelete(item.id)}
                message="¿Deseas eliminar esta meta de ahorro?"
                label={`Eliminar meta ${item.name_goal}`}
              />
            </div>

            <Progress value={percent} className="mb-3 h-2 bg-secondary" />

            <div className="mb-4 flex justify-between text-sm tabular-nums text-muted-foreground">
              <span>{formatCurrency(saved)}</span>
              <span>{formatCurrency(goal)}</span>
            </div>

            <ModalAddMoneySavingGoal
              data={data}
              item={item}
              id={item.id}
              setSaving={setData}
            />
          </div>
        )
      })}
    </>
  )
}
