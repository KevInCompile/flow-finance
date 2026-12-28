import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getSession } from '../../session'
import { fixedExpenseUpdateSchema, parseOrThrow } from '../../utils/validation'
import { deleteFixedExpense, updateFixedExpense } from '@/lib/fixed-expenses/service'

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
  const {
    user_id: _ignoredUserId,
    userId: _ignoredCamel,
    id: _ignoredId,
    ...safeBody
  } = body

  try {
    const parsed = parseOrThrow(fixedExpenseUpdateSchema, safeBody)
    const updated = await updateFixedExpense(idParsed.data, userId, {
      name: parsed.name,
      amount: parsed.amount,
      amountMode: parsed.amountMode,
      frequency: parsed.frequency,
      anchorDay: parsed.anchorDay,
      anchorMonth: parsed.anchorMonth,
      endDate: parsed.endDate,
      autoDebit: parsed.autoDebit,
      remindDaysBefore: parsed.remindDaysBefore,
      accountId: parsed.accountId,
      categoryId: parsed.categoryId,
      status: parsed.status,
    })

    if (!updated) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    return NextResponse.json(updated, { status: 200 })
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.startsWith('Validation failed')) {
        return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
      }
      if (error.message === 'Account not found' || error.message === 'Category not found') {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
    }
    console.error('[fixed-expenses] PATCH failed', error)
    return NextResponse.json({ error: 'Failed to update fixed expense' }, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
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

  try {
    const deleted = await deleteFixedExpense(idParsed.data, userId)
    if (!deleted) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }
    return NextResponse.json({ message: 'Fixed expense deleted' }, { status: 200 })
  } catch (error) {
    console.error('[fixed-expenses] DELETE failed', error)
    return NextResponse.json({ error: 'Failed to delete fixed expense' }, { status: 500 })
  }
}
