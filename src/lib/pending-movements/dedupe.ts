import type { Sql } from '@/lib/db'
import { normalizeMerchantKey } from './merchant'
import type { MovementDirection, PendingMovementRow, PendingSource } from './types'

export type DedupeDecision =
  | { action: 'skip'; matchId: number; reason: 'exact_cross_source' }
  | { action: 'flag'; matchId: number; reason: 'ambiguous' }
  | { action: 'create' }

type Candidate = {
  id: number
  source: PendingSource
  merchant_key: string | null
  status: string
}

/**
 * Conservative cross-source dedupe:
 * - Same amount + same date + same merchant_key + different source → skip (same purchase).
 * - Same amount + same date but merchant missing/different → flag as possible duplicate.
 * - Otherwise create normally.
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
      return { action: 'skip', matchId: exact.id, reason: 'exact_cross_source' }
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
  const result = await query`
    SELECT id, source, merchant_key, status
    FROM pending_movements
    WHERE user_id = ${input.userId}
      AND direction = ${input.direction}
      AND amount = ${input.amount}
      AND movement_date = ${input.movementDate}
      AND status IN ('pending', 'confirmed')
    ORDER BY id ASC
    LIMIT 20
  `
  return result.rows.map((row) => ({
    id: Number(row.id),
    source: row.source as PendingSource,
    merchant_key: row.merchant_key == null ? null : String(row.merchant_key),
    status: String(row.status),
  }))
}

export function merchantKeyFromFields(
  merchant: string | null | undefined,
  description: string,
): string | null {
  return normalizeMerchantKey(merchant) ?? normalizeMerchantKey(description)
}

export function mapPendingRow(row: Record<string, unknown>): PendingMovementRow {
  return {
    id: Number(row.id),
    user_id: String(row.user_id),
    direction: row.direction as PendingMovementRow['direction'],
    amount: row.amount as number | string,
    description: String(row.description ?? ''),
    merchant: row.merchant == null ? null : String(row.merchant),
    merchant_key: row.merchant_key == null ? null : String(row.merchant_key),
    movement_date: String(row.movement_date).slice(0, 10),
    account_id: row.account_id == null ? null : Number(row.account_id),
    category_id: row.category_id == null ? null : Number(row.category_id),
    category_source: (row.category_source as PendingMovementRow['category_source']) ?? null,
    source: row.source as PendingMovementRow['source'],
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
