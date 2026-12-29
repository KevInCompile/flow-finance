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

export const daviviendaParser: BankParser = {
  id: 'davivienda',
  matches({ from, subject, body }) {
    const hay = `${from} ${subject} ${body}`.toLowerCase()
    return hay.includes('davivienda') || from.toLowerCase().includes('@davivienda')
  },
  parse({ from, subject, body }) {
    const text = `${subject}\n${body}`
    const amount = extractAmount(text)
    if (amount == null) return null

    const date = extractBogotaDate(text)

    let direction: ParsedBankTransaction['direction'] = 'expense'
    let description = 'Movimiento Davivienda'
    let merchant: string | null = null

    if (
      /abon(?:o|ado)|transferencia\s+recibida|recibiste|ingreso|consignaci[oó]n/i.test(text)
    ) {
      direction = 'income'
      const fromMatch = text.match(/(?:de|desde)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)
      merchant = fromMatch ? cleanMerchant(fromMatch[1]) : null
      description = merchant ? `Abono de ${merchant}` : 'Abono Davivienda'
    } else if (/compra|compra\s+aprobada|consumo/i.test(text)) {
      direction = 'expense'
      const raw =
        text.match(/(?:en|comercio)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)?.[1] ||
        text.match(/compra(?:\s+aprobada)?(?:\s+por\s+\$?[\d.,]+)?\s+en\s+([^\n.]{3,60})/i)?.[1]
      merchant = raw ? cleanMerchant(raw) : null
      description = merchant ? `Compra ${merchant}` : 'Compra Davivienda'
    } else if (/pago\s+pse|pse/i.test(text)) {
      direction = 'expense'
      const raw = text.match(/(?:a|en|comercio)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)?.[1]
      merchant = raw ? cleanMerchant(raw) : null
      description = merchant ? `Pago PSE ${merchant}` : 'Pago PSE Davivienda'
    } else if (/transferencia|descuento|retiro|pago/i.test(text)) {
      direction = 'expense'
      description = /transferencia/i.test(text) ? 'Transferencia Davivienda' : 'Pago Davivienda'
    }

    return {
      direction,
      amount,
      date,
      description,
      merchant,
      bank: 'davivienda',
      confidence: /davivienda/i.test(`${from} ${subject}`) ? 'high' : 'medium',
    }
  },
}
