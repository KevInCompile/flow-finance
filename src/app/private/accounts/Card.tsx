'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Pencil } from 'lucide-react'
import DeleteConfirmation from '@/app/components/DeleteConfirmation/DeleteConfirmation'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatCurrency } from '@/app/private/resume/utils/formatPrice'
import { AccountModel } from './models/account.model'
import {
  cardClass,
  dialogClass,
  dialogTitleClass,
  fieldClass,
  iconButton,
  labelClass,
  primaryButton,
  secondaryButton,
} from './styles'

const TYPE_LABELS: Record<string, string> = {
  main: 'Principal',
  savings: 'Ahorros',
  investment: 'Inversión',
  otra: 'Otra',
}

export default function Card({
  data,
  setData,
}: {
  data: AccountModel[]
  setData: React.Dispatch<React.SetStateAction<AccountModel[]>>
}) {
  const [itemSelected, setItemSelected] = useState<AccountModel | null>(null)
  const [saving, setSaving] = useState(false)

  async function updateItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!itemSelected) return
    setSaving(true)
    try {
      const res = await fetch(`/api/account?id=${itemSelected.id}`, {
        method: 'PUT',
        body: JSON.stringify(itemSelected),
      })
      const json = await res.json()

      if (!res.ok || !json.message) {
        toast.error(json.error || 'Error al actualizar la cuenta')
        return
      }

      setData((prev) => prev.map((item) => (item.id === itemSelected.id ? itemSelected : item)))
      setItemSelected(null)
      toast.success(json.message)
    } catch {
      toast.error('Error al actualizar la cuenta')
    } finally {
      setSaving(false)
    }
  }

  async function deleteItem(id: number) {
    try {
      const response = await fetch(`/api/account?id=${id}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        setData((prev) => prev.filter((item) => item.id !== id))
        return toast.success('Cuenta eliminada')
      }
      toast.error('Error al eliminar la cuenta')
    } catch {
      toast.error('Error al eliminar la cuenta')
    }
  }

  return (
    <>
      {data.map((item) => (
        <article key={item.id} className={`${cardClass} space-y-4 p-5`}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate text-base font-medium text-foreground">{item.name}</h2>
              {item.type ? (
                <span className="mt-1 inline-flex rounded-md bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                  {TYPE_LABELS[item.type] || item.type}
                </span>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setItemSelected(item)}
                aria-label={`Editar ${item.name}`}
                className={iconButton}
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
              <DeleteConfirmation
                label={`Eliminar ${item.name}`}
                deleteItem={() => deleteItem(item.id)}
                message="¿Deseas eliminar esta cuenta? Los movimientos asociados se perderán."
              />
            </div>
          </div>
          <p className="break-words text-2xl font-semibold tabular-nums text-foreground">
            {formatCurrency(parseFloat(item.value) || 0)}
          </p>
        </article>
      ))}

      <Dialog open={itemSelected !== null} onOpenChange={(open) => !open && setItemSelected(null)}>
        <DialogContent aria-describedby={undefined} className={dialogClass}>
          <DialogHeader>
            <DialogTitle className={dialogTitleClass}>Editar cuenta</DialogTitle>
          </DialogHeader>
          {itemSelected ? (
            <form onSubmit={updateItem} className="space-y-3 text-foreground">
              <div className="flex flex-col gap-1">
                <label htmlFor="edit-account-name" className={labelClass}>
                  Nombre de cuenta
                </label>
                <input
                  id="edit-account-name"
                  value={itemSelected.name}
                  onChange={(e) => setItemSelected({ ...itemSelected, name: e.target.value })}
                  required
                  maxLength={50}
                  className={fieldClass}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="edit-account-value" className={labelClass}>
                  Saldo
                </label>
                <input
                  id="edit-account-value"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={itemSelected.value}
                  onChange={(e) => setItemSelected({ ...itemSelected, value: e.target.value })}
                  className={`${fieldClass} tabular-nums`}
                />
              </div>
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setItemSelected(null)} className={secondaryButton}>
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className={primaryButton}>
                  Guardar
                </button>
              </div>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  )
}
