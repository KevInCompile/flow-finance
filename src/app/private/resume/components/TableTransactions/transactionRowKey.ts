export type RowKeySource = {
  id: number | string
  type?: string | null
  type_income?: string | null
}

export function transactionRowKey(item: RowKeySource): string {
  const kind = item.type === 'expense' ? 'expense' : 'income'
  return `${kind}-${item.id}`
}
