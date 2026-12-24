import { extractAmount } from '../amount'
import { extractBogotaDate } from '../date'
import type { BankParser, ParsedBankTransaction } from '../types'

function cleanMerchant(raw: string) {
  return raw
    .replace(/\s+/g, ' ')
    .replace(/[^\wÁÉÍÓÚÑáéíóúñ .,&/\-]/g, '')
    .trim()
    .slice(0, 100)
}

export const nequiParser: BankParser = {
  id: 'nequi',
  matches({ from, subject, body }) {
    const hay = `${from} ${subject} ${body}`.toLowerCase()
    return hay.includes('nequi') || from.toLowerCase().includes('@nequi')
  },
  parse({ from, subject, body }) {
    const text = `${subject}\n${body}`
    const amount = extractAmount(text)
    if (amount == null) return null

    const date = extractBogotaDate(text)
    let direction: ParsedBankTransaction['direction'] = 'expense'
    let description = 'Movimiento Nequi'

    if (/recibiste|te\s+lleg[oó]|transferencia\s+recibida|abono|ingreso/i.test(text)) {
      direction = 'income'
      const who = text.match(/(?:de|desde)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)?.[1]
      description = who ? `Recibido de ${cleanMerchant(who)}` : 'Abono Nequi'
    } else if (/enviaste|env[ií]o|transferiste|pagaste|compra|pago/i.test(text)) {
      direction = 'expense'
      const who =
        text.match(/(?:a|para|en)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)?.[1] ||
        text.match(/enviaste\s+\$?[\d.,]+\s+a\s+([^\n.]{3,60})/i)?.[1]
      if (/compra/i.test(text)) {
        description = who ? `Compra Nequi ${cleanMerchant(who)}` : 'Compra Nequi'
      } else if (/pago/i.test(text)) {
        description = who ? `Pago Nequi ${cleanMerchant(who)}` : 'Pago Nequi'
      } else {
        description = who ? `Envío a ${cleanMerchant(who)}` : 'Transferencia Nequi'
      }
    }

    return {
      direction,
      amount,
      date,
      description,
      bank: 'nequi',
      confidence: /nequi/i.test(`${from} ${subject}`) ? 'high' : 'medium',
    }
  },
}
