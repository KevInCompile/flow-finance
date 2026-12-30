'use server'

import { getSession } from '@/app/api/session'
import { sql } from '@/lib/db'

export type DeleteCategoryResult =
  | { success: string }
  | { conflict: true; status: 409; count: number; message: string }

function inUseMessage(count: number) {
  const noun = count === 1 ? 'gasto asociado' : 'gastos asociados'
  return `No puedes eliminar esta categoría porque tiene ${count} ${noun}. Cámbialos de categoría primero.`
}

export async function deleteCategory(id: number): Promise<DeleteCategoryResult> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error('Unauthorized')
  }

  const usage = await sql`
    SELECT COUNT(*)::int AS count
    FROM expenses
    WHERE category_id = ${id} AND user_id = ${session.user.id}
  `
  const count = Number(usage.rows[0]?.count ?? 0)
  if (count > 0) {
    return {
      conflict: true,
      status: 409,
      count,
      message: inUseMessage(count),
    }
  }

  const deleteQuery = await sql`
    DELETE FROM categories
    WHERE id = ${id} AND user_id = ${session.user.id}
  `
  if (deleteQuery.rowCount === 0) {
    throw new Error('Category not found')
  }

  return { success: 'Categoria eliminada correctamente' }
}
