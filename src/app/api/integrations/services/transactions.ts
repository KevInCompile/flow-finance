import { sql } from '@/lib/db'
import {
  listAccounts,
  listCategories,
  normalizeDate,
  parseValue,
  resolveAccountId,
  resolveCategoryId,
} from './resolve'

export type CreateTransactionInput = {
  userId: string
  type: 'expense' | 'income'
  value: unknown
  accountId?: number | string | null
  accountName?: string | null
  categoryId?: number | string | null
  categoryName?: string | null
  typeIncome?: string | null
  description?: string | null
  date?: string | null
  externalId?: string | null
}

export type PatchTransactionInput = {
  userId: string
  type: 'expense' | 'income'
  id?: number | string | null
  externalId?: string | null
  categoryId?: number | string | null
  categoryName?: string | null
  typeIncome?: string | null
}

function isUniqueViolation(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && (error as { code: string }).code === '23505'
}

async function fetchExpense(userId: string, id: number) {
  const { rows } = await sql`
    SELECT e.id, e.account_id, e.category_id, e.user_id, e.date_register, e.description, e.value,
           e.external_id, a.name AS account_name, c.name AS category_name, c.color
    FROM expenses e
    INNER JOIN accounts a ON e.account_id = a.id
    INNER JOIN categories c ON e.category_id = c.id
    WHERE e.id = ${id} AND e.user_id = ${userId}
    LIMIT 1
  `
  if (!rows[0]) return null
  return { ...rows[0], type: 'expense' as const }
}

async function fetchIncome(userId: string, id: number) {
  const { rows } = await sql`
    SELECT i.id, i.user_id, i.type_income, i.account_id, i.value, i.date AS date_register,
           i.external_id, a.name AS account_name
    FROM incomes i
    INNER JOIN accounts a ON i.account_id = a.id
    WHERE i.id = ${id} AND i.user_id = ${userId}
    LIMIT 1
  `
  if (!rows[0]) return null
  return { ...rows[0], type: 'income' as const }
}

async function findExpenseByExternalId(userId: string, externalId: string) {
  const { rows } = await sql`
    SELECT id FROM expenses WHERE user_id = ${userId} AND external_id = ${externalId} LIMIT 1
  `
  return rows[0]?.id as number | undefined
}

async function findIncomeByExternalId(userId: string, externalId: string) {
  const { rows } = await sql`
    SELECT id FROM incomes WHERE user_id = ${userId} AND external_id = ${externalId} LIMIT 1
  `
  return rows[0]?.id as number | undefined
}

export async function createTransaction(input: CreateTransactionInput) {
  const value = parseValue(input.value)
  if (value === null || value <= 0) {
    return { status: 400 as const, body: { error: 'value must be a positive number' } }
  }

  const account = await resolveAccountId(input.userId, input.accountId, input.accountName)
  if ('error' in account) {
    return {
      status: 400 as const,
      body: { error: account.error, availableAccounts: account.available },
    }
  }

  const date = normalizeDate(input.date)
  const externalId =
    input.externalId && String(input.externalId).trim() ? String(input.externalId).trim() : null
  const description = input.description?.toString().trim() || null

  if (input.type === 'expense') {
    const category = await resolveCategoryId(input.userId, input.categoryId, input.categoryName)
    if ('error' in category) {
      return {
        status: 400 as const,
        body: { error: category.error, availableCategories: category.available },
      }
    }

    if (externalId) {
      const existingId = await findExpenseByExternalId(input.userId, externalId)
      if (existingId) {
        const transaction = await fetchExpense(input.userId, existingId)
        return { status: 200 as const, body: { duplicate: true, transaction } }
      }
    }

    try {
      const { rows } = await sql`
        INSERT INTO expenses (account_id, category_id, user_id, description, value, date_register, external_id)
        VALUES (${account.id}, ${category.id}, ${input.userId}, ${description}, ${value}, ${date}, ${externalId})
        RETURNING id
      `
      const insertedId = rows[0].id as number
      await sql`
        UPDATE accounts
        SET value = value - ${value}
        WHERE id = ${account.id} AND user_id = ${input.userId}
      `
      const transaction = await fetchExpense(input.userId, insertedId)
      return { status: 201 as const, body: { duplicate: false, transaction } }
    } catch (error) {
      if (externalId && isUniqueViolation(error)) {
        const existingId = await findExpenseByExternalId(input.userId, externalId)
        if (existingId) {
          const transaction = await fetchExpense(input.userId, existingId)
          return { status: 200 as const, body: { duplicate: true, transaction } }
        }
      }
      throw error
    }
  }

  if (input.type === 'income') {
    const typeIncome = input.typeIncome?.toString().trim()
    if (!typeIncome) {
      return { status: 400 as const, body: { error: 'typeIncome is required for income transactions' } }
    }

    if (externalId) {
      const existingId = await findIncomeByExternalId(input.userId, externalId)
      if (existingId) {
        const transaction = await fetchIncome(input.userId, existingId)
        return { status: 200 as const, body: { duplicate: true, transaction } }
      }
    }

    try {
      const { rows } = await sql`
        INSERT INTO incomes (user_id, type_income, account_id, value, date, external_id)
        VALUES (${input.userId}, ${typeIncome}, ${account.id}, ${value}, ${date}, ${externalId})
        RETURNING id
      `
      const insertedId = rows[0].id as number
      await sql`
        UPDATE accounts
        SET value = value + ${value}
        WHERE id = ${account.id} AND user_id = ${input.userId}
      `
      const transaction = await fetchIncome(input.userId, insertedId)
      return { status: 201 as const, body: { duplicate: false, transaction } }
    } catch (error) {
      if (externalId && isUniqueViolation(error)) {
        const existingId = await findIncomeByExternalId(input.userId, externalId)
        if (existingId) {
          const transaction = await fetchIncome(input.userId, existingId)
          return { status: 200 as const, body: { duplicate: true, transaction } }
        }
      }
      throw error
    }
  }

  return { status: 400 as const, body: { error: 'type must be "expense" or "income"' } }
}

