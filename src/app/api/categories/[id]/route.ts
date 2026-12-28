import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getSession } from '../../session'
import { categoryUpdateSchema, parseOrThrow } from '../../utils/validation'
import { sql } from '@/lib/db'

const idSchema = z.coerce.number().int().positive()

export async function PATCH(
  request: Request,
  context: { params: { id: string } },
) {
  const session = await getSession()
  const userId = session?.user?.id
  if (!session || !userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 401 })
  }

  const idParsed = idSchema.safeParse(context.params.id)
  if (!idParsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  }

  const json = await request.json().catch(() => null)
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
  }

  const body = json as Record<string, unknown>
  const { user_id: _ignoredUserId, id: _ignoredId, ...safeBody } = body

  try {
    const parsed = parseOrThrow(categoryUpdateSchema, safeBody)
    const updated = await sql`
      UPDATE categories
      SET name = ${parsed.name}, color = ${parsed.color}, type = ${parsed.type}
      WHERE id = ${idParsed.data} AND user_id = ${userId}
      RETURNING *`

    if (updated.rowCount === 0 || !updated.rows[0]) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    return NextResponse.json(updated.rows[0], { status: 200 })
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Validation failed')) {
      return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
    }
    console.error('[categories] PATCH failed', error)
    return NextResponse.json({ error: 'Failed to update category' }, { status: 500 })
  }
}
