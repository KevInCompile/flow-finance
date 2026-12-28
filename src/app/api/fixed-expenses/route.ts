import { NextResponse } from 'next/server'
import { authMiddleware } from '../middleware/auth'
import { fixedExpenseCreateSchema, parseOrThrow } from '../utils/validation'
import { createFixedExpense, listFixedExpenses } from '@/lib/fixed-expenses/service'

export const GET = authMiddleware(async (_request, session) => {
  try {
    const result = await listFixedExpenses(session.user.id)
    return NextResponse.json({ result }, { status: 200 })
  } catch (error) {
    console.error('[fixed-expenses] GET failed', error)
    return NextResponse.json({ error: 'Failed to list fixed expenses' }, { status: 500 })
  }
})

export const POST = authMiddleware(async (request, session) => {
  try {
    const json = await request.json().catch(() => null)
    if (!json || typeof json !== 'object' || Array.isArray(json)) {
      return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
    }

    const body = json as Record<string, unknown>
    const { user_id: _ignored, userId: _ignoredUserId, ...safeBody } = body
    const parsed = parseOrThrow(fixedExpenseCreateSchema, safeBody)

    const result = await createFixedExpense({
      userId: session.user.id,
      accountId: parsed.accountId,
      categoryId: parsed.categoryId,
      name: parsed.name,
      amount: parsed.amount,
      amountMode: parsed.amountMode ?? 'fixed',
      frequency: parsed.frequency ?? 'monthly',
      anchorDay: parsed.anchorDay,
      anchorMonth: parsed.anchorMonth,
      startDate: parsed.startDate,
      endDate: parsed.endDate,
      autoDebit: parsed.autoDebit ?? true,
      remindDaysBefore: parsed.remindDaysBefore ?? 2,
    })

    return NextResponse.json({ message: 'Fixed expense created', result }, { status: 201 })
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.startsWith('Validation failed')) {
        return NextResponse.json({ error: 'Validation failed' }, { status: 400 })
      }
      if (error.message === 'Account not found' || error.message === 'Category not found') {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
    }
    console.error('[fixed-expenses] POST failed', error)
    return NextResponse.json({ error: 'Failed to create fixed expense' }, { status: 500 })
  }
})
