export type PendingItem = {
  id: number
  direction: 'expense' | 'income'
  amount: number
  description: string
  merchant: string | null
  movementDate: string
  accountId: number | null
  accountName: string | null
  categoryId: number | null
  categoryName: string | null
  categorySource: 'learned' | 'ai' | 'default' | null
  source: 'gmail' | 'shortcut'
  cardHint: string | null
  status: 'pending' | 'confirmed' | 'discarded'
  possibleDuplicateOf: number | null
  possibleDuplicate: {
    id: number
    description: string
    amount: number
    movementDate: string
    status: string
  } | null
  createdAt: string
  updatedAt: string
}

export type CorrectForm = {
  amount: string
  description: string
  movementDate: string
  accountId: string
  categoryId: string
}
