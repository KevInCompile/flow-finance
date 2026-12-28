import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import axios from 'axios'
import { Dispatch, SetStateAction, useState } from 'react'
import { toast } from 'sonner'

const fieldClass =
  'h-12 w-full rounded-md border border-input bg-transparent px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'

export default function RegisterSalaryModal({ setRefetching }: { setRefetching: Dispatch<SetStateAction<boolean>> }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const salary_net_monthly = Number(formData.get('salary_net_monthly'))
    const hire_date = new Date(formData.get('hire_date') as string)
    const pay_frequency = formData.get('pay_frequency') as string
    try {
      setLoading(true)
      const response = await axios.post('/api/salary', { salary_net_monthly, hire_date, pay_frequency })
      const result = response.data
      if (result) {
        setRefetching(true)
      }
      setOpen(false)
      toast.success('Salary registered successfully!')
    } catch (error) {
      throw new Error(error as string)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        onClick={() => setOpen(!open)}
        className="inline-flex min-h-[44px] items-center rounded-md border border-border bg-secondary px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary/80"
      >
        Ingresa tu salario
      </button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-foreground">Registrar salario</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm text-muted-foreground" htmlFor="salary_net_monthly">
              Salario mensual neto
            </label>
            <input
              id="salary_net_monthly"
              name="salary_net_monthly"
              type="number"
              required
              className={fieldClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground" htmlFor="hire_date">
              Fecha de ingreso
            </label>
            <input id="hire_date" name="hire_date" type="date" required className={fieldClass} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground" htmlFor="pay_frequency">
              Frecuencia de pago
            </label>
            <select id="pay_frequency" name="pay_frequency" className="selectField">
              <option value="weekly">Semanal</option>
              <option value="biweekly">Quincenal</option>
              <option value="monthly">Mensual</option>
            </select>
          </div>
          <div className="flex justify-end">
            <button
              disabled={loading}
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? 'Creando...' : 'Registrar'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
