'use client'

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { createCategory } from '../actions/createCategory'
import { updateCategory } from '../actions/updateCategory'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { QueryResultRow } from '@vercel/postgres'
import { Category, CategoryType } from '../../resume/hooks/useCategories'
import { Check, Plus, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export const CATEGORY_COLOR_PRESETS = [
  { hex: '#e9b868', name: 'Dorado' },
  { hex: '#c994ff', name: 'Púrpura' },
  { hex: '#4ade80', name: 'Verde' },
  { hex: '#8fbdff', name: 'Azul' },
  { hex: '#f0809a', name: 'Rosa' },
  { hex: '#5edcc8', name: 'Turquesa' },
] as const

const DEFAULT_COLOR = CATEGORY_COLOR_PRESETS[0].hex

function colorLabel(hex: string) {
  const preset = CATEGORY_COLOR_PRESETS.find(
    (item) => item.hex.toLowerCase() === hex.toLowerCase(),
  )
  return preset?.name ?? 'Personalizado'
}

type CategoryModalProps = {
  setCategories: React.Dispatch<React.SetStateAction<Category[] | QueryResultRow[]>>
  open: boolean
  onOpenChange: (open: boolean) => void
  category?: Category | null
}

export function CategoryFormModal({
  setCategories,
  open,
  onOpenChange,
  category = null,
}: CategoryModalProps) {
  const isEdit = Boolean(category)
  const [loading, setLoading] = useState(false)
  const [name, setName] = useState('')
  const [type, setType] = useState<CategoryType>('expense')
  const [color, setColor] = useState<string>(DEFAULT_COLOR)

  useEffect(() => {
    if (!open) return
    setName(category?.name ?? '')
    setType(category?.type === 'income' ? 'income' : 'expense')
    setColor(category?.color ?? DEFAULT_COLOR)
  }, [open, category])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    try {
      setLoading(true)
      if (isEdit && category) {
        const updated = await updateCategory(category.id, { name, color, type })
        setCategories((prev) =>
          prev.map((item) => (Number(item.id) === category.id ? { ...item, ...updated } : item)),
        )
        toast.success('Categoría actualizada')
      } else {
        const formData = new FormData()
        formData.set('name', name)
        formData.set('color', color)
        formData.set('type', type)
        const created = await createCategory(formData)
        setCategories((prev) => [...prev, created])
        toast.success('Categoria creada exitosamente')
      }
      onOpenChange(false)
    } catch (error) {
      toast.error(typeof error === 'string' ? error : (error as Error)?.message || 'Error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="gap-0 border border-[#39343b] bg-[#191919] p-[20px] max-lg:p-[16px] [&>button:last-child]:hidden"
      >
        <div className="mb-[12px] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <DialogTitle className="text-[24px] font-bold text-[#f5f2f6]">
              {isEdit ? 'Editar categoría' : 'Nueva categoría'}
            </DialogTitle>
            <p className="mt-[6px] text-[14px] text-[#b7b0bc]">
              Elige un color para reconocer tus movimientos.
            </p>
          </div>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={() => onOpenChange(false)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] bg-[#242424] text-[#f5f2f6] outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-[14px]">
          <div className="flex flex-col gap-[6px]">
            <label htmlFor="category-name" className="text-[13px] font-medium text-[#b7b0bc]">
              Nombre
            </label>
            <input
              id="category-name"
              name="name"
              type="text"
              required
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ej. Alimentación"
              className="min-h-[46px] w-full rounded-[8px] border border-input bg-[#242424] px-[12px] text-[14px] text-[#f5f2f6] outline-none placeholder:text-[#766d7c] focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="flex flex-col gap-[6px]">
            <span className="text-[13px] font-medium text-[#b7b0bc]">Tipo</span>
            <div
              role="group"
              aria-label="Tipo de categoría"
              className="grid grid-cols-2 gap-[3px] rounded-[10px] bg-[#242424] p-[3px]"
            >
              <button
                type="button"
                aria-pressed={type === 'expense'}
                onClick={() => setType('expense')}
                className={cn(
                  'inline-flex min-h-[44px] items-center justify-center rounded-[8px] text-[13px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                  type === 'expense'
                    ? 'bg-[#382527] text-[#f87171]'
                    : 'text-[#b7b0bc] hover:bg-white/5',
                )}
              >
                Gasto
              </button>
              <button
                type="button"
                aria-pressed={type === 'income'}
                onClick={() => setType('income')}
                className={cn(
                  'inline-flex min-h-[44px] items-center justify-center rounded-[8px] text-[13px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                  type === 'income'
                    ? 'bg-[#203428] text-[#4ade80]'
                    : 'text-[#b7b0bc] hover:bg-white/5',
                )}
              >
                Ingreso
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-[8px]">
            <span className="text-[13px] font-medium text-[#b7b0bc]">Color</span>
            <div className="flex flex-wrap gap-[8px]">
              {CATEGORY_COLOR_PRESETS.map((preset) => {
                const selected = color.toLowerCase() === preset.hex.toLowerCase()
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    aria-label={preset.name}
                    aria-pressed={selected}
                    onClick={() => setColor(preset.hex)}
                    className="inline-flex h-[41px] w-[41px] items-center justify-center rounded-[8px] outline-none focus-visible:ring-2 focus-visible:ring-ring max-lg:h-11 max-lg:w-11"
                    style={{ backgroundColor: preset.hex }}
                  >
                    {selected ? <Check size={18} color="#171309" aria-hidden="true" /> : null}
                  </button>
                )
              })}
            </div>
            <p className="text-[12px] font-medium text-[#b7b0bc]">
              Seleccionado: {colorLabel(color)}
            </p>
          </div>

          <div className="flex justify-end gap-[8px] pt-[4px]">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-4 text-[13px] font-semibold text-[#f5f2f6] outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring"
            >
              Cancelar
            </button>
            <button
              disabled={loading}
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-[13px] font-semibold text-[#161209] outline-none transition-colors hover:bg-[#e5b81a] focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading
                ? isEdit
                  ? 'Guardando...'
                  : 'Creando...'
                : isEdit
                  ? 'Guardar cambios'
                  : 'Crear categoría'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function ModalNewCategory({
  setCategories,
}: {
  setCategories: React.Dispatch<React.SetStateAction<Category[] | QueryResultRow[]>>
}) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        aria-label="Nueva categoría"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[38px] items-center gap-2 rounded-[8px] bg-[#dcac0a] px-3 text-[12px] font-semibold text-[#171309] outline-none transition-colors hover:bg-[#e5b81a] focus-visible:ring-2 focus-visible:ring-ring max-lg:min-h-[44px]"
      >
        <Plus size={16} aria-hidden="true" />
        Nueva categoría
      </button>
      <CategoryFormModal open={open} onOpenChange={setOpen} setCategories={setCategories} />
    </>
  )
}
