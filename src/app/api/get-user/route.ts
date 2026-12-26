import { sql } from '@/lib/db'
import { NextResponse } from 'next/server'
import { authMiddleware } from '../middleware/auth'
import { handleError } from '../utils/handleError'

const ALLOWED_CURRENCIES = ['USD', 'EUR', 'GBP', 'COP', 'MXN', 'ARS', 'BRL', 'CLP', 'PEN']

export const GET = authMiddleware(async (_, session) => {
  try {
    const result = await getUserCurrency(session.user?.id!)
    return NextResponse.json({ result }, { status: 200 })
  } catch (error) {
    return handleError(error)
  }
})

export const POST = authMiddleware(async (req, session) => {
  try {
    const { currency } = await req.json()

    if (!ALLOWED_CURRENCIES.includes(currency)) {
      return NextResponse.json({ error: 'Elige una divisa de la lista' }, { status: 400 })
    }

    await updateUserCurrency(session.user?.id!, currency)
    return NextResponse.json(
      { message: 'Currency updated successfully', result: currency },
      { status: 200 },
    )
  } catch (error) {
    return handleError(error)
  }
})

async function getUserCurrency(user_id: string) {
  const { rows } = await sql`SELECT currency FROM user_currency_preferences WHERE user_id = ${user_id}`
  return rows.length > 0 ? rows[0].currency : null
}

async function updateUserCurrency(user_id: string, currency: string) {
  await sql`
    INSERT INTO user_currency_preferences (user_id, currency)
    VALUES (${user_id}, ${currency})
    ON CONFLICT (user_id) DO UPDATE SET currency = EXCLUDED.currency
  `
}
