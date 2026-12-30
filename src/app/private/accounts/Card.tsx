'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Landmark, Pencil, TrendingUp, Wallet } from 'lucide-react'
import DeleteConfirmation from '@/app/components/DeleteConfirmation/DeleteConfirmation'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatCurrency } from '@/app/private/resume/utils/formatPrice'
import { normalizeAccountAmount } from './lib/account-form'
import { AccountModel } from './models/account.model'

const TYPE_LABELS: Record<string, string> = {
  main: 'Principal',
  savings: 'Ahorros',
  investment: 'Inversión',
  otra: 'Otra',
}

function TypeIcon({ type }: { type?: string }) {
  const className = 'h-[18px] w-[18px]'
  if (type === 'main') return <Landmark className={className} aria-hidden="true" />
  if (type === 'investment') return <TrendingUp className={className} aria-hidden="true" />
  return <Wallet className={className} aria-hidden="true" />
}

const fieldClass =
  'min-h-[46px] w-full min-w-0 rounded-[8px] border border-input bg-[#242424] px-3 text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-70'
const labelClass = 'text-[13px] font-medium text-[#b7b0bc]'
const focus =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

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

    const name = itemSelected.name.trim()
    const normalizedValue = normalizeAccountAmount(itemSelected.value)
    const amount = Number(normalizedValue)
    if (!name) {
      toast.warning('El nombre de la cuenta es obligatorio')
      return
    }
    if (!normalizedValue || !Number.isFinite(amount) || amount < 0) {
      toast.warning('Ingresa un monto válido')
      return
    }

    const nextItem = { ...itemSelected, name, value: String(amount) }
    setSaving(true)
    try {
      const res = await fetch(`/api/account?id=${nextItem.id}`, {
        method: 'PUT',
        body: JSON.stringify({ name: nextItem.name, value: nextItem.value }),
      })
      const json = await res.json()

      if (!res.ok || !json.message) {
        toast.error(json.error || 'Error al actualizar la cuenta')
        return
      }

      setData((prev) => prev.map((item) => (item.id === nextItem.id ? nextItem : item)))
      setItemSelected(null)
      toast.success(json.message)
    } catch {
      toast.error('Error al actualizar la cuenta')
    } finally {
      setSaving(false)
    }
  }

  const handleEditOpenChange = (open: boolean) => {
    if (saving) return
    if (!open) setItemSelected(null)
  }

  async function deleteItem(id: number) {
    try {
      const response = await fetch(`/api/account?id=${id}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        setData((prev) => prev.filter((item) => item.id !== id))
        toast.success('Cuenta eliminada')
        return
      }
      toast.error('Error al eliminar la cuenta')
      return false
    } catch {
      toast.error('Error al eliminar la cuenta')
      return false
    }
  }

  return (
    <>
      {data.map((item) => (
        <article
          key={item.id}
          className="flex min-w-0 flex-col gap-[12px] rounded-[12px] border border-[#343034] bg-[#191919] p-[20px]"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="rounded-[8px] bg-[#2d2237] p-[8px] text-[#c994ff]">
              <TypeIcon type={item.type} />
            </div>
            {item.type ? (
              <span className="rounded-[8px] bg-[#2d2237] px-[8px] py-[4px] text-[11px] font-semibold text-[#c994ff]">
                {TYPE_LABELS[item.type] || item.type}
              </span>
            ) : null}
          </div>

          <h2 className="truncate text-[18px] font-semibold text-[#f5f2f6]">{item.name}</h2>

          <p className="text-[12px] font-medium text-[#b7b0bc]">Saldo disponible</p>
          <p className="break-words text-[27px] font-bold leading-[1.12] tracking-[-0.03em] tabular-nums text-[#dcac0a] [overflow-wrap:anywhere]">
            {formatCurrency(parseFloat(item.value) || 0)}
          </p>

          <div className="h-px w-full bg-[#343034]" />

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label={`Editar ${item.name}`}
              onClick={() => setItemSelected(item)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-[8px] bg-[#242424] px-[12px] text-[12px] font-semibold text-[#f5f2f6] transition-colors hover:bg-[#2e2e2e] ${focus}`}
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Editar cuenta
            </button>
            <DeleteConfirmation
              label={`Eliminar ${item.name}`}
              deleteItem={() => deleteItem(item.id)}
              message="La cuenta y todos sus movimientos (ingresos, gastos, ahorros e intercambios) se eliminarán. Esta acción no se puede deshacer."
              title="¿Eliminar cuenta?"
              itemCategory="CUENTA"
              itemName={item.name}
              confirmLabel="Eliminar cuenta"
              className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border border-[#343034] bg-[#242424] text-[#f87171] transition-colors hover:bg-[#2e2e2e] ${focus}`}
            />
          </div>
        </article>
      ))}

      <Dialog open={itemSelected !== null} onOpenChange={handleEditOpenChange}>
        <DialogContent
          aria-describedby={undefined}
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
          className="grid-cols-[minmax(0,1fr)] gap-3 rounded-[12px] border border-[#39343b] bg-[#191919] p-[20px] [&>button:last-child]:right-2 [&>button:last-child]:top-2 [&>button:last-child]:flex [&>button:last-child]:h-11 [&>button:last-child]:w-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:rounded-md [&>button:last-child]:text-[#f5f2f6] [&>button:last-child]:opacity-100"
        >
          <DialogHeader>
            <DialogTitle className="pr-10 text-left text-[24px] font-bold text-[#f5f2f6]">
              Editar cuenta
            </DialogTitle>
          </DialogHeader>
          {itemSelected ? (
            <form onSubmit={updateItem} className="space-y-3 text-[#f5f2f6]">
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
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  required
                  value={itemSelected.value}
                  onChange={(e) => setItemSelected({ ...itemSelected, value: e.target.value })}
                  onBlur={() =>
                    setItemSelected((prev) =>
                      prev
                        ? {
                            ...prev,
                            value: normalizeAccountAmount(prev.value) || prev.value,
                          }
                        : prev,
                    )
                  }
                  className={`${fieldClass} tabular-nums`}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="edit-account-type" className={labelClass}>
                  Tipo
                </label>
                <input
                  id="edit-account-type"
                  value={TYPE_LABELS[itemSelected.type] || itemSelected.type || '—'}
                  disabled
                  className={fieldClass}
                />
              </div>
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleEditOpenChange(false)}
                  className={`inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-4 text-sm font-semibold text-[#f5f2f6] transition-colors hover:bg-[#2e2e2e] disabled:opacity-70 ${focus}`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={`inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-sm font-semibold text-[#171309] transition-colors hover:bg-[#e5b81a] disabled:cursor-not-allowed disabled:opacity-70 ${focus}`}
                >
                  Guardar cambios
                </button>
              </div>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  )
}
