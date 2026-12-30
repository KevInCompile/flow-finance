'use client'

import { useState } from 'react'
import ModalNewCategory, { CategoryFormModal } from './modal/new-category'
import useCategories, { Category } from '../resume/hooks/useCategories'
import SkeletonCategory from './skeleton/skeleton-category'
import { deleteCategory } from './actions/deleteCategory'
import { toast } from 'sonner'
import DeleteConfirmation from '@/app/components/DeleteConfirmation/DeleteConfirmation'
import PageHeader from '@/app/components/PrivateLayout/PageHeader'
import SectionBar from '@/app/components/PrivateLayout/SectionBar'
import { Pencil } from 'lucide-react'
import { cn } from '@/lib/utils'

const deleteButtonClass =
  'inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-[8px] bg-[#242424] px-[10px] text-[#f87171] outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring max-lg:min-h-[44px] max-lg:min-w-[44px]'

function inUseMessage(count: number) {
  const noun = count === 1 ? 'gasto asociado' : 'gastos asociados'
  return `No puedes eliminar esta categoría porque tiene ${count} ${noun}. Cámbialos de categoría primero.`
}

function CategoryDeleteButton({
  category,
  onDeleted,
}: {
  category: Category
  onDeleted: (id: number) => void
}) {
  const [conflictMessage, setConflictMessage] = useState<string | null>(null)
  const expenseCount = Number(category.expense_count ?? 0)
  const inUse = expenseCount > 0
  const blocked = inUse || conflictMessage != null
  const message =
    conflictMessage ??
    (inUse
      ? inUseMessage(expenseCount)
      : 'La categoría dejará de aparecer en tu lista. Esta acción no se puede deshacer.')

  return (
    <DeleteConfirmation
      deleteItem={async () => {
        try {
          const action = await deleteCategory(category.id)
          if ('conflict' in action) {
            setConflictMessage(action.message)
            return false
          }
          toast.success(action.success)
          onDeleted(category.id)
        } catch {
          toast.error('Error al eliminar la categoria')
          return false
        }
      }}
      message={message}
      label={`Eliminar categoría ${category.name}`}
      title="¿Eliminar categoría?"
      itemCategory="CATEGORÍA"
      itemName={category.name}
      confirmLabel="Eliminar categoría"
      confirmHidden={blocked}
      className={deleteButtonClass}
      onOpenChange={(open) => {
        if (!open) setConflictMessage(null)
      }}
    />
  )
}

export default function Categories() {
  const { categories, setCategories, loading } = useCategories()
  const [editing, setEditing] = useState<Category | null>(null)

  return (
    <section className="mb-8 flex flex-col gap-[22px]">
      <PageHeader
        title="Categorías"
        subtitle="Organiza tus movimientos para entender en qué gastas."
      />

      <SectionBar title="Tus categorías" action={<ModalNewCategory setCategories={setCategories} />} />

      <div className="grid grid-cols-1 gap-[12px] lg:grid-cols-3">
        {loading ? (
          <SkeletonCategory />
        ) : categories && categories.length > 0 ? (
          categories.map((category) => {
            const typed = category as Category
            const type = typed.type === 'income' ? 'income' : 'expense'
            return (
              <article
                key={typed.id}
                className="flex flex-col gap-[10px] rounded-[12px] border border-[#343034] bg-[#191919] p-[20px]"
              >
                <div className="flex min-w-0 items-center gap-[10px]">
                  <span
                    className="h-[13px] w-[13px] shrink-0 rounded-full"
                    style={{ backgroundColor: typed.color }}
                    aria-hidden="true"
                  />
                  <h3 className="break-words text-[16px] font-semibold text-[#f5f2f6] [overflow-wrap:anywhere]">
                    {typed.name}
                  </h3>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'rounded-[8px] px-[8px] py-[4px] text-[11px] font-semibold',
                      type === 'income'
                        ? 'bg-[#203428] text-[#4ade80]'
                        : 'bg-[#382527] text-[#f87171]',
                    )}
                  >
                    {type === 'income' ? 'Ingreso' : 'Gasto'}
                  </span>

                  <div className="flex items-center gap-[7px]">
                    <button
                      type="button"
                      aria-label={`Editar categoría ${typed.name}`}
                      onClick={() => setEditing(typed)}
                      className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-[8px] bg-[#242424] px-[10px] text-[#f5f2f6] outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring max-lg:min-h-[44px] max-lg:min-w-[44px]"
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <CategoryDeleteButton
                      category={typed}
                      onDeleted={(categoryId) => {
                        setCategories((prevCategories) =>
                          prevCategories.filter((item) => item.id !== categoryId),
                        )
                        if (editing?.id === categoryId) setEditing(null)
                      }}
                    />
                  </div>
                </div>
              </article>
            )
          })
        ) : (
          <div className="col-span-full py-8 text-center text-[#b7b0bc]">
            No hay categorías disponibles. Crea una nueva categoría para empezar.
          </div>
        )}
      </div>

      <CategoryFormModal
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
        category={editing}
        setCategories={setCategories}
      />
    </section>
  )
}
