'use client'

import ModalNewCategory from './modal/new-category'
import useCategories from '../resume/hooks/useCategories'
import SkeletonCategory from './skeleton/skeleton-category'
import { deleteCategory } from './actions/deleteCategory'
import { toast } from 'sonner'
import DeleteConfirmation from '@/app/components/DeleteConfirmation/DeleteConfirmation'

function typeBadge(type?: string) {
  const isIncome = type === 'ingreso' || type === 'income'
  if (isIncome) {
    return {
      label: 'Ingreso',
      className: 'text-[#4ade80] bg-[#1d2821]',
    }
  }
  return {
    label: 'Gasto',
    className: 'text-[#f87171] bg-[#2b2021]',
  }
}

export default function Categories() {
  const { categories, setCategories, loading } = useCategories()

  const handleDelete = async (categoryId: number) => {
    try {
      const action = await deleteCategory(categoryId)
      if (action.success) {
        toast.success(action.success)
        setCategories((prevCategories) =>
          prevCategories.filter((category) => category.id !== categoryId)
        )
      }
    } catch {
      toast.error('Error al eliminar la categoria')
    }
  }

  return (
    <section className="mb-8 px-4 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold text-foreground">Categorías</h1>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Crea y organiza categorías para clasificar tus transacciones.
          </p>
        </div>
        <ModalNewCategory setCategories={setCategories} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {loading ? (
          <SkeletonCategory />
        ) : categories && categories.length > 0 ? (
          categories.map((category) => {
            const badge = typeBadge(
              'type' in category ? String(category.type) : undefined
            )
            return (
              <div
                key={category.id}
                className="flex items-center gap-3 rounded-[12px] border border-border bg-card p-4"
              >
                <div
                  className="h-10 w-10 shrink-0 rounded-full border border-border"
                  style={{ backgroundColor: category.color }}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-medium text-foreground">
                    {category.name}
                  </h3>
                  <span
                    className={`mt-1 inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>
                <DeleteConfirmation
                  deleteItem={() => handleDelete(category.id)}
                  message={<p>Se eliminará la categoría y los registros asociados</p>}
                  label={`Eliminar categoría ${category.name}`}
                />
              </div>
            )
          })
        ) : (
          <div className="col-span-full py-8 text-center text-muted-foreground">
            No hay categorías disponibles. Crea una nueva categoría para empezar.
          </div>
        )}
      </div>
    </section>
  )
}
