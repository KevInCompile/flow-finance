/**
 * Parse Colombian-style money strings into a positive number.
 * Accepts: $45.000 | $45.000,50 | COP 1.250.000 | $125,000 | 25000 | 25,000.50
 */
export function parseColombianAmount(raw: string): number | null {
  let text = raw.trim()
  if (!text) return null

  text = text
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
      normalized = text.replace(/\./g, '').replace(',', '.')
    } else {
      normalized = text.replace(/,/g, '')
    }
  } else if (lastComma > -1) {
    if (/^\d{1,3}(,\d{3})+$/.test(text)) {
      normalized = text.replace(/,/g, '')
    } else {
      const decimals = text.length - lastComma - 1
      normalized = decimals <= 2 ? text.replace(',', '.') : text.replace(/,/g, '')
    }
  } else if (lastDot > -1) {
    const decimals = text.length - lastDot - 1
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
 * Prefer full thousands groups before short decimal runs.
 * Quantifiers are bounded — no adjacent `\s*` that can backtrack quadratically.
 */
const AMOUNT_PATTERNS: RegExp[] = [
  /(?:COP|\$)\s{0,8}(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?)/gi,
  /(?:valor(?:\s{1,20}transacci[oó]n)?|monto|por|de):?\s{0,8}(?:de\s{1,8})?(?:COP|\$)?\s{0,8}(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?)/gi,
  /(?:COP|\$)\s{0,8}(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?)/gi,
  /(?:valor(?:\s{1,20}transacci[oó]n)?|monto|por|de):?\s{0,8}(?:de\s{1,8})?(?:COP|\$)?\s{0,8}(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?)/gi,
  /(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?)/g,
  /(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?)/g,
  /(?:COP|\$)\s{0,8}(\d+(?:[.,]\d{1,2})?)/gi,
  /(?:valor(?:\s{1,20}transacci[oó]n)?|monto|por|de):?\s{0,8}(?:de\s{1,8})?(?:COP|\$)?\s{0,8}(\d+(?:[.,]\d{1,2})?)/gi,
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
