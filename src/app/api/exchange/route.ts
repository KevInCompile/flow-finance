import { NextResponse } from 'next/server'
import { getSession } from '../session'
import { performExchange } from './function'
import { handleError } from '../utils/handleError'
import { exchangeSchema, parseOrThrow } from '../utils/validation'

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return handleError('Forbidden', 401)

  try {
    const form = await request.json()
    const parsed = parseOrThrow(exchangeSchema, form)
    const result = await performExchange({
      user_id: session?.user?.id!,
      fromAccountId: String(parsed.fromAccountId),
      toAccountId: String(parsed.toAccountId),
      value: String(parsed.value),
    })
    return NextResponse.json(
      {
        message: 'Exchange completed',
        result: { ...result, type: 'exchange' },
      },
      { status: 200 },
    )
  } catch (error) {
    return handleError(error)
  }
}
