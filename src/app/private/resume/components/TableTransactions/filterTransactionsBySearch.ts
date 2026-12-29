export type SearchableTransaction = {
  description?: string | null
  categoryname?: string | null
  type_income?: string | null
}

function fieldMatches(value: string | null | undefined, term: string): boolean {
  return value?.toLowerCase().includes(term) ?? false
}

/** Match the same fields the transactions list shows for name/category. */
export function transactionMatchesSearch(
  transaction: SearchableTransaction,
  searchTerm: string,
): boolean {
  if (searchTerm === '') return true
  const term = searchTerm.toLowerCase()
  return (
    fieldMatches(transaction.description, term) ||
    fieldMatches(transaction.categoryname, term) ||
    fieldMatches(transaction.type_income, term)
  )
}

export function filterTransactionsBySearch<T extends SearchableTransaction>(
  transactions: T[],
  searchTerm: string,
): T[] {
  return transactions.filter((transaction) =>
    transactionMatchesSearch(transaction, searchTerm),
  )
}
