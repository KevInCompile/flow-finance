import { NextResponse } from 'next/server'
import { getParams } from '../utils/params'
import { authMiddleware } from '../middleware/auth'
import {
  DELETE_ACCOUNT,
  GET_ACCOUNTS,
  GET_LAST_ACCOUNT,
  INSERT_ACCOUNTS,
  UPDATE_ACCOUNT,
} from './services/accounts.service'
import { handleError } from '../utils/handleError'
import { handleSuccess } from '../utils/handleSuccess'
import { accountCreateSchema, accountUpdateSchema, parseOrThrow } from '../utils/validation'

export const POST = authMiddleware(async (request, session) => {
  try {
    const form = await request.formData()
    const { name, value, type } = getParams(form)
    const parsed = parseOrThrow(accountCreateSchema, { name, value, type })

    await INSERT_ACCOUNTS({
      user_id: session.user?.id,
      name: parsed.name,
      value: parsed.value,
      type: parsed.type ?? undefined,
    })
    const { rows } = await GET_LAST_ACCOUNT(session.user?.id!)
    return NextResponse.json({ message: 'account inserted', result: rows[0] }, { status: 200 })
  } catch (error) {
    return handleError(error)
  }
})

export const GET = authMiddleware(async (_, session) => {
  try {
    const { rows } = await GET_ACCOUNTS(session?.user?.id!)
    return NextResponse.json({ result: rows }, { status: 200 })
  } catch (error) {
    return handleError(error)
  }
})

export const PUT = authMiddleware(async (request, session) => {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return handleError('Id is missing')

  try {
    const body = await request.json()
    const { name, value } = parseOrThrow(accountUpdateSchema, body)
    await UPDATE_ACCOUNT({ id, user_id: session.user?.id, name, value })
    return handleSuccess('Account updated')
  } catch (error) {
    return handleError(error)
  }
})

export const DELETE = authMiddleware(async (request, session) => {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')

  if (!id) return handleError('Id is missing')
  try {
    await DELETE_ACCOUNT({ id, user_id: session.user?.id })
    return handleSuccess('Account deleted')
  } catch (error) {
    return handleError(error)
  }
})
