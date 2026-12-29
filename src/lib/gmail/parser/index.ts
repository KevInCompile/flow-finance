import { bancolombiaParser } from './banks/bancolombia'
import { daviviendaParser } from './banks/davivienda'
import { nequiParser } from './banks/nequi'
import { htmlToPlainText } from './html'
import type { BankParser, ParseOptions, ParsedBankTransaction } from './types'

export type { ParsedBankTransaction, TransactionDirection, BankParser, ParseOptions } from './types'
export { parseColombianAmount, extractAmount } from './amount'
export { extractBogotaDate, bogotaDateFromInstant } from './date'
export { htmlToPlainText, stripHtml } from './html'

/** Ordered parsers — first match wins. */
export const BANK_PARSERS: BankParser[] = [nequiParser, daviviendaParser, bancolombiaParser]

export function parseBankEmail(
  input: {
    from: string
    subject: string
    body: string
  },
  options?: ParseOptions,
): ParsedBankTransaction | null {
  const from = input.from || ''
  const subject = input.subject || ''
  // extractMessageBody may hand raw HTML; always convert before bank parsers.
  const body = htmlToPlainText(input.body || '')

  for (const parser of BANK_PARSERS) {
    if (!parser.matches({ from, subject, body })) continue
    const parsed = parser.parse({ from, subject, body }, options)
    if (parsed) return parsed
  }

  return null
}
