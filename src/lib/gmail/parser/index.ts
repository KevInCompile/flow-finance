import { bancolombiaParser } from './banks/bancolombia'
import { daviviendaParser } from './banks/davivienda'
import { nequiParser } from './banks/nequi'
import type { BankParser, ParsedBankTransaction } from './types'

export type { ParsedBankTransaction, TransactionDirection, BankParser } from './types'
export { parseColombianAmount, extractAmount } from './amount'
export { extractBogotaDate, bogotaDateFromInstant } from './date'

/** Ordered parsers — first match wins. */
export const BANK_PARSERS: BankParser[] = [nequiParser, daviviendaParser, bancolombiaParser]

export function parseBankEmail(input: {
  from: string
  subject: string
  body: string
}): ParsedBankTransaction | null {
  const from = input.from || ''
  const subject = input.subject || ''
  const body = stripHtml(input.body || '')

  for (const parser of BANK_PARSERS) {
    if (!parser.matches({ from, subject, body })) continue
    const parsed = parser.parse({ from, subject, body })
    if (parsed) return parsed
  }

  return null
}

export function stripHtml(html: string) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim()
}
