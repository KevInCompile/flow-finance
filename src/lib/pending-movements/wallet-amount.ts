import { parseColombianAmount } from '@/lib/gmail/parser/amount'

/**
 * Strict Wallet / Atajo amount text for ingest.
 * Accepts COP / $ (prefix or suffix) with NBSP, Colombian groupings, and common
 * English Wallet forms ($18,000.00, COP 18,000, COP$18,000.00); rejects USD,
 * letters mixed into the number, and signs.
 */
export function parseWalletCopAmountText(raw: string): number | null {
  const spaced = String(raw)
    .trim()
    .replace(/[\u00A0\u202F\u2007]/g, ' ')
    .replace(/\s+/g, ' ')

  if (!spaced) return null
  if (/usd/i.test(spaced)) return null
  if (/-/.test(spaced)) return null

  // COP $18.000 | COP 18.000 | $18.000 | $18,000.00 | COP$18,000.00 | 18.000 COP | 18000
  if (!/^(?:COP\s*\$?|\$)?\s*\d[\d.,]*\s*(?:COP)?$/i.test(spaced)) return null

  return parseColombianAmount(spaced)
}
