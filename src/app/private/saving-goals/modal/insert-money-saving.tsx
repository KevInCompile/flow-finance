import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import useAccounts from '../../accounts/hooks/useAccounts'
import { moneySavingAction } from '../actions/add-money-saving.action'
import { Dispatch, FormEvent, SetStateAction, useState } from 'react'
import { toast } from 'sonner'
import { SavingGoalModel } from '../models/saving-goals.model'
import { Plus } from 'lucide-react'

interface Props {
  id: number
  setSaving: Dispatch<SetStateAction<SavingGoalModel[]>>
  data: SavingGoalModel[]
  item: SavingGoalModel
}

const fieldClass =
  'h-12 w-full rounded-md border border-input bg-transparent px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'

export default function ModalAddMoneySavingGoal(props: Props) {
  const { id, setSaving, data: savingGoals, item } = props
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    amount: '',
    accountId: '',
  })
  const { data: accounts } = useAccounts()

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setForm({ ...form, [name]: value })
  }

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault()
    if (form.accountId === '' || form.amount === '') {
      return toast.info('Todos los campos son obligatorios')
    }

    const [error, message] = await moneySavingAction({
      ...form,
      savingGoalId: id,
    })

    if (message) {
      const nextAmount = Number(item.money_saved || 0) + Number(form.amount)
      setSaving(
        savingGoals.map((goal) =>
          goal.id === id
            ? { ...goal, money_saved: String(nextAmount) }
            : goal
        )
      )
      toast.success(message)
      setForm({ amount: '', accountId: '' })
      setOpen(false)
    } else {
      toast.error(String(error ?? 'Error al agregar dinero'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-[8px] px-2 text-sm font-medium text-[#c994ff] outline-none transition-colors hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Agregar dinero
      </button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-foreground">
            Agregar a {item.name_goal}
          </DialogTitle>
          <DialogDescription>
            Elige una cuenta e ingresa el monto a sumar a esta meta.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleUpdate} className="space-y-4">
          <div className="flex flex-col gap-1">
            <label htmlFor={`account-${id}`} className="text-sm text-muted-foreground">
              Cuenta
            </label>
            <select
              id={`account-${id}`}
              name="accountId"
              value={form.accountId}
              className="selectField min-h-[44px]"
              onChange={handleChange}
              required
            >
              <option value="" disabled>
                Seleccionar cuenta
              </option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={`amount-${id}`} className="text-sm text-muted-foreground">
              Monto
            </label>
            <input
              id={`amount-${id}`}
              value={form.amount}
              type="number"
              name="amount"
              step="0.01"
              className={`${fieldClass} tabular-nums`}
              placeholder="0.00"
              onChange={handleChange}
              required
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Agregar dinero
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
