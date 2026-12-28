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
  'min-h-[46px] w-full min-w-0 max-w-full rounded-[8px] border border-input bg-[#242424] px-3 text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'
const dateClass =
  'native-date h-[46px] w-full min-w-0 max-w-full rounded-[8px] border border-input bg-[#242424] px-3 text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'
const selectClass =
  'native-select h-[46px] w-full min-w-0 max-w-full rounded-[8px] border border-input bg-[#242424] px-3 pr-10 leading-normal text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'

const dialogContentClass =
  'grid-cols-[minmax(0,1fr)] gap-3 rounded-[12px] border border-[#39343b] bg-[#191919] p-[20px] [&>button:last-child]:right-2 [&>button:last-child]:top-2 [&>button:last-child]:flex [&>button:last-child]:h-11 [&>button:last-child]:w-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:rounded-md [&>button:last-child]:text-[#f5f2f6] [&>button:last-child]:opacity-100'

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
        type="button"
        onClick={() => setOpen(!open)}
        className="inline-flex min-h-[44px] items-center rounded-[8px] border border-input bg-[#242424] px-4 text-[13px] font-medium text-[#f5f2f6] transition-colors hover:bg-[#2e2e2e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Ingresa tu salario
      </button>
      <DialogContent className={dialogContentClass}>
        <DialogHeader>
          <DialogTitle className="pr-10 text-left text-[20px] font-semibold text-[#f5f2f6]">
            Registrar salario
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-[13px] font-medium text-[#b7b0bc]" htmlFor="salary_net_monthly">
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
          <div className="min-w-0">
            <label className="mb-1 block text-[13px] font-medium text-[#b7b0bc]" htmlFor="hire_date">
              Fecha de ingreso
            </label>
            <input id="hire_date" name="hire_date" type="date" required className={dateClass} />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium text-[#b7b0bc]" htmlFor="pay_frequency">
              Frecuencia de pago
            </label>
            <select id="pay_frequency" name="pay_frequency" className={selectClass}>
              <option value="weekly">Semanal</option>
              <option value="biweekly">Quincenal</option>
              <option value="monthly">Mensual</option>
            </select>
          </div>
          <div className="flex justify-end">
            <button
              disabled={loading}
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-[14px] font-semibold text-[#191919] transition-colors hover:bg-[#e6b820] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? 'Creando...' : 'Registrar'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
