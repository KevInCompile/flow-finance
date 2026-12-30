'use server'

import { getSession } from '@/app/api/session'
import { sql } from '@/lib/db'
import {
  categoryInUseMessage,
  isCategoryInUse,
  type CategoryUsage,
} from '../lib/category-usage'

const FOREIGN_KEY_VIOLATION = '23503'

export type DeleteCategoryResult =
  | { success: string }
  | ({ conflict: true; status: 409; message: string } & CategoryUsage)

async function getCategoryUsage(id: number, userId: string): Promise<CategoryUsage> {
  const usage = await sql`
    SELECT
      (SELECT COUNT(*)::int FROM expenses
        WHERE category_id = ${id} AND user_id = ${userId}) AS expenses,
      (SELECT COUNT(*)::int FROM fixed_expenses
        WHERE category_id = ${id} AND user_id = ${userId} AND status = 'active') AS fixed_expenses
  `
  return {
    expenses: Number(usage.rows[0]?.expenses ?? 0),
    fixedExpenses: Number(usage.rows[0]?.fixed_expenses ?? 0),
  }
}

function conflict(usage: CategoryUsage): DeleteCategoryResult {
  return { conflict: true, status: 409, message: categoryInUseMessage(usage), ...usage }
}

export async function deleteCategory(id: number): Promise<DeleteCategoryResult> {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error('Unauthorized')
  }

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('Validation failed')
  }

  const usage = await getCategoryUsage(id, session.user.id)
  if (isCategoryInUse(usage)) return conflict(usage)

  try {
    const deleted = await sql`
      DELETE FROM categories
      WHERE id = ${id} AND user_id = ${session.user.id}
    `
    if (deleted.rowCount === 0) {
      throw new Error('Category not found')
    }
  } catch (error) {
    if ((error as { code?: string } | null)?.code === FOREIGN_KEY_VIOLATION) {
      return conflict(await getCategoryUsage(id, session.user.id))
    }
    throw error
  }

  return { success: 'Categoria eliminada correctamente' }
}
