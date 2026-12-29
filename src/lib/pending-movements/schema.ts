/**
 * True when Postgres reports that a pending-movements migration table is missing.
 * Deploy can land before `012_pending_movements.sql` is applied; callers should
 * degrade instead of 500ing Resumen / Settings / sync.
 */
export function isPendingSchemaMissing(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const code = 'code' in error ? String((error as { code?: unknown }).code ?? '') : ''
  if (code === '42P01') return true

  const message =
    error instanceof Error
      ? error.message
      : 'message' in error
        ? String((error as { message?: unknown }).message ?? '')
        : String(error)

  return /relation ["']?(pending_movements|merchant_category_memory|personal_api_tokens)["']? does not exist/i.test(
    message,
  )
}
