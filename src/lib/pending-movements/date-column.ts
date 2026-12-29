/**
 * Normalize a Postgres DATE (or timestamptz) cell to YYYY-MM-DD.
 * Prefer selecting `movement_date::text` in SQL; this handles Date objects
 * from @vercel/postgres when the OID parser is ignored.
 */
export function dateColumnToYmd(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getUTCFullYear()
    const m = String(value.getUTCMonth() + 1).padStart(2, '0')
    const d = String(value.getUTCDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  const raw = String(value ?? '')
  const match = raw.match(/^(\d{4}-\d{2}-\d{2})/)
  if (match) return match[1]
  return raw.slice(0, 10)
}
