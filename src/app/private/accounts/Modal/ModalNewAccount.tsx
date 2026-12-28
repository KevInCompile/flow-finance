'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import createItem from '../actions/createAccount.action'
import { AccountModel } from '../models/account.model'

interface Props {
  setData: React.Dispatch<React.SetStateAction<AccountModel[]>>
}

const fieldClass =
  'min-h-[46px] w-full min-w-0 rounded-[8px] border border-[#423943] bg-[#242424] px-3 text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring'
const labelClass = 'text-[13px] font-medium text-[#b7b0bc]'
const focus =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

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
        <button
          type="button"
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-[8px] bg-[#dcac0a] px-[12px] text-[12px] font-semibold text-[#171309] transition-colors hover:bg-[#e5b81a] lg:min-h-[38px] ${focus}`}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nueva cuenta
        </button>
      </DialogTrigger>

      <DialogContent
        aria-describedby={undefined}
        className="grid-cols-[minmax(0,1fr)] gap-3 rounded-[12px] border border-[#39343b] bg-[#191919] p-[20px] [&>button:last-child]:right-2 [&>button:last-child]:top-2 [&>button:last-child]:flex [&>button:last-child]:h-11 [&>button:last-child]:w-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:rounded-md [&>button:last-child]:text-[#f5f2f6] [&>button:last-child]:opacity-100"
      >
        <DialogHeader className="space-y-1 text-left">
          <DialogTitle className="pr-10 text-left text-[24px] font-bold text-[#f5f2f6]">
            Nueva cuenta
          </DialogTitle>
          <p className="text-[14px] text-[#b7b0bc]">Agrega un lugar donde guardas tu dinero.</p>
        </DialogHeader>
        <form onSubmit={createAccount} className="space-y-3 text-[#f5f2f6]">
          <div className="flex flex-col gap-1">
            <label htmlFor="account-name" className={labelClass}>
              Nombre de cuenta <span className="text-[#f87171]">*</span>
            </label>
            <input
              id="account-name"
              type="text"
              name="name"
              autoComplete="off"
              required
              maxLength={50}
              placeholder="Ej. Bancolombia"
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="account-value" className={labelClass}>
              Monto <span className="text-[#f87171]">*</span>
            </label>
            <input
              id="account-value"
              type="number"
              name="value"
              step="0.01"
              min="0"
              required
              placeholder="$ 0"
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
            <p className="text-[12px] text-[#b7b0bc]">
              Tipos: Principal, Ahorros, Inversión y Otra.
            </p>
          </div>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={`inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-4 text-sm font-semibold text-[#f5f2f6] transition-colors hover:bg-[#2e2e2e] ${focus}`}
            >
              Cancelar
            </button>
            <button
              disabled={loading}
              type="submit"
              className={`inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-sm font-semibold text-[#171309] transition-colors hover:bg-[#e5b81a] disabled:cursor-not-allowed disabled:opacity-70 ${focus}`}
            >
              Crear cuenta
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
