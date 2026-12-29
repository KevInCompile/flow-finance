import { sql } from '@/lib/db'
import { normalizePeriodStartDay } from '@/lib/period'
import { NextResponse } from 'next/server'
import { authMiddleware } from '../middleware/auth'
import { handleError } from '../utils/handleError'
import { isMissingPeriodStartDayColumn } from './period-start-day'

const ALLOWED_CURRENCIES = ['USD', 'EUR', 'GBP', 'COP', 'MXN', 'ARS', 'BRL', 'CLP', 'PEN']

export const GET = authMiddleware(async (_, session) => {
  try {
    const prefs = await getUserPreferences(session.user?.id!)
    return NextResponse.json(
      { result: prefs.currency, period_start_day: prefs.periodStartDay },
      { status: 200 },
    )
  } catch (error) {
    return handleError(error)
  }
})

export const POST = authMiddleware(async (req, session) => {
  try {
    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    const payload = body as Record<string, unknown>
    const userId = session.user?.id!

    if (Object.prototype.hasOwnProperty.call(payload, 'period_start_day')) {
      const day = payload.period_start_day
      if (typeof day !== 'number' || !Number.isInteger(day) || day < 1 || day > 31) {
        return NextResponse.json(
          { error: 'El día de inicio debe ser un entero entre 1 y 31' },
          { status: 400 },
        )
      }

      try {
        const saved = await updatePeriodStartDay(userId, day)
        if (saved === null) {
          return NextResponse.json(
            { error: 'Configura tu divisa antes de elegir el inicio de mes' },
            { status: 400 },
          )
        }
        return NextResponse.json(
          { message: 'Inicio de mes guardado', result: saved },
          { status: 200 },
        )
      } catch (error) {
        if (isMissingPeriodStartDayColumn(error)) {
          return NextResponse.json(
            { error: 'No se pudo guardar el inicio de mes' },
            { status: 503 },
          )
        }
        throw error
      }
    }

    const currency = payload.currency
    if (typeof currency !== 'string' || !ALLOWED_CURRENCIES.includes(currency)) {
      return NextResponse.json({ error: 'Elige una divisa de la lista' }, { status: 400 })
    }

    await updateUserCurrency(userId, currency)
    return NextResponse.json(
      { message: 'Currency updated successfully', result: currency },
      { status: 200 },
    )
  } catch (error) {
    return handleError(error)
  }
})

async function getUserPreferences(user_id: string) {
  try {
    const { rows } = await sql`
      SELECT currency, period_start_day
      FROM user_currency_preferences
      WHERE user_id = ${user_id}
    `
    if (rows.length === 0) {
      return { currency: null as string | null, periodStartDay: 1 }
    }
    return {
      currency: rows[0].currency as string,
      periodStartDay: normalizePeriodStartDay(rows[0].period_start_day),
    }
  } catch (error) {
    if (!isMissingPeriodStartDayColumn(error)) throw error
    const { rows } = await sql`
      SELECT currency FROM user_currency_preferences WHERE user_id = ${user_id}
    `
    return {
      currency: rows.length > 0 ? (rows[0].currency as string) : null,
      periodStartDay: 1,
    }
  }
}

async function updateUserCurrency(user_id: string, currency: string) {
  await sql`
    INSERT INTO user_currency_preferences (user_id, currency)
    VALUES (${user_id}, ${currency})
    ON CONFLICT (user_id) DO UPDATE SET currency = EXCLUDED.currency
  `
}

async function updatePeriodStartDay(user_id: string, day: number): Promise<number | null> {
  const { rowCount, rows } = await sql`
    UPDATE user_currency_preferences
    SET period_start_day = ${day}
    WHERE user_id = ${user_id}
    RETURNING period_start_day
  `
  if (!rowCount) return null
  return normalizePeriodStartDay(rows[0]?.period_start_day ?? day)
}
