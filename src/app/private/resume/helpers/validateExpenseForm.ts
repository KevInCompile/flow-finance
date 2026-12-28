export type ExpenseFormInput = {
  accountid?: unknown
  categoryid?: unknown
  value?: unknown
}

export function validateExpenseForm(data: ExpenseFormInput): string | null {
  const accountid = Number(data.accountid)
  if (!Number.isInteger(accountid) || accountid <= 0) {
    return 'Debes seleccionar una cuenta'
  }

  const categoryid = Number(data.categoryid)
  if (!Number.isInteger(categoryid) || categoryid <= 0) {
    return 'Debes seleccionar una categoría'
  }

  const value =
    typeof data.value === 'number'
      ? data.value
      : parseFloat(String(data.value ?? '').replace(/,/g, ''))
  if (!Number.isFinite(value) || value <= 0) {
    return 'El monto debe ser mayor a cero'
  }

  return null
}
