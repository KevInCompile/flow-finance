'use server'

import { getSession } from '@/app/api/session'
import { parseOrThrow, categoryUpdateSchema } from '@/app/api/utils/validation'
import { sql } from '@/lib/db'

export async function updateCategory(
  id: number,
  input: { name: unknown; color: unknown; type: unknown },
) {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error('Unauthorized')
  }

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('Validation failed')
  }

  const parsed = parseOrThrow(categoryUpdateSchema, input)

  try {
    const updated = await sql`
      UPDATE categories
      SET name = ${parsed.name}, color = ${parsed.color}, type = ${parsed.type}
      WHERE id = ${id} AND user_id = ${session.user.id}
      RETURNING *`

    if (updated.rowCount === 0 || !updated.rows[0]) {
      throw new Error('Category not found')
    }

    return updated.rows[0]
  } catch (error) {
    if (error instanceof Error && error.message === 'Category not found') {
      throw error
    }
    if (error instanceof Error && error.message.startsWith('Validation failed')) {
      throw error
    }
    throw new Error('Failed to update category')
  }
}
