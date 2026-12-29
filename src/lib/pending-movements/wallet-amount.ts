import { parseColombianAmount } from '@/lib/gmail/parser/amount'

/**
 * Strict Wallet / Atajo amount text for ingest.
 * Accepts COP / $ with NBSP and Colombian groupings; rejects USD, letters, and signs.
 */
export function parseWalletCopAmountText(raw: string): number | null {
  const spaced = String(raw)
    .trim()
    .replace(/[\u00A0\u202F\u2007]/g, ' ')

  if (!spaced) return null
  if (/usd/i.test(spaced)) return null
  if (/-/.test(spaced)) return null

  // Currency prefix optional; remainder must be digits / separators only.
  if (!/^(?:COP|\$)?\s*\d[\d.,]*$/.test(spaced)) return null

  return parseColombianAmount(spaced)
}
