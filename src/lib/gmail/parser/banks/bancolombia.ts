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

export const bancolombiaParser: BankParser = {
  id: 'bancolombia',
  matches({ from, subject, body }) {
    const hay = `${from} ${subject} ${body}`.toLowerCase()
    return (
      hay.includes('bancolombia') ||
      hay.includes('bre-b') ||
      hay.includes('breb') ||
      from.toLowerCase().includes('@bancolombia')
    )
  },
  parse({ from, subject, body }, options) {
    const text = `${subject}\n${body}`
    const amount = extractAmount(text)
    if (amount == null) return null

    const date = extractBogotaDate(text, options?.receivedAt)
    let direction: ParsedBankTransaction['direction'] = 'expense'
    let description = 'Movimiento Bancolombia'
    let merchant: string | null = null

    if (
      /transferencia\s+recibida|abon(?:o|ado)|recibiste|consignaci[oó]n|llave\s+bre-?b.*recib/i.test(
        text,
      ) ||
      (/bre-?b/i.test(text) && /recib|abono|ingreso/i.test(text))
    ) {
      direction = 'income'
      if (/bre-?b|llave/i.test(text)) {
        const who = text.match(/(?:de|desde)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)?.[1]
        merchant = who ? cleanMerchant(who) : null
        description = merchant ? `Bre-B de ${merchant}` : 'Transferencia Bre-B recibida'
      } else {
        const who = text.match(/(?:de|desde)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)?.[1]
        merchant = who ? cleanMerchant(who) : null
        description = merchant ? `Abono de ${merchant}` : 'Abono Bancolombia'
      }
    } else if (/compra|consumo/i.test(text)) {
      direction = 'expense'
      const raw = text.match(/(?:en|comercio)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)?.[1]
      merchant = raw ? cleanMerchant(raw) : null
      description = merchant ? `Compra ${merchant}` : 'Compra Bancolombia'
    } else if (/pago\s+pse|pse/i.test(text)) {
      direction = 'expense'
      const raw = text.match(/(?:a|en|comercio)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)?.[1]
      merchant = raw ? cleanMerchant(raw) : null
      description = merchant ? `Pago PSE ${merchant}` : 'Pago PSE Bancolombia'
    } else if (/transferencia|descuento|retiro|pago|bre-?b/i.test(text)) {
      direction = 'expense'
      if (/bre-?b|llave/i.test(text)) {
        const who = text.match(/(?:a|para)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)?.[1]
        merchant = who ? cleanMerchant(who) : null
        description = merchant ? `Bre-B a ${merchant}` : 'Transferencia Bre-B'
      } else {
        description = /transferencia/i.test(text)
          ? 'Transferencia Bancolombia'
          : 'Pago Bancolombia'
      }
    }

    return {
      direction,
      amount,
      date,
      description,
      merchant,
      bank: 'bancolombia',
      confidence: /bancolombia|bre-?b/i.test(`${from} ${subject}`) ? 'high' : 'medium',
    }
  },
}
