import { sql } from '@/lib/db'
import { NextResponse } from 'next/server'
import { authMiddleware } from '../middleware/auth'

export const GET = authMiddleware(async (request, session) => {
  const result = await sql`
    SELECT
      c.*,
      COALESCE((
        SELECT COUNT(*)::int
        FROM expenses e
        WHERE e.category_id = c.id AND e.user_id = c.user_id
      ), 0) AS expense_count,
      COALESCE((
        SELECT COUNT(*)::int
        FROM fixed_expenses f
        WHERE f.category_id = c.id AND f.user_id = c.user_id AND f.status = 'active'
      ), 0) AS fixed_expense_count
    FROM categories c
    WHERE c.user_id = ${session.user?.id}
  `
  return NextResponse.json({ ...result }, { status: 200 })
})
