import { NextResponse } from 'next/server'
import { getParamsDebt } from './params/params'
import { authMiddleware } from '../middleware/auth'
import { handleError } from '../utils/handleError'
import { DELETE_DEBTS, GET_DEBTS_WITH_UPDATED_INTEREST, GET_DEBTS_PAYMENTS, INSERT_DEBTS } from './services/debts.service'
import { debtCreateSchema, parseOrThrow } from '../utils/validation'

export const POST = authMiddleware(async (request, session) => {
  try {
    const form = await request.formData()
    const params = parseOrThrow(debtCreateSchema, getParamsDebt(form))
    await INSERT_DEBTS(
      session.user?.id,
      params.installments,
      params.description,
      params.startdate,
      params.totalamount,
      params.interest,
    )
    return NextResponse.json({ message: 'ok' }, { status: 200 })
  } catch (error) {
    return handleError(error)
  }
})

export const GET = authMiddleware(async (_, session) => {
  try {
    const result = await GET_DEBTS_WITH_UPDATED_INTEREST(session.user?.id)
    const updatedRows = await Promise.all(
      result.rows.map(async (item) => {
        const payments = await GET_DEBTS_PAYMENTS(item?.id)
        return { ...item, payments: payments.rows }
      }),
    )
    return NextResponse.json(updatedRows, { status: 200 })
  } catch (error) {
    return handleError(error)
  }
})

export const DELETE = authMiddleware(async (request, session) => {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return handleError('Id is missing')
  try {
    await DELETE_DEBTS(session?.user?.id, parseInt(id, 10))
  } catch (e) {
    return handleError(e)
  }
  return NextResponse.json({ message: 'Debt eliminated' }, { status: 200 })
})
