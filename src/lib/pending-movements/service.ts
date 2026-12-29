import { sql, withTransaction, type Sql } from '@/lib/db'
import {
  rememberMerchantCategory,
  suggestCategory,
  type AiCallBudget,
} from './category'
import {
  decideDedupe,
  findDedupeCandidates,
  mapPendingRow,
  merchantKeyFromFields,
} from './dedupe'
import { dateColumnToYmd } from './date-column'
import { extractMerchantFromDescription } from './merchant'
import { isPendingSchemaMissing } from './schema'
import type {
  PendingMovementPublic,
  PendingMovementRow,
  PossibleDuplicateInfo,
  StageMovementInput,
  StageMovementResult,
} from './types'
import { MAX_PENDING_PER_USER } from './types'
import {
  isPendingMovementDateInRange,
  PENDING_AMOUNT_MAX,
} from '@/app/api/utils/validation'

/**
 * Rejects a client-sent category that is missing or wrong type.
 * Clears an invalid category that was already stored on the pending row.
 */
async function resolveOwnedCategory(
  query: Sql,
  input: {
    userId: string
    direction: 'expense' | 'income'
    categoryId: number | null
    fromPatch: boolean
  },
): Promise<{ categoryId: number | null }> {
  if (input.categoryId == null) return { categoryId: null }

  const category = await query`
    SELECT id, type FROM categories
    WHERE id = ${input.categoryId} AND user_id = ${input.userId}
  `
  if (!category.rows[0]) {
    if (input.fromPatch) throw new Error('Category not found')
    return { categoryId: null }
  }
  if (String(category.rows[0].type) !== input.direction) {
    if (input.fromPatch) throw new Error('Validation failed: category type mismatch')
    return { categoryId: null }
  }
  return { categoryId: input.categoryId }
}

