import { extractAmount, parseColombianAmount } from '../amount'
import { extractBogotaDate } from '../date'
import type { BankParser, ParsedBankTransaction } from '../types'

function cleanMerchant(raw: string) {
  return raw
    .replace(/\s+/g, ' ')
    // Keep * (BOLD SA*CAFE) and strip a leading PSE channel tag.
    .replace(/[^\wÁÉÍÓÚÑáéíóúñ .,&/*\-]/g, '')
    .replace(/^PSE\s+/i, '')
    .trim()
    .slice(0, 100)
}

function lugarKey(raw: string) {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Channels that are not a real commerce for memory / dedupe. */
function isGenericLugar(raw: string): boolean {
  const key = lugarKey(raw)
  if (!key) return true
  if (
    key === 'app davivienda' ||
    key === 'llaves bre b' ||
    key === 'internet' ||
    key === 'en internet' ||
    key === 'daviplata' ||
    /^llaves bre\s*b$/.test(key)
  ) {
    return true
  }
  if (/^corresp/.test(key) || /corresponsal/.test(key)) return true
  if (/pto\s*pago/.test(key) || /punto\s*de\s*pago/.test(key)) return true
  return false
}

function fieldValue(text: string, label: RegExp): string | null {
  const match = text.match(label)
  if (!match?.[1]) return null
  return match[1].replace(/\s+/g, ' ').trim() || null
}

function looksLabeled(text: string) {
  return /valor\s+transacci[oó]n/i.test(text) && /clase\s+de\s+movimiento/i.test(text)
}

function isMarketingSender(from: string) {
  return /beneficios@|notificaciones\.davivienda|promo(?:ciones)?@|marketing@/i.test(from)
}

function isNonTransactionalNotice(input: { from: string; subject: string; body: string }) {
  if (looksLabeled(input.body) || looksLabeled(`${input.subject}\n${input.body}`)) {
    return false
  }
  if (isMarketingSender(input.from)) return true

  const hay = `${input.from} ${input.subject} ${input.body}`.toLowerCase()
  if (/valor\s+transacci[oó]n/i.test(input.body)) return false

  // Card registration / pre-approval / marketing without a transaction amount field.
  if (
    /fue registrada|pre-?aprobada|pide hasta|cupo|si desconoce|programa tu ahorro|ganar hasta|e\.a\./i.test(
      hay,
    )
  ) {
    return true
  }
  return false
}

const INCOME_CLASS = /^(abono|consignaci[oó]n|dep[oó]sito|reverso)\b/i
const EXPENSE_CLASS = /^(compra|retiro|pago|d[eé]bito|descuento)\b/i

function directionFromClase(clase: string): ParsedBankTransaction['direction'] {
  if (INCOME_CLASS.test(clase)) return 'income'
  if (EXPENSE_CLASS.test(clase)) return 'expense'
  // Unknown labeled class → expense so the user still sees it in the inbox.
  return 'expense'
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
  const direction = directionFromClase(clase)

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

  // Confirmed expenses store description; prefer the real commerce when known.
  const description = (merchant || clase || 'Movimiento Davivienda').slice(0, 100)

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
    if (isNonTransactionalNotice({ from, subject, body })) return null

    const text = `${subject}\n${body}`

    // Labeled notices never fall through to heuristics (unknown class stays labeled).
    if (looksLabeled(text)) {
      return parseLabeledNotice(text, from, subject, fallbackInstant)
    }

    return null
  },
}
