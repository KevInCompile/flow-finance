import { sql, withTransaction } from '@/lib/db'
import { NextResponse } from 'next/server'
import { authMiddleware } from '../middleware/auth'
import { handleError } from '../utils/handleError'
import { incomeCreateSchema, parseOrThrow } from '../utils/validation'

export const POST = authMiddleware(async (request, session) => {
  const userId = session.user?.id

  if (!userId) {
    return handleError('Forbidden', 401)
  }

  try {
    const form = await request.json()
    const { typeIncome, value, accountId, date } = parseOrThrow(incomeCreateSchema, form)
    const normalizedDate = date ?? undefined
    const dateRegister = /^\d{4}-\d{2}-\d{2}$/.test(normalizedDate ?? '')
      ? normalizedDate
      : new Date().toISOString().slice(0, 10)

    const result = await withTransaction(async (query) => {
      const account = await query`
        SELECT id FROM accounts WHERE id = ${accountId} AND user_id = ${userId}
      `
      if (!account.rowCount) {
        throw new Error('Account not found')
      }

      await query`
        INSERT INTO incomes (user_id, type_income, account_id, value, date)
        VALUES (${userId}, ${typeIncome}, ${accountId}, ${value}, ${dateRegister})
      `

      const updated = await query`
        UPDATE accounts
        SET value = value + ${value}
        WHERE id = ${accountId} AND user_id = ${userId}
      `
      if (!updated.rowCount) {
        throw new Error('Account not found')
      }

      const { rows } = await query`
        SELECT I.id, I.value, I.type_income, I.date as date_register, C.name as account, I.account_id
        FROM incomes as I
        INNER JOIN accounts as C ON I.account_id = C.id AND C.user_id = I.user_id
        WHERE I.user_id = ${userId}
        ORDER BY Id DESC
        LIMIT 1
      `
      return rows[0]
    })

    return NextResponse.json({ message: 'Income register', result }, { status: 200 })
  } catch (e) {
    return handleError(e)
  }
})

export const GET = authMiddleware(async (_, session) => {
  try {
    const result = await sql`
      SELECT I.id, I.value, I.type_income, I.date as date_register, C.name as account, I.account_id
      FROM incomes as I
      INNER JOIN accounts as C ON I.account_id = C.id AND C.user_id = I.user_id
      WHERE I.user_id = ${session.user?.id}
    `

    return NextResponse.json({ result: result.rows }, { status: 200 })
  } catch (e) {
    return handleError(e)
  }
})

export const DELETE = authMiddleware(async (req, session) => {
  const userId = session.user?.id
  if (!userId) {
    return handleError('Forbidden', 401)
  }

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return handleError('Id is missing')

  try {
    await withTransaction(async (query) => {
      const { rows } = await query`
        SELECT value, account_id FROM incomes WHERE Id = ${id} AND user_id = ${userId}
      `
      if (!rows[0]) {
        throw new Error('Income not found')
      }

      const updated = await query`
        UPDATE accounts
        SET value = value - ${parseFloat(rows[0].value)}
        WHERE id = ${rows[0].account_id} AND user_id = ${userId}
      `
      if (!updated.rowCount) {
        throw new Error('Account not found')
      }

      const deleted = await query`
        DELETE FROM incomes WHERE id = ${id} AND user_id = ${userId}
      `
      if (!deleted.rowCount) {
        throw new Error('Income not found')
      }
    })
  } catch (e) {
    return handleError(e)
  }

  return NextResponse.json({ message: 'Income delete' }, { status: 200 })
})
