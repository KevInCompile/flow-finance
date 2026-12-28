import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { createCategory } from '../actions/createCategory'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { QueryResultRow } from '@vercel/postgres'
import { Category } from '../../resume/hooks/useCategories'
import { Plus } from 'lucide-react'

const fieldClass =
  'h-12 w-full rounded-md border border-input bg-transparent px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring'

export default function ModalNewCategory({
  setCategories,
}: {
  setCategories: React.Dispatch<React.SetStateAction<Category[] | QueryResultRow[]>>
}) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  const handleSubmit = async (formData: FormData) => {
    try {
      setLoading(true)
      const type = String(formData.get('type') || 'gasto')
      const action = await createCategory(formData)
      toast.success('Categoria creada exitosamente')
      setCategories((prevCategories) => [...prevCategories, { ...action, type }])
      formRef.current?.reset()
      setOpen(false)
    } catch (error) {
      toast.error(error as string)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        type="button"
        aria-label="Nueva categoría"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground outline-none transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Nueva categoría
      </button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-foreground">
            Nueva categoría
          </DialogTitle>
        </DialogHeader>
        <form ref={formRef} action={handleSubmit} className="space-y-4 py-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="category-name" className="text-sm text-muted-foreground">
              Nombre
            </label>
            <input
              id="category-name"
              name="name"
              type="text"
              required
              autoComplete="off"
              className={fieldClass}
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm text-muted-foreground">Tipo</legend>
            <div className="grid grid-cols-2 gap-2">
              <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-md border border-border px-3 text-sm font-medium text-muted-foreground outline-none transition-colors focus-within:ring-2 focus-within:ring-ring has-[:checked]:border-destructive has-[:checked]:bg-[#2b2021] has-[:checked]:text-[#f87171]">
                <input
                  type="radio"
                  name="type"
                  value="gasto"
                  defaultChecked
                  className="sr-only"
                />
                Gasto
              </label>
              <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-md border border-border px-3 text-sm font-medium text-muted-foreground outline-none transition-colors focus-within:ring-2 focus-within:ring-ring has-[:checked]:border-[#4ade80] has-[:checked]:bg-[#1d2821] has-[:checked]:text-[#4ade80]">
                <input type="radio" name="type" value="ingreso" className="sr-only" />
                Ingreso
              </label>
            </div>
          </fieldset>

          <div className="flex items-center justify-between gap-3">
            <label htmlFor="category-color" className="text-sm text-muted-foreground">
              Color
            </label>
            <input
              id="category-color"
              name="color"
              type="color"
              defaultValue="#a855f7"
              required
              className="h-11 w-16 cursor-pointer rounded-md border border-border bg-transparent"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              disabled={loading}
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? 'Creando...' : 'Crear categoría'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
