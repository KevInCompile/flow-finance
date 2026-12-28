'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import createDebt from '../actions/createDebts.action'

interface Props {
  onCreated?: () => void
}

const fieldClass =
  'h-12 w-full rounded-md border border-input bg-transparent px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'

export default function ModalNewDebt({ onCreated }: Props) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleCreate(formData: FormData): Promise<void> {
    setLoading(true)
    try {
      const [error] = await createDebt(formData)
      if (error) {
        toast.warning('Error al crear la deuda')
        return
      }
      setOpen(false)
      toast.success('Deuda creada')
      onCreated?.()
    } catch {
      toast.error('Error al crear la deuda')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Nueva deuda
      </button>

      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-foreground">
            Nueva deuda
          </DialogTitle>
        </DialogHeader>
        <form action={handleCreate} className="grid grid-cols-1 gap-3 py-2 text-foreground sm:grid-cols-2">
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label htmlFor="debt-description" className="text-sm text-muted-foreground">
              Descripción <span className="text-destructive">*</span>
            </label>
            <input
              id="debt-description"
              type="text"
              name="description"
              autoComplete="off"
              required
              maxLength={50}
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="debt-total" className="text-sm text-muted-foreground">
              Monto total <span className="text-destructive">*</span>
            </label>
            <input
              id="debt-total"
              type="number"
              name="totalamount"
              min="1"
              step="1"
              required
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="debt-installments" className="text-sm text-muted-foreground">
              Cuotas <span className="text-destructive">*</span>
            </label>
            <input
              id="debt-installments"
              type="number"
              name="installments"
              min="1"
              max="600"
              required
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="debt-start" className="text-sm text-muted-foreground">
              Fecha de inicio <span className="text-destructive">*</span>
            </label>
            <input
              id="debt-start"
              type="date"
              name="startdate"
              required
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="debt-interest" className="text-sm text-muted-foreground">
              Interés anual (%)
            </label>
            <input
              id="debt-interest"
              type="number"
              name="interest"
              step="0.01"
              min="0"
              max="1000"
              defaultValue="0"
              className={fieldClass}
            />
          </div>
          <div className="flex justify-end pt-2 sm:col-span-2">
            <button
              disabled={loading}
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Crear deuda
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
