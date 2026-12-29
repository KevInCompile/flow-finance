export type MovementDirection = 'expense' | 'income'
export type PendingSource = 'gmail' | 'shortcut'
export type PendingStatus = 'pending' | 'confirmed' | 'discarded'
export type CategorySource = 'learned' | 'ai' | 'default'

export type PendingMovementRow = {
  id: number
  user_id: string
  direction: MovementDirection
  amount: number | string
  description: string
  merchant: string | null
  merchant_key: string | null
  movement_date: string
  account_id: number | null
  category_id: number | null
  category_source: CategorySource | null
  source: PendingSource
  external_id: string | null
  card_hint: string | null
  status: PendingStatus
  possible_duplicate_of: number | null
  confirmed_expense_id: number | null
  confirmed_income_id: number | null
  created_at: string
  updated_at: string
  resolved_at: string | null
}

export type PossibleDuplicateInfo = {
  id: number
  description: string
  amount: number
  movementDate: string
  status: PendingStatus
}

export type PendingMovementPublic = {
  id: number
  direction: MovementDirection
  amount: number
  description: string
  merchant: string | null
  movementDate: string
  accountId: number | null
  accountName: string | null
  categoryId: number | null
  categoryName: string | null
  categorySource: CategorySource | null
  source: PendingSource
  cardHint: string | null
  status: PendingStatus
  possibleDuplicateOf: number | null
  possibleDuplicate: PossibleDuplicateInfo | null
  createdAt: string
  updatedAt: string
}

export type StageMovementInput = {
  userId: string
  direction: MovementDirection
  amount: number
  description: string
  merchant?: string | null
  movementDate: string
  accountId?: number | null
  categoryId?: number | null
  categorySource?: CategorySource | null
  source: PendingSource
  externalId?: string | null
  cardHint?: string | null
}

export type StageMovementResult =
  | { kind: 'created'; row: PendingMovementRow }
  | {
      kind: 'skipped'
      reason: 'external_id' | 'duplicate' | 'invalid' | 'schema_missing' | 'pending_limit'
    }
  | { kind: 'duplicate_flagged'; row: PendingMovementRow }

/** Soft cap of open pending rows per user (ingest + list). */
export const MAX_PENDING_PER_USER = 200

