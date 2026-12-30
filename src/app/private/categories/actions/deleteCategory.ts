'use server'

import { getSession } from '@/app/api/session'
import { sql, withTransaction, type Sql } from '@/lib/db'
import {
  categoryInUseMessage,
  isCategoryInUse,
  type CategoryUsage,
} from '../lib/category-usage'

const FOREIGN_KEY_VIOLATION = '23503'

export type DeleteCategoryResult =
  | { success: string }
  | ({ conflict: true; status: 409; message: string } & CategoryUsage)

async function getCategoryUsage(query: Sql, id: number, userId: string): Promise<CategoryUsage> {
  const usage = await query`
    SELECT
      (SELECT COUNT(*)::int FROM expenses
        WHERE category_id = ${id} AND user_id = ${userId}) AS expenses,
      (SELECT COUNT(*)::int FROM fixed_expenses
        WHERE category_id = ${id} AND user_id = ${userId}) AS fixed_expenses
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

  const userId = session.user.id

  try {
    return await withTransaction(async (query) => {
      const locked = await query`
        SELECT id FROM categories
        WHERE id = ${id} AND user_id = ${userId}
        FOR UPDATE
      `
      if (!locked.rows[0]) {
        throw new Error('Category not found')
      }

      const usage = await getCategoryUsage(query, id, userId)
      if (isCategoryInUse(usage)) return conflict(usage)

      const deleted = await query`
        DELETE FROM categories
        WHERE id = ${id} AND user_id = ${userId}
      `
      if (deleted.rowCount === 0) {
        throw new Error('Category not found')
      }

      return { success: 'Categoria eliminada correctamente' }
    })
  } catch (error) {
    if ((error as { code?: string } | null)?.code === FOREIGN_KEY_VIOLATION) {
      return conflict(await getCategoryUsage(sql, id, userId))
    }
    throw error
  }
}
