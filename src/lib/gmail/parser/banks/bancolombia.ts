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
  parse({ from, subject, body }) {
    const text = `${subject}\n${body}`
    const amount = extractAmount(text)
    if (amount == null) return null

    const date = extractBogotaDate(text)
    let direction: ParsedBankTransaction['direction'] = 'expense'
    let description = 'Movimiento Bancolombia'

    if (
      /transferencia\s+recibida|abon(?:o|ado)|recibiste|consignaci[oó]n|llave\s+bre-?b.*recib/i.test(
        text,
      ) ||
      (/bre-?b/i.test(text) && /recib|abono|ingreso/i.test(text))
    ) {
      direction = 'income'
      if (/bre-?b|llave/i.test(text)) {
        const who = text.match(/(?:de|desde)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)?.[1]
        description = who ? `Bre-B de ${cleanMerchant(who)}` : 'Transferencia Bre-B recibida'
      } else {
        const who = text.match(/(?:de|desde)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)?.[1]
        description = who ? `Abono de ${cleanMerchant(who)}` : 'Abono Bancolombia'
      }
    } else if (/compra|consumo/i.test(text)) {
      direction = 'expense'
      const merchant = text.match(/(?:en|comercio)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)?.[1]
      description = merchant ? `Compra ${cleanMerchant(merchant)}` : 'Compra Bancolombia'
    } else if (/pago\s+pse|pse/i.test(text)) {
      direction = 'expense'
      const merchant = text.match(/(?:a|en|comercio)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)?.[1]
      description = merchant ? `Pago PSE ${cleanMerchant(merchant)}` : 'Pago PSE Bancolombia'
    } else if (/transferencia|descuento|retiro|pago|bre-?b/i.test(text)) {
      direction = 'expense'
      if (/bre-?b|llave/i.test(text)) {
        const who = text.match(/(?:a|para)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)?.[1]
        description = who ? `Bre-B a ${cleanMerchant(who)}` : 'Transferencia Bre-B'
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
      bank: 'bancolombia',
      confidence: /bancolombia|bre-?b/i.test(`${from} ${subject}`) ? 'high' : 'medium',
    }
  },
}
