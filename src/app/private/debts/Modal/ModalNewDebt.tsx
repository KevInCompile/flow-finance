'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import createDebt from '../actions/createDebts.action'

const fields = [
  { name: 'description', label: 'Descripción', type: 'text', required: true, maxLength: 50 },
  { name: 'totalamount', label: 'Monto total', type: 'number', required: true, min: 1, step: 1 },
  { name: 'installments', label: 'Cuotas', type: 'number', required: true, min: 1, max: 600 },
  { name: 'startdate', label: 'Fecha de inicio', type: 'date', required: true },
  { name: 'interest', label: 'Interés anual (%)', type: 'number', min: 0, max: 999.99, step: 0.01 },
]

const fieldClass =
  'min-h-[46px] w-full min-w-0 rounded-[8px] border border-[#423943] bg-[#242424] px-3 text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'
const labelClass = 'text-[13px] font-medium text-[#b7b0bc]'
const focus =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export default function ModalNewDebt({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const [error] = await createDebt(new FormData(e.currentTarget))
    setLoading(false)
    if (error) {
      toast.warning('Error al crear la deuda')
      return
    }
    setOpen(false)
    toast.success('Deuda creada')
    onCreated()
  }

  const handleOpenChange = (next: boolean) => {
    if (loading) return
    setOpen(next)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button
          type="button"
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-[8px] bg-[#dcac0a] px-[12px] text-[12px] font-semibold text-[#171309] transition-colors hover:bg-[#e5b81a] lg:min-h-[38px] ${focus}`}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nueva deuda
        </button>
      </DialogTrigger>

      <DialogContent
        aria-describedby={undefined}
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        className="grid-cols-[minmax(0,1fr)] gap-3 rounded-[12px] border border-[#39343b] bg-[#191919] p-[20px] [&>button:last-child]:right-2 [&>button:last-child]:top-2 [&>button:last-child]:flex [&>button:last-child]:h-11 [&>button:last-child]:w-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:rounded-md [&>button:last-child]:text-[#f5f2f6] [&>button:last-child]:opacity-100"
      >
        <DialogHeader>
          <DialogTitle className="pr-10 text-left text-[24px] font-bold text-[#f5f2f6]">
            Crear nueva deuda
          </DialogTitle>
        </DialogHeader>
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-3 text-[#f5f2f6] sm:grid-cols-2"
        >
          {fields.map(({ label, ...input }) => (
            <div
              key={input.name}
              className={`flex min-w-0 flex-col gap-1 ${input.name === 'description' ? 'sm:col-span-2' : ''}`}
            >
              <label htmlFor={`debt-${input.name}`} className={labelClass}>
                {label} {input.required ? <span className="text-[#f87171]">*</span> : null}
              </label>
              <input
                id={`debt-${input.name}`}
                autoComplete="off"
                className={`${fieldClass} ${input.type === 'number' ? 'tabular-nums' : ''}`}
                {...input}
              />
            </div>
          ))}
          <div className="flex flex-col-reverse gap-2 pt-2 sm:col-span-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleOpenChange(false)}
              className={`inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-4 text-sm font-semibold text-[#f5f2f6] transition-colors hover:bg-[#2e2e2e] disabled:opacity-70 ${focus}`}
            >
              Cancelar
            </button>
            <button
              disabled={loading}
              type="submit"
              className={`inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-sm font-semibold text-[#171309] transition-colors hover:bg-[#e5b81a] disabled:cursor-not-allowed disabled:opacity-70 ${focus}`}
            >
              Crear deuda
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
