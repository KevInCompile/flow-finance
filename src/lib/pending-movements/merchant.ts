/**
 * Normalize merchant / description text into a stable lookup key for
 * category memory and cross-source dedupe.
 */
export function normalizeMerchantKey(raw: string | null | undefined): string | null {
  if (raw == null) return null
  const collapsed = String(raw)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!collapsed || collapsed.length < 2) return null
  return collapsed.slice(0, 80)
}

export function extractMerchantFromDescription(description: string): string | null {
  const trimmed = description.trim()
  if (!trimmed) return null
  // Bank parsers often prefix with bank labels — strip common noise.
  const cleaned = trimmed
    .replace(/^(compra|pago|transferencia|abono|nequi|davivienda|bancolombia)\s*[-:.]?\s*/i, '')
    .trim()
  return cleaned.slice(0, 100) || trimmed.slice(0, 100)
}
