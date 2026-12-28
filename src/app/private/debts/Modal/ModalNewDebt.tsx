'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import {
  dialogClass,
  dialogTitleClass,
  fieldClass,
  labelClass,
  primaryButton,
} from '../../accounts/styles'
import createDebt from '../actions/createDebts.action'

const fields = [
  { name: 'description', label: 'Descripción', type: 'text', required: true, maxLength: 50 },
  { name: 'totalamount', label: 'Monto total', type: 'number', required: true, min: 1, step: 1 },
  { name: 'installments', label: 'Cuotas', type: 'number', required: true, min: 1, max: 600 },
  { name: 'startdate', label: 'Fecha de inicio', type: 'date', required: true },
  { name: 'interest', label: 'Interés anual (%)', type: 'number', min: 0, max: 999.99, step: 0.01 },
]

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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={primaryButton}>
          Nueva deuda
        </button>
      </DialogTrigger>

      <DialogContent aria-describedby={undefined} className={dialogClass}>
        <DialogHeader>
          <DialogTitle className={dialogTitleClass}>Nueva deuda</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 text-foreground sm:grid-cols-2">
          {fields.map(({ label, ...input }) => (
            <div
              key={input.name}
              className={`flex min-w-0 flex-col gap-1 ${input.name === 'description' ? 'sm:col-span-2' : ''}`}
            >
              <label htmlFor={`debt-${input.name}`} className={labelClass}>
                {label} {input.required ? <span className="text-destructive">*</span> : null}
              </label>
              <input
                id={`debt-${input.name}`}
                autoComplete="off"
                className={`${fieldClass} ${input.type === 'number' ? 'tabular-nums' : ''}`}
                {...input}
              />
            </div>
          ))}
          <div className="flex justify-end pt-2 sm:col-span-2">
            <button disabled={loading} type="submit" className={primaryButton}>
              Crear deuda
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
