export type CategoryUsage = {
  expenses: number
  fixedExpenses: number
}

export function isCategoryInUse({ expenses, fixedExpenses }: CategoryUsage) {
  return expenses > 0 || fixedExpenses > 0
}

function countLabel(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`
}

export function categoryInUseMessage({ expenses, fixedExpenses }: CategoryUsage) {
  const prefix = 'No puedes eliminar esta categoría porque tiene'
  const expensesLabel = countLabel(expenses, 'gasto', 'gastos')
  const fixedLabel = countLabel(fixedExpenses, 'gasto fijo activo', 'gastos fijos activos')

  if (expenses > 0 && fixedExpenses > 0) {
    return `${prefix} ${expensesLabel} y ${fixedLabel} asociados. Elimina los gastos y elimina o cambia de categoría los gastos fijos primero.`
  }
  if (fixedExpenses > 0) {
    return fixedExpenses === 1
      ? `${prefix} ${fixedLabel} asociado. Elimínalo o cámbialo de categoría primero.`
      : `${prefix} ${fixedLabel} asociados. Elimínalos o cámbialos de categoría primero.`
  }
  if (expenses > 0) {
    return expenses === 1
      ? `${prefix} ${expensesLabel} asociado. Elimina ese gasto primero.`
      : `${prefix} ${expensesLabel} asociados. Elimina esos gastos primero.`
  }
  return `${prefix} movimientos asociados.`
}
