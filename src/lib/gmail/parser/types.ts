export type TransactionDirection = 'expense' | 'income'

export type ParsedBankTransaction = {
  direction: TransactionDirection
  amount: number
  date: string
  description: string
  /** Clean commerce / counterparty when known; never a generic bank label. */
  merchant: string | null
  bank: 'davivienda' | 'nequi' | 'bancolombia' | 'unknown'
  confidence: 'high' | 'medium' | 'low'
}

export type BankParser = {
  id: ParsedBankTransaction['bank']
  matches: (input: { from: string; subject: string; body: string }) => boolean
  parse: (input: { from: string; subject: string; body: string }) => ParsedBankTransaction | null
}
