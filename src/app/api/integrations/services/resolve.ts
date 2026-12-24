import { sql } from '@/lib/db'

export type AccountRow = {
  id: number
  name: string | null
  type: string | null
  value: string | number | null
}

export type CategoryRow = {
  id: number
  name: string | null
  color: string | null
}

export async function listAccounts(userId: string): Promise<AccountRow[]> {
  const { rows } = await sql`
    SELECT id, name, type, value
    FROM accounts
    WHERE user_id = ${userId}
    ORDER BY
      CASE type
        WHEN 'main' THEN 1
        WHEN 'savings' THEN 2
        WHEN 'investment' THEN 3
        ELSE 4
      END,
      id
  `
  return rows as AccountRow[]
}

export async function listCategories(userId: string): Promise<CategoryRow[]> {
  const { rows } = await sql`
    SELECT id, name, color
    FROM categories
    WHERE user_id = ${userId}
    ORDER BY name, id
  `
  return rows as CategoryRow[]
}

export async function resolveAccountId(
  userId: string,
  accountId?: number | string | null,
  accountName?: string | null,
): Promise<{ id: number } | { error: string; available: AccountRow[] }> {
  if (accountId !== undefined && accountId !== null && accountId !== '') {
    const id = Number(accountId)
    if (!Number.isFinite(id)) {
      return { error: 'accountId must be a number', available: await listAccounts(userId) }
    }
    const { rows } = await sql`
      SELECT id FROM accounts WHERE id = ${id} AND user_id = ${userId} LIMIT 1
    `
    if (!rows[0]) {
      return { error: `Account id ${id} not found for this user`, available: await listAccounts(userId) }
    }
    return { id: rows[0].id as number }
  }

  if (accountName && String(accountName).trim()) {
    const name = String(accountName).trim()
    const { rows } = await sql`
      SELECT id FROM accounts
      WHERE user_id = ${userId} AND lower(name) = lower(${name})
      LIMIT 1
    `
    if (!rows[0]) {
      return {
        error: `Account name "${name}" not found for this user`,
        available: await listAccounts(userId),
      }
    }
    return { id: rows[0].id as number }
  }

  return {
    error: 'Provide accountId or accountName',
    available: await listAccounts(userId),
  }
}

export async function resolveCategoryId(
  userId: string,
  categoryId?: number | string | null,
  categoryName?: string | null,
): Promise<{ id: number } | { error: string; available: CategoryRow[] }> {
  if (categoryId !== undefined && categoryId !== null && categoryId !== '') {
    const id = Number(categoryId)
    if (!Number.isFinite(id)) {
      return { error: 'categoryId must be a number', available: await listCategories(userId) }
    }
    const { rows } = await sql`
      SELECT id FROM categories WHERE id = ${id} AND user_id = ${userId} LIMIT 1
    `
    if (!rows[0]) {
      return {
        error: `Category id ${id} not found for this user`,
        available: await listCategories(userId),
      }
    }
    return { id: rows[0].id as number }
  }

  if (categoryName && String(categoryName).trim()) {
    const name = String(categoryName).trim()
    const { rows } = await sql`
      SELECT id FROM categories
      WHERE user_id = ${userId} AND lower(name) = lower(${name})
      LIMIT 1
    `
    if (!rows[0]) {
      return {
        error: `Category name "${name}" not found for this user`,
        available: await listCategories(userId),
      }
    }
    return { id: rows[0].id as number }
  }

  return {
    error: 'Provide categoryId or categoryName',
    available: await listCategories(userId),
  }
}

export function normalizeDate(date?: string | null) {
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) return date
  return new Date().toISOString().slice(0, 10)
}

export function parseValue(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = parseFloat(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}
