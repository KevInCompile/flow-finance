export function isMissingPeriodStartDayColumn(error: unknown): boolean {
  const err = error as { code?: string; message?: string }
  const message = String(err?.message ?? error)
  if (err?.code === '42703' && /period_start_day/i.test(message)) return true
  return /period_start_day/i.test(message) && /does not exist/i.test(message)
}
