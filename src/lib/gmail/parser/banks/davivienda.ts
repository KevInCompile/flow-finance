import { extractAmount, parseColombianAmount } from '../amount'
import { extractBogotaDate } from '../date'
import type { BankParser, ParsedBankTransaction } from '../types'

function cleanMerchant(raw: string) {
  return raw
    .replace(/\s+/g, ' ')
    .replace(/[^\wÁÉÍÓÚÑáéíóúñ .,&/\-]/g, '')
    .trim()
    .slice(0, 100)
}

/** Channels that are not a real commerce for memory / dedupe. */
function isGenericLugar(raw: string): boolean {
  const key = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return (
    !key ||
    key === 'app davivienda' ||
    key === 'llaves bre b' ||
    key === 'internet' ||
    key === 'en internet' ||
    /^llaves bre\s*b$/.test(key)
  )
}

function fieldValue(text: string, label: RegExp): string | null {
  const match = text.match(label)
  if (!match?.[1]) return null
  return match[1].replace(/\s+/g, ' ').trim() || null
}

function isPromotionalDavivienda(input: { from: string; subject: string; body: string }) {
  const hay = `${input.from} ${input.subject} ${input.body}`.toLowerCase()
  const hasLabeledTxn =
    /valor\s+transacci[oó]n/i.test(input.body) && /clase\s+de\s+movimiento/i.test(input.body)
  if (hasLabeledTxn) return false

  if (/beneficios@|notificaciones\.davivienda|daviplata/i.test(input.from)) {
    if (/ganar|e\.a\.|ahorra|programa tu ahorro|promoci[oó]n|beneficio/i.test(hay)) {
      return true
    }
  }
  if (/daviplata/i.test(hay) && /ganar|e\.a\.|ahorra|programa tu ahorro/i.test(hay)) {
    return true
  }
  return false
}

function parseLabeledNotice(
  text: string,
  from: string,
  subject: string,
  fallbackInstant: Date,
): ParsedBankTransaction | null {
  const valorRaw = fieldValue(
    text,
    /Valor\s+Transacci[oó]n\s*:\s*([^\n]+?)(?=\s*(?:Clase\s+de\s+Movimiento|Lugar\s+de\s+Transacci[oó]n|Fecha|Hora|Atentamente|$))/i,
  )
  const claseRaw = fieldValue(
    text,
    /Clase\s+de\s+Movimiento\s*:\s*([^\n]+?)(?=\s*(?:Lugar\s+de\s+Transacci[oó]n|Fecha|Hora|Atentamente|$))/i,
  )
  if (!valorRaw || !claseRaw) return null

  const amount =
    parseColombianAmount(valorRaw) ??
    extractAmount(`Valor Transacción: ${valorRaw}`) ??
    extractAmount(valorRaw)
  if (amount == null) return null

  const fechaRaw = fieldValue(text, /Fecha\s*:\s*([^\n]+)/i)
  const date = fechaRaw
    ? extractBogotaDate(`Fecha: ${fechaRaw}`, fallbackInstant)
    : extractBogotaDate(text, fallbackInstant)

  const clase = claseRaw.replace(/,+\s*$/, '').replace(/\s+/g, ' ').trim()
  const isAbono = /^\s*Abono\b/i.test(clase)
  const isDescuento = /^\s*Descuento\b/i.test(clase)
  if (!isAbono && !isDescuento) return null

  const direction: ParsedBankTransaction['direction'] = isAbono ? 'income' : 'expense'
  const detail = clase
    .replace(/^\s*(?:Abono|Descuento)\s*/i, '')
    .replace(/^,+/, '')
    .trim()

  let description: string
  if (detail) {
    description = `${isAbono ? 'Abono' : 'Descuento'} ${detail}`.slice(0, 100)
  } else {
    description = isAbono ? 'Abono Davivienda' : 'Descuento Davivienda'
  }

  const lugarRaw = fieldValue(
    text,
    /Lugar\s+de\s+Transacci[oó]n\s*:\s*([^\n]+?)(?=\s*(?:Atentamente|BANCO\s+DAVIVIENDA|$))/i,
  )
  let merchant: string | null = null
  if (lugarRaw) {
    const cleaned = cleanMerchant(lugarRaw)
    if (cleaned && !isGenericLugar(cleaned)) {
      merchant = cleaned
    }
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
}

export const daviviendaParser: BankParser = {
  id: 'davivienda',
  matches({ from, subject, body }) {
    const hay = `${from} ${subject} ${body}`.toLowerCase()
    return hay.includes('davivienda') || from.toLowerCase().includes('@davivienda')
  },
  parse({ from, subject, body }, options) {
    const fallbackInstant = options?.receivedAt ?? new Date()
    if (isPromotionalDavivienda({ from, subject, body })) return null

    const text = `${subject}\n${body}`
    const labeled = parseLabeledNotice(text, from, subject, fallbackInstant)
    if (labeled) return labeled

    const amount = extractAmount(text)
    if (amount == null) return null

    const date = extractBogotaDate(text, fallbackInstant)

    let direction: ParsedBankTransaction['direction'] = 'expense'
    let description = 'Movimiento Davivienda'
    let merchant: string | null = null

    if (
      /abon(?:o|ado)|transferencia\s+recibida|recibiste|ingreso|consignaci[oó]n/i.test(text)
    ) {
      direction = 'income'
      const fromMatch = text.match(/(?:de|desde)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)
      merchant = fromMatch ? cleanMerchant(fromMatch[1]) : null
      if (merchant && isGenericLugar(merchant)) merchant = null
      description = merchant ? `Abono de ${merchant}` : 'Abono Davivienda'
    } else if (/compra|compra\s+aprobada|consumo/i.test(text)) {
      direction = 'expense'
      const raw =
        text.match(/(?:en|comercio)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)?.[1] ||
        text.match(/compra(?:\s+aprobada)?(?:\s+por\s+\$?[\d.,]+)?\s+en\s+([^\n.]{3,60})/i)?.[1]
      merchant = raw ? cleanMerchant(raw) : null
      if (merchant && isGenericLugar(merchant)) merchant = null
      description = merchant ? `Compra ${merchant}` : 'Compra Davivienda'
    } else if (/pago\s+pse|pse/i.test(text)) {
      direction = 'expense'
      const raw = text.match(/(?:a|en|comercio)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ0-9 .&-]{3,60})/i)?.[1]
      merchant = raw ? cleanMerchant(raw) : null
      if (merchant && isGenericLugar(merchant)) merchant = null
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
