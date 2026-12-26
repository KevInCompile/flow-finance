'use server'

import { getSession } from "@/app/api/session";
import { sql } from "@/lib/db"

export async function deleteCategory(id: number) {
  const session = await getSession()
  if (!session?.user?.id) {
    throw new Error('Unauthorized')
  }

  try {
    const deleteQuery = await sql`DELETE FROM categories where id = ${id} AND user_id = ${session.user.id}`
    if (deleteQuery.rowCount === 0) {
      throw new Error('Category not found')
    } else {
      return { success: 'Categoria eliminada correctamente' }
    }
  } catch (error) {
    throw error
  }
}
