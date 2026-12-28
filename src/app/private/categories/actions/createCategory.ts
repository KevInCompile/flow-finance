'use server'

import { getSession } from '@/app/api/session'
import { parseOrThrow, categoryCreateSchema } from '@/app/api/utils/validation'
import { sql } from '@/lib/db'

export async function createCategory(formData: FormData) {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error('Unauthorized')
  }

  const parsed = parseOrThrow(categoryCreateSchema, {
    name: formData.get('name'),
    color: formData.get('color'),
    type: formData.get('type') || 'expense',
  })

  try {
    const insertedCategory = await sql`
      INSERT INTO categories (name, color, type, user_id)
      VALUES (${parsed.name}, ${parsed.color}, ${parsed.type}, ${session.user.id})
      RETURNING *`
    return insertedCategory.rows[0]
  } catch {
    throw new Error('Failed to create category')
  }
}