export async function patchTransaction(input: PatchTransactionInput) {
  const hasId = input.id !== undefined && input.id !== null && input.id !== ''
  const hasExternalId = Boolean(input.externalId && String(input.externalId).trim())

  if (!hasId && !hasExternalId) {
    return { status: 400 as const, body: { error: 'Provide id or externalId' } }
  }

  if (input.type === 'expense') {
    let expenseId: number | undefined
    if (hasId) {
      const id = Number(input.id)
      if (!Number.isFinite(id)) {
        return { status: 400 as const, body: { error: 'id must be a number' } }
      }
      expenseId = id
    } else {
      expenseId = await findExpenseByExternalId(input.userId, String(input.externalId).trim())
      if (!expenseId) {
        return { status: 404 as const, body: { error: 'Expense not found for externalId' } }
      }
    }

    const category = await resolveCategoryId(input.userId, input.categoryId, input.categoryName)
    if ('error' in category) {
      return {
        status: 400 as const,
        body: { error: category.error, availableCategories: category.available },
      }
    }

    const { rowCount } = await sql`
      UPDATE expenses
      SET category_id = ${category.id}
      WHERE id = ${expenseId} AND user_id = ${input.userId}
    `
    if (!rowCount) {
      return { status: 404 as const, body: { error: 'Expense not found' } }
    }

    const transaction = await fetchExpense(input.userId, expenseId)
    return { status: 200 as const, body: { transaction } }
  }

  if (input.type === 'income') {
    const typeIncome = input.typeIncome?.toString().trim()
    if (!typeIncome) {
      return { status: 400 as const, body: { error: 'typeIncome is required to update an income' } }
    }

    let incomeId: number | undefined
    if (hasId) {
      const id = Number(input.id)
      if (!Number.isFinite(id)) {
        return { status: 400 as const, body: { error: 'id must be a number' } }
      }
      incomeId = id
    } else {
      incomeId = await findIncomeByExternalId(input.userId, String(input.externalId).trim())
      if (!incomeId) {
        return { status: 404 as const, body: { error: 'Income not found for externalId' } }
      }
    }

    const { rowCount } = await sql`
      UPDATE incomes
      SET type_income = ${typeIncome}
      WHERE id = ${incomeId} AND user_id = ${input.userId}
    `
    if (!rowCount) {
      return { status: 404 as const, body: { error: 'Income not found' } }
    }

    const transaction = await fetchIncome(input.userId, incomeId)
    return { status: 200 as const, body: { transaction } }
  }

  return { status: 400 as const, body: { error: 'type must be "expense" or "income"' } }
}

export async function getIntegrationMetadata(userId: string, recentLimit = 20) {
  const [accounts, categories] = await Promise.all([listAccounts(userId), listCategories(userId)])

  const limit = Math.min(Math.max(Number(recentLimit) || 20, 1), 100)

  const { rows: recentExpenses } = await sql`
    SELECT e.id, e.value, e.description, e.date_register, e.external_id,
           e.account_id, e.category_id, a.name AS account_name, c.name AS category_name
    FROM expenses e
    INNER JOIN accounts a ON e.account_id = a.id
    INNER JOIN categories c ON e.category_id = c.id
    WHERE e.user_id = ${userId}
    ORDER BY e.date_register DESC, e.id DESC
    LIMIT ${limit}
  `

  const { rows: recentIncomes } = await sql`
    SELECT i.id, i.value, i.type_income, i.date AS date_register, i.external_id,
           i.account_id, a.name AS account_name
    FROM incomes i
    INNER JOIN accounts a ON i.account_id = a.id
    WHERE i.user_id = ${userId}
    ORDER BY i.date DESC, i.id DESC
    LIMIT ${limit}
  `

  return {
    accounts,
    categories,
    recent: {
      expenses: recentExpenses.map((row) => ({ ...row, type: 'expense' })),
      incomes: recentIncomes.map((row) => ({ ...row, type: 'income' })),
    },
  }
}
