import { bancolombiaParser } from './banks/bancolombia'
import { daviviendaParser } from './banks/davivienda'
import { nequiParser } from './banks/nequi'
import { htmlToPlainText } from './html'
import { clipHeader, clipPlainBody, clipRawBody } from './limits'
import type { BankParser, ParseOptions, ParsedBankTransaction } from './types'

export type { ParsedBankTransaction, TransactionDirection, BankParser, ParseOptions } from './types'
export { parseColombianAmount, extractAmount } from './amount'
export { extractBogotaDate, bogotaDateFromInstant } from './date'
export { htmlToPlainText, stripHtml } from './html'
export {
  MAX_RAW_BODY_CHARS,
  MAX_PLAIN_BODY_CHARS,
  MAX_HEADER_CHARS,
  MAX_FIELD_CHARS,
  clipHeader,
  clipPlainBody,
  clipRawBody,
  collapseSpaces,
} from './limits'

/** Ordered parsers — first match wins when sender is unknown. */
export const BANK_PARSERS: BankParser[] = [nequiParser, daviviendaParser, bancolombiaParser]

/**
 * Known bank sender → only that bank's parser (body keywords like Bre-B must not
 * leak a Davivienda mail into Bancolombia).
 */
export function parsersForSender(from: string, subject: string): BankParser[] {
  const fromL = from.toLowerCase()
  const subL = subject.toLowerCase()

  if (fromL.includes('davivienda') || fromL.includes('@davivienda')) return [daviviendaParser]
  if (fromL.includes('nequi') || fromL.includes('@nequi')) return [nequiParser]
  if (fromL.includes('bancolombia') || fromL.includes('@bancolombia')) return [bancolombiaParser]

  if (subL.includes('davivienda')) return [daviviendaParser]
  if (subL.includes('nequi')) return [nequiParser]
  if (subL.includes('bancolombia') || subL.includes('bre-b') || subL.includes('breb')) {
    return [bancolombiaParser]
  }

  return BANK_PARSERS
}

export function parseBankEmail(
  input: {
    from: string
    subject: string
    body: string
  },
  options?: ParseOptions,
): ParsedBankTransaction | null {
  const from = clipHeader(input.from || '')
  const subject = clipHeader(input.subject || '')
  const rawBody = clipRawBody(input.body || '')
  const body = clipPlainBody(htmlToPlainText(rawBody))

  for (const parser of parsersForSender(from, subject)) {
    if (!parser.matches({ from, subject, body })) continue
    const parsed = parser.parse({ from, subject, body }, options)
    if (parsed) return parsed
  }

  return null
}
