import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import pg from 'pg'

const LOCAL_URL = 'postgresql://ghost:ghost@127.0.0.1:5432/ghost_finance'

const { userId } = vi.hoisted(() => {
  process.env.POSTGRES_URL = 'postgresql://ghost:ghost@127.0.0.1:5432/ghost_finance'
  return { userId: '11111111-1111-4111-8111-111111111111' }
})

vi.mock('@/app/api/session', () => ({
  getSession: async () => ({ user: { id: userId } }),
}))

import { deleteCategory } from '@/app/private/categories/actions/deleteCategory'
import { todayBogota } from './dates'
import { processFixedExpense } from './processor'
import { createFixedExpense } from './service'

async function localPostgresReady() {
  const client = new pg.Client({ connectionString: LOCAL_URL, connectionTimeoutMillis: 1000 })
  try {
    await client.connect()
    await client.query('SELECT 1')
    return true
  } catch {
    return false
  } finally {
    await client.end().catch(() => undefined)
  }
}

const ready = await localPostgresReady()

describe.skipIf(!ready)('category lock concurrency', () => {
  const pool = new pg.Pool({ connectionString: LOCAL_URL })
  let accountId = 0
  let categoryId = 0
  let dueExpenseId = 0

  beforeAll(async () => {
    await pool.query(`DELETE FROM users WHERE id = $1`, [userId])
    await pool.query(`INSERT INTO users (id, email, username) VALUES ($1, $2, $3)`, [
      userId,
      'category-lock@example.com',
      'Category Lock',
    ])
    const account = await pool.query(
      `INSERT INTO accounts (user_id, name, value, type) VALUES ($1, 'Main', 500000, 'main') RETURNING id`,
      [userId],
    )
    accountId = Number(account.rows[0].id)
    const category = await pool.query(
      `INSERT INTO categories (name, color, user_id, type) VALUES ('Servicios', '#eab308', $1, 'expense') RETURNING id`,
      [userId],
    )
    categoryId = Number(category.rows[0].id)
    const due = await pool.query(
      `INSERT INTO fixed_expenses (
         user_id, account_id, category_id, name, amount, amount_mode,
         frequency, anchor_day, start_date, auto_debit, status, next_due_date
       ) VALUES ($1, $2, $3, 'Internet', 1000, 'fixed', 'monthly', 1, $4, true, 'active', $4)
       RETURNING id`,
      [userId, accountId, categoryId, todayBogota()],
    )
    dueExpenseId = Number(due.rows[0].id)
  })

  afterAll(async () => {
    await pool.query(`DELETE FROM users WHERE id = $1`, [userId])
    await pool.end()
  })

  it('charges a due fixed expense while another fixed expense is created', async () => {
    for (let i = 0; i < 8; i++) {
      await pool.query(
        `UPDATE fixed_expenses SET next_due_date = $2, status = 'active' WHERE id = $1`,
        [dueExpenseId, todayBogota()],
      )
      await pool.query(`DELETE FROM fixed_expense_runs WHERE fixed_expense_id = $1`, [dueExpenseId])
      await pool.query(`UPDATE accounts SET value = 500000 WHERE id = $1`, [accountId])

      const created = createFixedExpense({
        userId,
        accountId,
        categoryId,
        name: `Streaming ${i}`,
        amount: 2000,
        amountMode: 'fixed',
        frequency: 'monthly',
        anchorDay: 12,
        startDate: todayBogota(),
        autoDebit: true,
      })
      const charged = processFixedExpense(dueExpenseId, { userId })

      const [createdResult, chargedResult] = await Promise.allSettled([created, charged])
      expect(createdResult.status, String((createdResult as PromiseRejectedResult).reason)).toBe(
        'fulfilled',
      )
      expect(chargedResult.status, String((chargedResult as PromiseRejectedResult).reason)).toBe(
        'fulfilled',
      )
    }

    const orphans = await pool.query(
      `SELECT id FROM fixed_expenses WHERE user_id = $1 AND category_id IS NULL`,
      [userId],
    )
    expect(orphans.rows).toHaveLength(0)
  })

  it('returns 409 when a fixed expense is created while the category is deleted', async () => {
    for (let i = 0; i < 8; i++) {
      await pool.query(`DELETE FROM expenses WHERE user_id = $1`, [userId])
      await pool.query(`DELETE FROM fixed_expenses WHERE user_id = $1`, [userId])
      await pool.query(`DELETE FROM categories WHERE user_id = $1`, [userId])
      const category = await pool.query(
        `INSERT INTO categories (name, color, user_id, type) VALUES ('Temporal', '#eab308', $1, 'expense') RETURNING id`,
        [userId],
      )
      const racingCategoryId = Number(category.rows[0].id)

      const created = createFixedExpense({
        userId,
        accountId,
        categoryId: racingCategoryId,
        name: `Race ${i}`,
        amount: 1500,
        amountMode: 'fixed',
        frequency: 'monthly',
        anchorDay: 8,
        startDate: todayBogota(),
        autoDebit: false,
      })
      const deleted = deleteCategory(racingCategoryId)
      const [createdResult, deletedResult] = await Promise.allSettled([created, deleted])

      expect(createdResult.status === 'rejected' || deletedResult.status === 'fulfilled').toBe(true)
      if (deletedResult.status === 'rejected') {
        throw deletedResult.reason
      }
      if (createdResult.status === 'rejected') {
        expect(String(createdResult.reason)).toContain('Category not found')
        expect(deletedResult.value).toEqual({ success: 'Categoria eliminada correctamente' })
      } else {
        expect(deletedResult.value).toMatchObject({ conflict: true, status: 409 })
      }

      const leftover = await pool.query(
        `SELECT f.id
         FROM fixed_expenses f
         LEFT JOIN categories c ON c.id = f.category_id
         WHERE f.user_id = $1 AND (f.category_id IS NULL OR c.id IS NULL)`,
        [userId],
      )
      expect(leftover.rows).toHaveLength(0)
    }
  })
})