function toPublic(
  row: PendingMovementRow,
  extras: {
    accountName?: string | null
    categoryName?: string | null
    possibleDuplicate?: PossibleDuplicateInfo | null
  } = {},
): PendingMovementPublic {
  return {
    id: row.id,
    direction: row.direction,
    amount: Number(row.amount),
    description: row.description,
    merchant: row.merchant,
    movementDate: row.movement_date,
    accountId: row.account_id,
    accountName: extras.accountName ?? null,
    categoryId: row.category_id,
    categoryName: extras.categoryName ?? null,
    categorySource: row.category_source,
    source: row.source,
    cardHint: row.card_hint,
    status: row.status,
    possibleDuplicateOf: row.possible_duplicate_of,
    possibleDuplicate: extras.possibleDuplicate ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

async function loadNameExtras(
  query: Sql,
  row: PendingMovementRow,
): Promise<{
  accountName: string | null
  categoryName: string | null
  possibleDuplicate: PossibleDuplicateInfo | null
}> {
  let accountName: string | null = null
  let categoryName: string | null = null
  let possibleDuplicate: PossibleDuplicateInfo | null = null

  if (row.account_id != null) {
    const account = await query`
      SELECT name FROM accounts
      WHERE id = ${row.account_id} AND user_id = ${row.user_id}
      LIMIT 1
    `
    accountName = account.rows[0] ? String(account.rows[0].name) : null
  }

  if (row.category_id != null) {
    const category = await query`
      SELECT name FROM categories
      WHERE id = ${row.category_id} AND user_id = ${row.user_id}
      LIMIT 1
    `
    categoryName = category.rows[0] ? String(category.rows[0].name) : null
  }

  if (row.possible_duplicate_of != null) {
    const dup = await query`
      SELECT id, description, amount, movement_date::text AS movement_date, status
      FROM pending_movements
      WHERE id = ${row.possible_duplicate_of} AND user_id = ${row.user_id}
      LIMIT 1
    `
    if (dup.rows[0]) {
      possibleDuplicate = {
        id: Number(dup.rows[0].id),
        description: String(dup.rows[0].description ?? ''),
        amount: Number(dup.rows[0].amount),
        movementDate: dateColumnToYmd(dup.rows[0].movement_date),
        status: String(dup.rows[0].status) as PendingMovementRow['status'],
      }
    } else {
      possibleDuplicate = {
        id: row.possible_duplicate_of,
        description: '',
        amount: 0,
        movementDate: '',
        status: 'confirmed',
      }
    }
  }

  return { accountName, categoryName, possibleDuplicate }
}

async function alreadyKnownExternalId(
  query: Sql,
  userId: string,
  externalId: string,
): Promise<boolean> {
  const pending = await query`
    SELECT id FROM pending_movements
    WHERE user_id = ${userId} AND external_id = ${externalId}
    LIMIT 1
  `
  if (pending.rows[0]) return true

  const expense = await query`
    SELECT id FROM expenses
    WHERE user_id = ${userId} AND external_id = ${externalId}
    LIMIT 1
  `
  if (expense.rows[0]) return true

  const income = await query`
    SELECT id FROM incomes
    WHERE user_id = ${userId} AND external_id = ${externalId}
    LIMIT 1
  `
  return Boolean(income.rows[0])
}

export type StagePendingOptions = StageMovementInput & {
  defaultCategoryId?: number | null
  /** Mutable AI call budget for a sync batch (decremented on each AI attempt). */
  aiBudget?: AiCallBudget
}

export async function stagePendingMovement(
  input: StagePendingOptions,
): Promise<StageMovementResult> {
  try {
    return await stagePendingMovementInner(input)
  } catch (error) {
    if (isPendingSchemaMissing(error)) {
      return { kind: 'skipped', reason: 'schema_missing' }
    }
    throw error
  }
}

function isValidPendingAmount(amount: number): boolean {
  if (!Number.isFinite(amount) || amount < 0.01 || amount > PENDING_AMOUNT_MAX) return false
  return Number(amount.toFixed(2)) === amount
}

async function stagePendingMovementInner(
  input: StagePendingOptions,
): Promise<StageMovementResult> {
  if (!isValidPendingAmount(input.amount)) {
    return { kind: 'skipped', reason: 'invalid' }
  }

  const description = String(input.description || '').trim().slice(0, 100)
  // Explicit null from parsers must not invent a merchant from the movement class text.
  const merchant =
    input.merchant !== undefined
      ? input.merchant
        ? String(input.merchant).trim().slice(0, 100)
        : null
      : extractMerchantFromDescription(description)
  const merchantKey = merchantKeyFromFields(merchant)
  const movementDate = dateColumnToYmd(input.movementDate)
  if (!isPendingMovementDateInRange(movementDate)) {
    return { kind: 'skipped', reason: 'invalid' }
  }

  const externalId = input.externalId?.trim() || null
  if (externalId && (await alreadyKnownExternalId(sql, input.userId, externalId))) {
    return { kind: 'skipped', reason: 'external_id' }
  }

  const pendingCount = await countPendingMovements(input.userId)
  if (pendingCount >= MAX_PENDING_PER_USER) {
    return { kind: 'skipped', reason: 'pending_limit' }
  }

  // Resolve category outside the write transaction so AI never holds a DB lock.
  // Caller-provided categoryId is never overwritten.
  // Skipped above for external_id / pending_limit so AI quota is not spent on no-ops.
  let categoryId = input.categoryId ?? null
  let categorySource = input.categorySource ?? null
  if (categoryId == null) {
    const suggestion = await suggestCategory(sql, {
      userId: input.userId,
      direction: input.direction,
      description,
      merchant,
      merchantKey,
      amount: input.amount,
      defaultCategoryId: input.defaultCategoryId ?? null,
      aiBudget: input.aiBudget,
    })
    categoryId = suggestion.categoryId
    categorySource = suggestion.source
  }

  return withTransaction(async (query) => {
    if (externalId && (await alreadyKnownExternalId(query, input.userId, externalId))) {
      return { kind: 'skipped', reason: 'external_id' }
    }

    const candidates = await findDedupeCandidates(query, {
      userId: input.userId,
      direction: input.direction,
      amount: input.amount,
      movementDate,
    })
    const decision = decideDedupe({
      source: input.source,
      merchantKey,
      candidates,
    })

    const possibleDuplicateOf = decision.action === 'flag' ? decision.matchId : null

    try {
      const inserted = await query`
        INSERT INTO pending_movements (
          user_id, direction, amount, description, merchant, merchant_key,
          movement_date, account_id, category_id, category_source,
          source, external_id, card_hint, possible_duplicate_of
        )
        VALUES (
          ${input.userId},
          ${input.direction},
          ${input.amount},
          ${description || merchant || 'Movimiento'},
          ${merchant},
          ${merchantKey},
          ${movementDate},
          ${input.accountId ?? null},
          ${categoryId},
          ${categorySource},
          ${input.source},
          ${externalId},
          ${input.cardHint?.slice(0, 32) ?? null},
          ${possibleDuplicateOf}
        )
        RETURNING
          id, user_id, direction, amount, description, merchant, merchant_key,
          movement_date::text AS movement_date, account_id, category_id, category_source,
          source, external_id, card_hint, status, possible_duplicate_of,
          confirmed_expense_id, confirmed_income_id, created_at, updated_at, resolved_at
      `
      const row = mapPendingRow(inserted.rows[0] as Record<string, unknown>)
      if (possibleDuplicateOf != null) {
        return { kind: 'duplicate_flagged', row }
      }
      return { kind: 'created', row }
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      if (externalId && /unique|duplicate/i.test(message)) {
        return { kind: 'skipped', reason: 'external_id' }
      }
      throw error
    }
  })
}

export async function listPendingMovements(
  userId: string,
  options: { status?: 'pending' | 'all' } = {},
): Promise<PendingMovementPublic[]> {
  try {
    const status = options.status ?? 'pending'
    const result =
      status === 'all'
        ? await sql`
            SELECT
              p.id, p.user_id, p.direction, p.amount, p.description, p.merchant, p.merchant_key,
              p.movement_date::text AS movement_date, p.account_id, p.category_id, p.category_source,
              p.source, p.external_id, p.card_hint, p.status, p.possible_duplicate_of,
              p.confirmed_expense_id, p.confirmed_income_id, p.created_at, p.updated_at, p.resolved_at,
              a.name AS account_name,
              c.name AS category_name,
              d.id AS dup_id,
              d.description AS dup_description,
              d.amount AS dup_amount,
              d.movement_date::text AS dup_movement_date,
              d.status AS dup_status
            FROM pending_movements p
            LEFT JOIN accounts a ON a.id = p.account_id AND a.user_id = p.user_id
            LEFT JOIN categories c ON c.id = p.category_id AND c.user_id = p.user_id
            LEFT JOIN pending_movements d
              ON d.id = p.possible_duplicate_of AND d.user_id = p.user_id
            WHERE p.user_id = ${userId}
            ORDER BY p.created_at DESC, p.id DESC
            LIMIT ${MAX_PENDING_PER_USER}
          `
        : await sql`
            SELECT
              p.id, p.user_id, p.direction, p.amount, p.description, p.merchant, p.merchant_key,
              p.movement_date::text AS movement_date, p.account_id, p.category_id, p.category_source,
              p.source, p.external_id, p.card_hint, p.status, p.possible_duplicate_of,
              p.confirmed_expense_id, p.confirmed_income_id, p.created_at, p.updated_at, p.resolved_at,
              a.name AS account_name,
              c.name AS category_name,
              d.id AS dup_id,
              d.description AS dup_description,
              d.amount AS dup_amount,
              d.movement_date::text AS dup_movement_date,
              d.status AS dup_status
            FROM pending_movements p
            LEFT JOIN accounts a ON a.id = p.account_id AND a.user_id = p.user_id
            LEFT JOIN categories c ON c.id = p.category_id AND c.user_id = p.user_id
            LEFT JOIN pending_movements d
              ON d.id = p.possible_duplicate_of AND d.user_id = p.user_id
            WHERE p.user_id = ${userId} AND p.status = 'pending'
            ORDER BY p.created_at DESC, p.id DESC
            LIMIT ${MAX_PENDING_PER_USER}
          `

    const items: PendingMovementPublic[] = []
    for (const raw of result.rows) {
      const row = mapPendingRow(raw as Record<string, unknown>)
      let possibleDuplicate: PossibleDuplicateInfo | null = null
      if (row.possible_duplicate_of != null) {
        if (raw.dup_id != null) {
          possibleDuplicate = {
            id: Number(raw.dup_id),
            description: String(raw.dup_description ?? ''),
            amount: Number(raw.dup_amount),
            movementDate: dateColumnToYmd(raw.dup_movement_date),
            status: String(raw.dup_status) as PendingMovementRow['status'],
          }
        } else {
          possibleDuplicate = {
            id: row.possible_duplicate_of,
            description: '',
            amount: 0,
            movementDate: '',
            status: 'confirmed',
          }
        }
      }
      items.push(
        toPublic(row, {
          accountName: raw.account_name == null ? null : String(raw.account_name),
          categoryName: raw.category_name == null ? null : String(raw.category_name),
          possibleDuplicate,
        }),
      )
    }
    return items
  } catch (error) {
    if (isPendingSchemaMissing(error)) return []
    throw error
  }
}

export async function countPendingMovements(userId: string): Promise<number> {
  try {
    const result = await sql`
      SELECT COUNT(*)::int AS count
      FROM pending_movements
      WHERE user_id = ${userId} AND status = 'pending'
    `
    return Number(result.rows[0]?.count ?? 0)
  } catch (error) {
    if (isPendingSchemaMissing(error)) return 0
    throw error
  }
}

export type UpdatePendingInput = {
  amount?: number
  description?: string
  movementDate?: string
  accountId?: number | null
  categoryId?: number | null
  merchant?: string | null
}

export async function updatePendingMovement(
  id: number,
  userId: string,
  patch: UpdatePendingInput,
): Promise<PendingMovementPublic> {
  return withTransaction(async (query) => {
    const existing = await query`
      SELECT
        id, user_id, direction, amount, description, merchant, merchant_key,
        movement_date::text AS movement_date, account_id, category_id, category_source,
        source, external_id, card_hint, status, possible_duplicate_of,
        confirmed_expense_id, confirmed_income_id, created_at, updated_at, resolved_at
      FROM pending_movements
      WHERE id = ${id} AND user_id = ${userId}
      FOR UPDATE
    `
    const row = existing.rows[0] as Record<string, unknown> | undefined
    if (!row) throw new Error('Not found')
    if (String(row.status) !== 'pending') {
      throw new Error('Validation failed: movement is not pending')
    }

    const amount = patch.amount != null ? Number(patch.amount) : Number(row.amount)
    if (!isValidPendingAmount(amount)) {
      throw new Error('Validation failed')
    }

    const description =
      patch.description != null
        ? String(patch.description).trim().slice(0, 100)
        : String(row.description ?? '')

    const movementDate =
      patch.movementDate != null
        ? dateColumnToYmd(patch.movementDate)
        : dateColumnToYmd(row.movement_date)
    if (!isPendingMovementDateInRange(movementDate)) {
      throw new Error('Validation failed: Invalid date')
    }

    const accountId =
      patch.accountId !== undefined
        ? patch.accountId
        : row.account_id == null
          ? null
          : Number(row.account_id)

    if (accountId != null) {
      const account = await query`
        SELECT id FROM accounts WHERE id = ${accountId} AND user_id = ${userId}
      `
      if (!account.rows[0]) throw new Error('Account not found')
    }

    const direction = String(row.direction) as 'expense' | 'income'
    const resolved = await resolveOwnedCategory(query, {
      userId,
      direction,
      categoryId:
        patch.categoryId !== undefined
          ? patch.categoryId
          : row.category_id == null
            ? null
            : Number(row.category_id),
      fromPatch: patch.categoryId !== undefined,
    })
    let categoryId = resolved.categoryId
    let categorySource =
      (row.category_source as PendingMovementRow['category_source']) ?? null
    if (patch.categoryId !== undefined) {
      categorySource = categoryId != null ? 'learned' : null
    } else if (categoryId == null) {
      categorySource = null
    }

    const merchant =
      patch.merchant !== undefined
        ? patch.merchant
          ? String(patch.merchant).trim().slice(0, 100)
          : null
        : row.merchant == null
          ? null
          : String(row.merchant)
    const merchantKey = merchantKeyFromFields(merchant)

    if (patch.categoryId != null && merchantKey) {
      await rememberMerchantCategory(query, userId, merchantKey, patch.categoryId)
    }

    const updated = await query`
      UPDATE pending_movements
      SET
        amount = ${amount},
        description = ${description},
        merchant = ${merchant},
        merchant_key = ${merchantKey},
        movement_date = ${movementDate},
        account_id = ${accountId},
        category_id = ${categoryId},
        category_source = ${categorySource},
        updated_at = NOW()
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING
        id, user_id, direction, amount, description, merchant, merchant_key,
        movement_date::text AS movement_date, account_id, category_id, category_source,
        source, external_id, card_hint, status, possible_duplicate_of,
        confirmed_expense_id, confirmed_income_id, created_at, updated_at, resolved_at
    `
    const mapped = mapPendingRow(updated.rows[0] as Record<string, unknown>)
    const extras = await loadNameExtras(query, mapped)
    return toPublic(mapped, extras)
  })
}

export async function discardPendingMovement(
  id: number,
  userId: string,
): Promise<PendingMovementPublic> {
  return withTransaction(async (query) => {
    const existing = await query`
      SELECT
        id, user_id, direction, amount, description, merchant, merchant_key,
        movement_date::text AS movement_date, account_id, category_id, category_source,
        source, external_id, card_hint, status, possible_duplicate_of,
        confirmed_expense_id, confirmed_income_id, created_at, updated_at, resolved_at
      FROM pending_movements
      WHERE id = ${id} AND user_id = ${userId}
      FOR UPDATE
    `
    if (!existing.rows[0]) throw new Error('Not found')
    if (String(existing.rows[0].status) !== 'pending') {
      throw new Error('already_resolved')
    }

    const updated = await query`
      UPDATE pending_movements
      SET status = 'discarded', resolved_at = NOW(), updated_at = NOW()
      WHERE id = ${id} AND user_id = ${userId} AND status = 'pending'
      RETURNING
        id, user_id, direction, amount, description, merchant, merchant_key,
        movement_date::text AS movement_date, account_id, category_id, category_source,
        source, external_id, card_hint, status, possible_duplicate_of,
        confirmed_expense_id, confirmed_income_id, created_at, updated_at, resolved_at
    `
    if (!updated.rows[0]) throw new Error('Validation failed: movement is not pending')
    const mapped = mapPendingRow(updated.rows[0] as Record<string, unknown>)
    const extras = await loadNameExtras(query, mapped)
    return toPublic(mapped, extras)
  })
}

export type ConfirmPendingInput = UpdatePendingInput & {
  acceptPossibleDuplicate?: boolean
}

export async function confirmPendingMovement(
  id: number,
  userId: string,
  patch: ConfirmPendingInput = {},
): Promise<PendingMovementPublic> {
  const confirmed = await withTransaction(async (query) => {
    const existing = await query`
      SELECT
        id, user_id, direction, amount, description, merchant, merchant_key,
        movement_date::text AS movement_date, account_id, category_id, category_source,
        source, external_id, card_hint, status, possible_duplicate_of,
        confirmed_expense_id, confirmed_income_id, created_at, updated_at, resolved_at
      FROM pending_movements
      WHERE id = ${id} AND user_id = ${userId}
      FOR UPDATE
    `
    const row = existing.rows[0] as Record<string, unknown> | undefined
    if (!row) throw new Error('Not found')

    if (String(row.status) !== 'pending') {
      throw new Error('already_resolved')
    }

    if (row.possible_duplicate_of != null && !patch.acceptPossibleDuplicate) {
      throw new Error('Validation failed: possible_duplicate')
    }

    const direction = String(row.direction) as 'expense' | 'income'

    const amount = patch.amount != null ? Number(patch.amount) : Number(row.amount)
    if (!isValidPendingAmount(amount)) {
      throw new Error('Validation failed')
    }

    const description =
      patch.description != null
        ? String(patch.description).trim().slice(0, 100)
        : String(row.description ?? '').slice(0, 100)

    const movementDate =
      patch.movementDate != null
        ? dateColumnToYmd(patch.movementDate)
        : dateColumnToYmd(row.movement_date)
    if (!isPendingMovementDateInRange(movementDate)) {
      throw new Error('Validation failed: Invalid date')
    }

    const accountId =
      patch.accountId !== undefined
        ? patch.accountId
        : row.account_id == null
          ? null
          : Number(row.account_id)
    if (accountId == null) throw new Error('Account not found')

    const account = await query`
      SELECT id, value FROM accounts
      WHERE id = ${accountId} AND user_id = ${userId}
      FOR UPDATE
    `
    if (!account.rows[0]) throw new Error('Account not found')

    const resolved = await resolveOwnedCategory(query, {
      userId,
      direction,
      categoryId:
        patch.categoryId !== undefined
          ? patch.categoryId
          : row.category_id == null
            ? null
            : Number(row.category_id),
      fromPatch: patch.categoryId !== undefined,
    })
    const categoryId = resolved.categoryId
    const categorySource =
      patch.categoryId !== undefined
        ? categoryId != null
          ? 'learned'
          : null
        : categoryId == null
          ? null
          : ((row.category_source as PendingMovementRow['category_source']) ?? null)

    if (direction === 'expense' && categoryId == null) {
      throw new Error('Category not found')
    }

    const merchant =
      patch.merchant !== undefined
        ? patch.merchant
          ? String(patch.merchant).trim().slice(0, 100)
          : null
        : row.merchant == null
          ? null
          : String(row.merchant)
    const merchantKey = merchantKeyFromFields(merchant)

    const externalId =
      (row.external_id == null ? null : String(row.external_id)) || `pending:${id}`

    let expenseId: number | null = null
    let incomeId: number | null = null

    if (direction === 'expense') {
      const inserted = await query`
        INSERT INTO expenses (
          account_id, category_id, user_id, description, value, date_register, external_id
        )
        VALUES (
          ${accountId},
          ${categoryId},
          ${userId},
          ${description},
          ${amount},
          ${movementDate},
          ${externalId}
        )
        ON CONFLICT (user_id, external_id) WHERE external_id IS NOT NULL
        DO NOTHING
        RETURNING id
      `

      expenseId = (inserted.rows[0]?.id as number | undefined) ?? null
      if (expenseId == null) {
        const existingExpense = await query`
          SELECT id FROM expenses
          WHERE user_id = ${userId} AND external_id = ${externalId}
          LIMIT 1
        `
        expenseId = (existingExpense.rows[0]?.id as number | undefined) ?? null
        if (expenseId == null) throw new Error('Failed to create expense')
      } else {
        const deducted = await query`
          UPDATE accounts
          SET value = value - ${amount}
          WHERE id = ${accountId} AND user_id = ${userId}
          RETURNING id
        `
        if (!deducted.rows[0]) throw new Error('Account not found')
      }

      await rememberMerchantCategory(query, userId, merchantKey, categoryId!)
    } else {
      const incomeType = description.slice(0, 50) || 'Ingreso'
      const inserted = await query`
        INSERT INTO incomes (
          user_id, type_income, account_id, value, date, external_id
        )
        VALUES (
          ${userId},
          ${incomeType},
          ${accountId},
          ${amount},
          ${movementDate},
          ${externalId}
        )
        ON CONFLICT (user_id, external_id) WHERE external_id IS NOT NULL
        DO NOTHING
        RETURNING id
      `

      incomeId = (inserted.rows[0]?.id as number | undefined) ?? null
      if (incomeId == null) {
        const existingIncome = await query`
          SELECT id FROM incomes
          WHERE user_id = ${userId} AND external_id = ${externalId}
          LIMIT 1
        `
        incomeId = (existingIncome.rows[0]?.id as number | undefined) ?? null
        if (incomeId == null) throw new Error('Failed to create income')
      } else {
        const credited = await query`
          UPDATE accounts
          SET value = value + ${amount}
          WHERE id = ${accountId} AND user_id = ${userId}
          RETURNING id
        `
        if (!credited.rows[0]) throw new Error('Account not found')
      }

      if (categoryId != null) {
        await rememberMerchantCategory(query, userId, merchantKey, categoryId)
      }
    }

    const updated = await query`
      UPDATE pending_movements
      SET
        amount = ${amount},
        description = ${description},
        merchant = ${merchant},
        merchant_key = ${merchantKey},
        movement_date = ${movementDate},
        account_id = ${accountId},
        category_id = ${categoryId},
        category_source = ${categorySource},
        status = 'confirmed',
        confirmed_expense_id = ${expenseId},
        confirmed_income_id = ${incomeId},
        resolved_at = NOW(),
        updated_at = NOW()
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING
        id, user_id, direction, amount, description, merchant, merchant_key,
        movement_date::text AS movement_date, account_id, category_id, category_source,
        source, external_id, card_hint, status, possible_duplicate_of,
        confirmed_expense_id, confirmed_income_id, created_at, updated_at, resolved_at
    `
    const mapped = mapPendingRow(updated.rows[0] as Record<string, unknown>)
    const extras = await loadNameExtras(query, mapped)
    return toPublic(mapped, extras)
  })

  return confirmed
}

/** Resolve Atajo account without guessing among many accounts. */
export async function resolveShortcutAccountId(
  userId: string,
  cardHint: string | null,
): Promise<number | null> {
  const accounts = await sql`
    SELECT id FROM accounts
    WHERE user_id = ${userId}
    ORDER BY id ASC
  `
  if (accounts.rows.length === 1) {
    return Number(accounts.rows[0].id)
  }
  if (accounts.rows.length === 0) return null

  if (!cardHint) return null

  const linked = await sql`
    SELECT DISTINCT account_id
    FROM pending_movements
    WHERE user_id = ${userId}
      AND card_hint = ${cardHint}
      AND account_id IS NOT NULL
      AND status = 'confirmed'
    LIMIT 2
  `
  if (linked.rows.length === 1 && linked.rows[0].account_id != null) {
    return Number(linked.rows[0].account_id)
  }
  return null
}
