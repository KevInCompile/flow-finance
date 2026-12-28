import { FormEvent, SetStateAction, useState } from 'react'
import axios from 'axios'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { SavingGoalModel } from '../models/saving-goals.model'
import { Plus } from 'lucide-react'

interface Props {
  setSavingGoals: React.Dispatch<SetStateAction<SavingGoalModel[]>>
}

const INITIAL_STATE = {
  nameGoal: '',
  goal: '',
  moneySaved: '',
}

const fieldClass =
  'h-12 w-full rounded-md border border-input bg-transparent px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'

export default function ModalNewSavingGoal(props: Props) {
  const { setSavingGoals } = props
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState(INITIAL_STATE)

  async function createSavingGoal(body: typeof INITIAL_STATE) {
    setLoading(true)
    try {
      const fetching = await axios.post('/api/saving-goals', body)
      const { data: response } = fetching
      if (response.message) {
        toast.success('Meta de ahorro creada!')
      }
      setSavingGoals((prevState) => [...prevState, response.result])
      setOpen(false)
      setData(INITIAL_STATE)
    } catch (error) {
      toast.error(error as string)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    createSavingGoal(data)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setData({ ...data, [name]: value })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        type="button"
        aria-label="Nueva meta de ahorro"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[38px] items-center gap-2 rounded-[8px] bg-[#dcac0a] px-3 text-[12px] font-semibold text-[#171309] outline-none transition-colors hover:bg-[#e5b81a] focus-visible:ring-2 focus-visible:ring-ring max-lg:min-h-[44px]"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Nueva meta
      </button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-foreground">
            Nueva meta de ahorro
          </DialogTitle>
        </DialogHeader>
        <form id="form" onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="nameGoal" className="text-sm text-muted-foreground">
              Nombre
            </label>
            <input
              id="nameGoal"
              type="text"
              value={data.nameGoal}
              name="nameGoal"
              onChange={handleChange}
              autoComplete="off"
              required
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="goal" className="text-sm text-muted-foreground">
              Meta
            </label>
            <input
              id="goal"
              type="number"
              step="1"
              name="goal"
              value={data.goal}
              onChange={handleChange}
              required
              className={`${fieldClass} tabular-nums`}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="moneySaved" className="text-sm text-muted-foreground">
              Monto actual
            </label>
            <input
              id="moneySaved"
              type="number"
              value={data.moneySaved}
              step="1"
              onChange={handleChange}
              name="moneySaved"
              required
              className={`${fieldClass} tabular-nums`}
            />
          </div>
          <div className="flex justify-end pt-2">
            <button
              disabled={loading}
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? 'Creando...' : 'Crear'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
