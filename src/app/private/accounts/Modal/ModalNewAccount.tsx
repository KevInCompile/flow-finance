'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import createItem from '../actions/createAccount.action'
import { AccountModel } from '../models/account.model'

interface Props {
  setData: React.Dispatch<React.SetStateAction<AccountModel[]>>
}

const fieldClass =
  'h-12 w-full rounded-md border border-input bg-transparent px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'

export default function ModalNewAccount({ setData }: Props) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function createAccount(formData: FormData): Promise<void> {
    setLoading(true)
    try {
      const [error, result] = await createItem(formData)
      if (error || !result?.result) {
        toast.warning('Error al crear la cuenta...')
        return
      }
      setData((prev) => [...prev, result.result])
      setOpen(false)
      toast.success('Cuenta creada!')
    } catch {
      toast.warning('Error al crear la cuenta...')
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
        Nueva cuenta
      </button>

      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-foreground">
            Nueva cuenta
          </DialogTitle>
        </DialogHeader>
        <form action={createAccount} className="space-y-3 py-2 text-foreground">
          <div className="flex flex-col gap-1">
            <label htmlFor="account-name" className="text-sm text-muted-foreground">
              Nombre de cuenta <span className="text-destructive">*</span>
            </label>
            <input
              id="account-name"
              type="text"
              name="name"
              autoComplete="off"
              required
              maxLength={50}
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="account-value" className="text-sm text-muted-foreground">
              Monto <span className="text-destructive">*</span>
            </label>
            <input
              id="account-value"
              type="number"
              name="value"
              step="0.01"
              min="0"
              required
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="account-type" className="text-sm text-muted-foreground">
              Tipo
            </label>
            <select id="account-type" className="selectField" name="type" defaultValue="">
              <option value="" disabled>
                Seleccione un tipo
              </option>
              <option value="main">Principal</option>
              <option value="savings">Ahorros</option>
              <option value="investment">Inversión</option>
              <option value="otra">Otra</option>
            </select>
          </div>
          <div className="flex justify-end pt-2">
            <button
              disabled={loading}
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Crear cuenta
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
