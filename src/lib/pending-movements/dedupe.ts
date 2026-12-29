import type { Sql } from '@/lib/db'
import { dateColumnToYmd } from './date-column'
import { merchantKeyFromFields } from './merchant'
import type { MovementDirection, PendingMovementRow, PendingSource } from './types'

export type DedupeDecision =
  | { action: 'flag'; matchId: number; reason: 'exact_cross_source' | 'ambiguous' }
  | { action: 'create' }

type Candidate = {
  id: number
  source: PendingSource
  merchant_key: string | null
  status: string
}

/**
 * Conservative cross-source dedupe (1:1):
 * - Same amount + date + merchant_key + different source → flag as possible duplicate
 *   against an *unclaimed* candidate (not already referenced by possible_duplicate_of).
 * - Same amount + date but merchant missing/different → flag ambiguous (unclaimed).
 * - Never silent-skip: that hid real second purchases after one Shortcut match.
 * - Do not use created_at windows.
 */
export function decideDedupe(input: {
  source: PendingSource
  merchantKey: string | null
  candidates: Candidate[]
}): DedupeDecision {
  const open = input.candidates.filter((c) => c.status === 'pending' || c.status === 'confirmed')
  if (!open.length) return { action: 'create' }

  if (input.merchantKey) {
    const exact = open.find(
      (c) => c.merchant_key === input.merchantKey && c.source !== input.source,
    )
    if (exact) {
      return { action: 'flag', matchId: exact.id, reason: 'exact_cross_source' }
    }
  }

  const ambiguous = open.find((c) => {
    if (c.source === input.source) return false
    if (!input.merchantKey || !c.merchant_key) return true
    return c.merchant_key !== input.merchantKey
  })
  if (ambiguous) {
    return { action: 'flag', matchId: ambiguous.id, reason: 'ambiguous' }
  }

  return { action: 'create' }
}

export async function findDedupeCandidates(
  query: Sql,
  input: {
    userId: string
    direction: MovementDirection
    amount: number
    movementDate: string
  },
): Promise<Candidate[]> {
  // Exclude rows already claimed as possible_duplicate_of (1:1 pairing).
  const result = await query`
    SELECT p.id, p.source, p.merchant_key, p.status
    FROM pending_movements p
    WHERE p.user_id = ${input.userId}
      AND p.direction = ${input.direction}
      AND p.amount = ${input.amount}
      AND p.movement_date = ${input.movementDate}::date
      AND p.status IN ('pending', 'confirmed')
      AND NOT EXISTS (
        SELECT 1
        FROM pending_movements claimed
        WHERE claimed.user_id = ${input.userId}
          AND claimed.possible_duplicate_of = p.id
          AND claimed.status IN ('pending', 'confirmed')
      )
    ORDER BY p.id ASC
    LIMIT 20
  `
  return result.rows.map((row) => ({
    id: Number(row.id),
    source: row.source as PendingSource,
    merchant_key: row.merchant_key == null ? null : String(row.merchant_key),
    status: String(row.status),
  }))
}

export { merchantKeyFromFields }

export function mapPendingRow(row: Record<string, unknown>): PendingMovementRow {
  return {
    id: Number(row.id),
    user_id: String(row.user_id),
    direction: row.direction as PendingMovementRow['direction'],
    amount: row.amount as number | string,
    description: String(row.description ?? ''),
    merchant: row.merchant == null ? null : String(row.merchant),
    merchant_key: row.merchant_key == null ? null : String(row.merchant_key),
    movement_date: dateColumnToYmd(row.movement_date),
    account_id: row.account_id == null ? null : Number(row.account_id),
    category_id: row.category_id == null ? null : Number(row.category_id),
    category_source: (row.category_source as PendingMovementRow['category_source']) ?? null,
    source: row.source as PendingSource,
    external_id: row.external_id == null ? null : String(row.external_id),
    card_hint: row.card_hint == null ? null : String(row.card_hint),
    status: row.status as PendingMovementRow['status'],
    possible_duplicate_of:
      row.possible_duplicate_of == null ? null : Number(row.possible_duplicate_of),
    confirmed_expense_id:
      row.confirmed_expense_id == null ? null : Number(row.confirmed_expense_id),
    confirmed_income_id: row.confirmed_income_id == null ? null : Number(row.confirmed_income_id),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    resolved_at: row.resolved_at == null ? null : String(row.resolved_at),
  }
}
