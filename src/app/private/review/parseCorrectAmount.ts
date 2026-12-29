import { parseColombianAmount } from '@/lib/gmail/parser/amount'

/** Parse Corregir form amounts (Colombian); reject negatives and letter junk. */
export function parseCorrectAmount(raw: string): number | null {
  const trimmed = String(raw).trim()
  if (!trimmed) return null

  const spaced = trimmed.replace(/[\u00A0\u202F\u2007]/g, ' ').replace(/\s+/g, ' ')
  if (/-/.test(spaced)) return null
  // Allow optional COP / $ only; reject abc12, US$, etc.
  if (!/^(?:COP\s*\$?|\$)?\s*\d[\d.,]*\s*(?:COP)?$/i.test(spaced)) return null

  const parsed = parseColombianAmount(spaced)
  if (parsed == null) return null
  if (Number(parsed.toFixed(2)) !== parsed) return null
  if (parsed < 0.01) return null
  return parsed
}
