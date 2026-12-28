import { withTransaction } from '@/lib/db'
import {
  DELETE_EXPENSE,
  INSERT_EXPENSE,
  RETURN_EXPENSE,
  SELECT_EXPENSES,
  SELECT_EXPENSES_ACCOUNTS,
  UPDATE_ACCOUNT_EXPENSE,
  VERIFY_ACCOUNT_OWNERSHIP,
  VERIFY_CATEGORY_OWNERSHIP,
} from './services/expenses.service'
import { expenseModel } from './models/insert.model'

export async function insertExpense(form: expenseModel) {
  const { user_id, value: valueString, accountid, categoryid, description, date } = form
  if (!user_id) {
    throw new Error('Unauthorized')
  }
  const accountId = Number(accountid)
  const categoryId = Number(categoryid)
  if (!Number.isInteger(accountId) || accountId <= 0 || !Number.isInteger(categoryId) || categoryId <= 0) {
    throw new Error('Account and category are required')
  }
  const ownedAccountId = String(accountId)
  const ownedCategoryId = String(categoryId)

  const value =
    typeof valueString === 'number' ? valueString : parseFloat(String(valueString).replace(/,/g, ''))
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error('Validation failed')
  }
  const dateRegister = /^\d{4}-\d{2}-\d{2}$/.test(date ?? '') ? date : new Date().toISOString().slice(0, 10)

  return withTransaction(async (query) => {
    const account = await VERIFY_ACCOUNT_OWNERSHIP(ownedAccountId, user_id, query)
    if (!account.rowCount) {
      throw new Error('Account not found')
    }

    const category = await VERIFY_CATEGORY_OWNERSHIP(ownedCategoryId, user_id, query)
    if (!category.rowCount) {
      throw new Error('Category not found')
    }

    await INSERT_EXPENSE(
      {
        accountid: ownedAccountId,
        categoryid: ownedCategoryId,
        user_id,
        description,
        value,
        date: dateRegister,
      },
      query,
    )

    const updated = await UPDATE_ACCOUNT_EXPENSE(
      { accountid: ownedAccountId, value, user_id },
      query,
    )
    if (!updated.rowCount) {
      throw new Error('Account not found')
    }

    const { rows } = await SELECT_EXPENSES_ACCOUNTS(user_id, query)
    return rows[0]
  })
}

export async function deleteExpense(id: string, user_id: string | null | undefined) {
  if (!user_id) {
    throw new Error('Unauthorized')
  }

  await withTransaction(async (query) => {
    const { rows } = await SELECT_EXPENSES(id, user_id, query)
    const expense = rows[0]
    if (!expense) {
      throw new Error('Expense not found')
    }

    if (expense.value) {
      const refunded = await RETURN_EXPENSE(
        { value: expense.value, account_id: expense.account_id, user_id },
        query,
      )
      if (!refunded.rowCount) {
        throw new Error('Account not found')
      }
    }

    const deleted = await DELETE_EXPENSE({ id: expense.id, user_id }, query)
    if (!deleted.rowCount) {
      throw new Error('Expense not found')
    }
  })
}
