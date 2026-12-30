import { describe, expect, it } from 'vitest'
import { categoryInUseMessage } from './category-usage'

const prefix = 'No puedes eliminar esta categoría porque tiene'

describe('categoryInUseMessage', () => {
  it.each([
    [1, 0, '1 gasto asociado. Elimina ese gasto primero.'],
    [3, 0, '3 gastos asociados. Elimina esos gastos primero.'],
    [0, 1, '1 gasto fijo activo asociado. Elimínalo o cámbialo de categoría primero.'],
    [0, 2, '2 gastos fijos activos asociados. Elimínalos o cámbialos de categoría primero.'],
    [
      3,
      1,
      '3 gastos y 1 gasto fijo activo asociados. Elimina los gastos y elimina o cambia de categoría los gastos fijos primero.',
    ],
    [0, 0, 'movimientos asociados.'],
  ])('describes %i expenses and %i fixed expenses', (expenses, fixedExpenses, expected) => {
    expect(categoryInUseMessage({ expenses, fixedExpenses })).toBe(`${prefix} ${expected}`)
  })
})
