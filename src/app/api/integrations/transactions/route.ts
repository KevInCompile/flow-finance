import { NextResponse } from 'next/server'
import { isAuthFailure, requireIngestAuth } from '../auth'
import { createTransaction, patchTransaction } from '../services/transactions'
import { handleError } from '../../utils/handleError'

/**
 * POST /api/integrations/transactions
 * Create an expense or income for the ingest user (idempotent via externalId).
 *
 * Body:
 * {
 *   type: "expense" | "income",
 *   value: number,
 *   accountId?: number, accountName?: string,
 *   categoryId?: number, categoryName?: string,  // expense
 *   typeIncome?: string,                         // income
 *   description?: string,
 *   date?: "YYYY-MM-DD",
 *   externalId?: string
 * }
 */
export async function POST(request: Request) {
  try {
    const auth = await requireIngestAuth(request)
    if (isAuthFailure(auth)) return auth.response

    const body = await request.json()
    const type = body.type === 'income' || body.type === 'expense' ? body.type : null
    if (!type) {
      return NextResponse.json({ error: 'type must be "expense" or "income"' }, { status: 400 })
    }

    const result = await createTransaction({
      userId: auth.userId,
      type,
      value: body.value,
      accountId: body.accountId,
      accountName: body.accountName ?? body.account,
      categoryId: body.categoryId,
      categoryName: body.categoryName ?? body.category,
      typeIncome: body.typeIncome ?? body.type_income,
      description: body.description,
      date: body.date ?? body.date_register,
      externalId: body.externalId ?? body.external_id,
    })

    return NextResponse.json(result.body, { status: result.status })
  } catch (error) {
    return handleError(error)
  }
}

/**
 * PATCH /api/integrations/transactions
 * Recategorize an expense (category) or income (type_income) by id or externalId.
 *
 * Body:
 * {
 *   type: "expense" | "income",
 *   id?: number,
 *   externalId?: string,
 *   categoryId?: number, categoryName?: string,  // expense
 *   typeIncome?: string                          // income
 * }
 */
export async function PATCH(request: Request) {
  try {
    const auth = await requireIngestAuth(request)
    if (isAuthFailure(auth)) return auth.response

    const body = await request.json()
    const type = body.type === 'income' || body.type === 'expense' ? body.type : null
    if (!type) {
      return NextResponse.json({ error: 'type must be "expense" or "income"' }, { status: 400 })
    }

    const result = await patchTransaction({
      userId: auth.userId,
      type,
      id: body.id,
      externalId: body.externalId ?? body.external_id,
      categoryId: body.categoryId,
      categoryName: body.categoryName ?? body.category,
      typeIncome: body.typeIncome ?? body.type_income,
    })

    return NextResponse.json(result.body, { status: result.status })
  } catch (error) {
    return handleError(error)
  }
}
