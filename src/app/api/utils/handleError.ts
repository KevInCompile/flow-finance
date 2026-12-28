import { NextResponse } from 'next/server'

const SAFE_CLIENT_MESSAGES = new Set([
  'Id is missing',
  'Id is required',
  'Unauthorized',
  'Forbidden',
  'name, value is required',
  'Account not found',
  'Account and category are required',
  'Category not found',
  'Expense not found',
  'Income not found',
  'Payment not found',
  'Deuda no encontrada',
  'amount, accountId, and savingGoalId are required',
  'All dates are required',
  'La suma de capital e intereses debe ser igual al valor del pago',
  'Escribe un salario mayor a cero',
  'La fecha de ingreso no es válida',
  'Elige una frecuencia de pago',
  'Invalid request',
  'Validation failed',
])

function clientMessage(error: unknown): string {
  if (typeof error === 'string') {
    if (SAFE_CLIENT_MESSAGES.has(error) || error.startsWith('Validation failed')) {
      return error
    }
    return 'Something went wrong'
  }

  if (error instanceof Error) {
    if (SAFE_CLIENT_MESSAGES.has(error.message) || error.message.startsWith('Validation failed')) {
      return error.message.slice(0, 200)
    }
  }

  return 'Something went wrong'
}

export const handleError = (error: unknown, status?: number) => {
  console.error('[api]', error)

  const message = clientMessage(error)
  const isClientFacing =
    typeof error === 'string' ||
    (error instanceof Error &&
      (SAFE_CLIENT_MESSAGES.has(error.message) || error.message.startsWith('Validation failed')))

  const resolvedStatus = status ?? (isClientFacing ? 400 : 500)

  return NextResponse.json({ error: message }, { status: resolvedStatus })
}
