'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { X } from 'lucide-react'
import DeleteConfirmation from '@/app/components/DeleteConfirmation/DeleteConfirmation'
import EditIcon from '@/app/icons/EditIcon'
import SaveIcon from '@/app/icons/SaveIcon'
import { formatCurrency } from '@/app/private/resume/utils/formatPrice'
import { AccountModel } from './models/account.model'

const INITIAL_STATE: AccountModel = {
  id: 0,
  name: '',
  value: '',
  type: '',
}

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
  const [itemSelected, setItemSelected] = useState<AccountModel>(INITIAL_STATE)

  const selectItem = (account: AccountModel) => {
    setItemSelected(account)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setItemSelected({ ...itemSelected, [name]: value })
  }

  async function updateItem() {
    try {
      const res = await fetch(`/api/account?id=${itemSelected?.id}`, {
        method: 'PUT',
        body: JSON.stringify(itemSelected),
      })
      const json = await res.json()

      if (!res.ok || !json.message) {
        toast.error(json.error || 'Error al actualizar la cuenta')
        return
      }

      setData((prev) =>
        prev.map((item) => (item.id === itemSelected.id ? itemSelected : item))
      )
      setItemSelected(INITIAL_STATE)
      toast.success(json.message)
    } catch {
      toast.error('Error al actualizar la cuenta')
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

  if (data.length < 1) return null

  return (
    <>
      {data.map((item) => {
        const editing = itemSelected?.id === item.id
        return (
          <article
            key={item.id}
            className="rounded-[12px] border border-border bg-card text-foreground"
          >
            <div className="flex items-start justify-between gap-3 p-5 pb-2">
              <div className="min-w-0">
                <h3 className="truncate text-base font-medium text-foreground">{item.name}</h3>
                {item.type ? (
                  <span className="mt-1 inline-flex rounded-md bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                    {TYPE_LABELS[item.type] || item.type}
                  </span>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {editing ? (
                  <>
                    <button
                      type="button"
                      onClick={updateItem}
                      aria-label="Guardar cuenta"
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <SaveIcon />
                    </button>
                    <button
                      type="button"
                      onClick={() => setItemSelected(INITIAL_STATE)}
                      aria-label="Cancelar edición"
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => selectItem(item)}
                    aria-label={`Editar ${item.name}`}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <EditIcon />
                  </button>
                )}
                <div className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-secondary">
                  <DeleteConfirmation
                    deleteItem={() => deleteItem(item.id)}
                    message={
                      <p>
                        ¿Deseas eliminar esta cuenta?
                        <br />
                        Los movimientos asociados se perderán
                      </p>
                    }
                  />
                </div>
              </div>
            </div>
            <div className="px-5 pb-5 pt-2">
              {editing ? (
                <input
                  onChange={handleChange}
                  name="value"
                  type="number"
                  step="0.01"
                  value={itemSelected.value}
                  aria-label="Saldo de la cuenta"
                  className="w-full border-b border-input bg-transparent text-2xl font-semibold tabular-nums text-foreground outline-none focus-visible:border-ring"
                  autoFocus
                />
              ) : (
                <p className="text-2xl font-semibold tabular-nums text-foreground">
                  {formatCurrency(parseFloat(item.value) || 0)}
                </p>
              )}
            </div>
          </article>
        )
      })}
    </>
  )
}
