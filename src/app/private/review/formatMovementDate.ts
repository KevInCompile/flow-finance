const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]

/** Same display as FormatDate ("16 de Febrero"), without UTC shift on YYYY-MM-DD. */
export function formatMovementDate(value: string) {
  if (typeof value !== 'string' || !value) return value
  const ymd = value.slice(0, 10)
  const parts = ymd.split('-').map(Number)
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return value
  const [, month, day] = parts
  const monthName = MONTHS[month - 1]
  if (!monthName) return value
  return `${day} de ${monthName}`
}
