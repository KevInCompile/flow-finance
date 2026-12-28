'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import createItem from '../actions/createAccount.action'
import { AccountModel } from '../models/account.model'
import { dialogClass, dialogTitleClass, fieldClass, labelClass, primaryButton } from '../styles'

interface Props {
  setData: React.Dispatch<React.SetStateAction<AccountModel[]>>
}

export default function ModalNewAccount({ setData }: Props) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function createAccount(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const [error, result] = await createItem(new FormData(e.currentTarget))
    setLoading(false)
    if (error || !result?.result) {
      toast.warning('Error al crear la cuenta...')
      return
    }
    setData((prev) => [...prev, result.result])
    setOpen(false)
    toast.success('Cuenta creada!')
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={primaryButton}>
          Nueva cuenta
        </button>
      </DialogTrigger>

      <DialogContent aria-describedby={undefined} className={dialogClass}>
        <DialogHeader>
          <DialogTitle className={dialogTitleClass}>Nueva cuenta</DialogTitle>
        </DialogHeader>
        <form onSubmit={createAccount} className="space-y-3 text-foreground">
          <div className="flex flex-col gap-1">
            <label htmlFor="account-name" className={labelClass}>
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
            <label htmlFor="account-value" className={labelClass}>
              Monto <span className="text-destructive">*</span>
            </label>
            <input
              id="account-value"
              type="number"
              name="value"
              step="0.01"
              min="0"
              required
              className={`${fieldClass} tabular-nums`}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="account-type" className={labelClass}>
              Tipo
            </label>
            <select id="account-type" className={fieldClass} name="type" defaultValue="">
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
            <button disabled={loading} type="submit" className={primaryButton}>
              Crear cuenta
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
