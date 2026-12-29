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

/** Bank fallback labels — never use these for memory or dedupe keys. */
const GENERIC_MERCHANT_KEYS = new Set([
  'compra bancolombia',
  'pago bancolombia',
  'pago nequi',
  'transferencia bancolombia',
  'transferencia nequi',
  'transferencia davivienda',
  'abono bancolombia',
  'abono nequi',
  'movimiento bancolombia',
  'movimiento davivienda',
  'movimiento nequi',
  'pago pse bancolombia',
  'pago pse davivienda',
  'compra davivienda',
  'pago davivienda',
  'transferencia bre b',
  'transferencia bre-b',
  'bre b',
  'llaves bre b',
  'llaves bre-b',
  'app davivienda',
  'internet',
  'en internet',
  'bancolombia',
  'davivienda',
  'nequi',
  'daviplata',
  'descuento davivienda',
  'abono davivienda',
])

export function isGenericMerchantKey(key: string | null | undefined): boolean {
  if (!key) return true
  if (GENERIC_MERCHANT_KEYS.has(key)) return true
  // Prefix/suffix-only bank labels: "compra x", "pago x" where x is a bank name
  if (/^(compra|pago|abono|transferencia|movimiento|descuento) (bancolombia|davivienda|nequi)$/.test(key)) {
    return true
  }
  if (/^(app|llaves) (davivienda|bre b|bre-b)$/.test(key)) return true
  if (/^llaves bre[\s-]?b$/.test(key)) return true
  // Davivienda labeled class text (not a commerce name).
  if (/^(descuento|abono)\b/.test(key)) return true
  if (/^compra en establecimiento\b/.test(key)) return true
  if (/^corresp/.test(key) || /corresponsal/.test(key) || /pto\s*pago/.test(key)) return true
  return false
}

export function extractMerchantFromDescription(description: string): string | null {
  const trimmed = description.trim()
  if (!trimmed) return null
  // Movement-class lines from bank notices are never a commerce.
  if (
    /^(descuento|abono|compra en establecimiento|retiro|d[eé]bito)\b/i.test(trimmed)
  ) {
    return null
  }
  const cleaned = trimmed
    .replace(
      /^(compra|pago|transferencia|abono|descuento|envio a|envío a|bre-b de|bre-b a|pago pse|nequi|davivienda|bancolombia)\s*[-:.]?\s*/i,
      '',
    )
    .trim()
  const candidate = cleaned.slice(0, 100) || trimmed.slice(0, 100)
  const key = normalizeMerchantKey(candidate)
  if (!key || isGenericMerchantKey(key)) return null
  return candidate
}

/**
 * Dedupe / memory key from a real merchant only.
 * Never falls back to a generic bank description.
 */
export function merchantKeyFromFields(
  merchant: string | null | undefined,
  _description?: string,
): string | null {
  void _description
  const key = normalizeMerchantKey(merchant)
  if (!key || isGenericMerchantKey(key)) return null
  return key
}
