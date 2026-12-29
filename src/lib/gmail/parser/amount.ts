/**
 * Parse Colombian-style money strings into a positive number.
 * Accepts: $45.000 | $45.000,50 | COP 1.250.000 | $125,000 | 25000 | 25,000.50
 */
export function parseColombianAmount(raw: string): number | null {
  let text = raw.trim()
  if (!text) return null

  text = text
    // Wallet/iOS often uses NBSP (\u00A0) or narrow NBSP between currency and digits.
    .replace(/[\u00A0\u202F\u2007]/g, ' ')
    .replace(/COP|USD|\$/gi, '')
    .replace(/\s/g, '')
    .replace(/[^\d.,-]/g, '')

  if (!text || text === '-' || text === '.' || text === ',') return null

  const negative = text.startsWith('-')
  text = text.replace(/-/g, '')

  const lastComma = text.lastIndexOf(',')
  const lastDot = text.lastIndexOf('.')

  let normalized: string
  if (lastComma > -1 && lastDot > -1) {
    if (lastComma > lastDot) {
      // 1.250.000,50
      normalized = text.replace(/\./g, '').replace(',', '.')
    } else {
      // 1,250,000.50
      normalized = text.replace(/,/g, '')
    }
  } else if (lastComma > -1) {
    // US thousands: 125,000 or 1,525,000 — groups of 3 after commas
    if (/^\d{1,3}(,\d{3})+$/.test(text)) {
      normalized = text.replace(/,/g, '')
    } else {
      const decimals = text.length - lastComma - 1
      normalized = decimals <= 2 ? text.replace(',', '.') : text.replace(/,/g, '')
    }
  } else if (lastDot > -1) {
    const decimals = text.length - lastDot - 1
    // Colombian thousands: 45.000 or 1.250.000
    if (decimals === 3 && /^\d{1,3}(\.\d{3})+$/.test(text)) {
      normalized = text.replace(/\./g, '')
    } else if (decimals <= 2) {
      normalized = text
    } else {
      normalized = text.replace(/\./g, '')
    }
  } else {
    normalized = text
  }

  const value = Number(normalized)
  if (!Number.isFinite(value) || value <= 0) return null
  return negative ? value : value
}

/**
 * Prefer full thousands groups (dot or comma) before short decimal runs.
 * The old `$` + `\d+(?:,\d{1,2})?` pattern truncated `$125,000` → `125,00` → 125.
 */
const AMOUNT_PATTERNS: RegExp[] = [
  // US-style thousands with $ / COP: $1,525,000 | $104,000 | $238,041.50
  /(?:COP|\$)\s*(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?)/gi,
  /(?:valor(?:\s+transacci[oó]n)?|monto|por|de)\s*:?\s*(?:de\s+)?(?:COP|\$)?\s*(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?)/gi,
  // Colombian thousands with $ / COP: $45.000 | COP 1.250.000
  /(?:COP|\$)\s*(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?)/gi,
  /(?:valor(?:\s+transacci[oó]n)?|monto|por|de)\s*:?\s*(?:de\s+)?(?:COP|\$)?\s*(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?)/gi,
  /(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?)/g,
  /(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?)/g,
  // Shorter amounts without thousands groups: $12.50 | $12,5 | 25000
  /(?:COP|\$)\s*(\d+(?:[.,]\d{1,2})?)/gi,
  /(?:valor(?:\s+transacci[oó]n)?|monto|por|de)\s*:?\s*(?:de\s+)?(?:COP|\$)?\s*(\d+(?:[.,]\d{1,2})?)/gi,
]

export function extractAmount(text: string): number | null {
  for (const pattern of AMOUNT_PATTERNS) {
    pattern.lastIndex = 0
    const match = pattern.exec(text)
    if (!match?.[1]) continue
    const amount = parseColombianAmount(match[1])
    if (amount != null) return amount
  }
  return null
}
