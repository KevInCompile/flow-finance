import { extractAmount, parseColombianAmount } from '../amount'
import { extractBogotaDate } from '../date'
import { collapseSpaces, MAX_FIELD_CHARS } from '../limits'
import type { BankParser, ParsedBankTransaction } from '../types'

function cleanMerchant(raw: string) {
  return raw
    .replace(/\s+/g, ' ')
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

function foldKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function stripTrailingCommas(value: string): string {
  let out = value
  while (out.endsWith(',') || out.endsWith(' ')) {
    out = out.slice(0, -1)
  }
  return out.trim()
}

/** Linear label→value read: indexOf + slice, capped length, no lookahead regex. */
function fieldAfterLabel(text: string, labels: string[]): string | null {
  // toLowerCase keeps indices aligned with `text` (unlike NFD fold).
  const lower = text.toLowerCase()
  for (const label of labels) {
    const needle = label.toLowerCase()
    const idx = lower.indexOf(needle)
    if (idx === -1) continue

    let start = idx + needle.length
    while (start < text.length) {
      const c = text[start]
      if (c === ':' || c === ' ' || c === '\t' || c === '\r') {
        start++
        continue
      }
      break
    }

    let end = start
    const limit = Math.min(text.length, start + MAX_FIELD_CHARS)
    while (end < limit && text[end] !== '\n') end++

    const value = stripTrailingCommas(collapseSpaces(text.slice(start, end)))
    if (value) return value.slice(0, MAX_FIELD_CHARS)
  }
  return null
}

function looksLabeled(text: string) {
  const folded = foldKey(text)
  return folded.includes('valor transaccion') && folded.includes('clase de movimiento')
}

function isMarketingSender(from: string) {
  return /beneficios@|notificaciones\.davivienda|promo(?:ciones)?@|marketing@/i.test(from)
}

function isRejectedClase(clase: string): boolean {
  const folded = foldKey(clase)
  return (
    folded.includes('rechazada') ||
    folded.includes('fallida') ||
    folded.includes('declinada')
  )
}

function isNonTransactionalNotice(input: { from: string; subject: string; body: string }) {
  if (looksLabeled(input.body) || looksLabeled(`${input.subject}\n${input.body}`)) {
    return false
  }
  if (isMarketingSender(input.from)) return true

  const hay = `${input.from} ${input.subject} ${input.body}`.toLowerCase()
  if (foldKey(input.body).includes('valor transaccion')) return false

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
  return 'expense'
}

function parseLabeledNotice(
  text: string,
  from: string,
  subject: string,
  fallbackInstant: Date,
): ParsedBankTransaction | null {
  const valorRaw = fieldAfterLabel(text, ['Valor Transacción', 'Valor Transaccion'])
  const claseRaw = fieldAfterLabel(text, ['Clase de Movimiento'])
  if (!valorRaw || !claseRaw) return null

  const clase = stripTrailingCommas(collapseSpaces(claseRaw))
  if (isRejectedClase(clase)) return null

  const amount =
    parseColombianAmount(valorRaw) ??
    extractAmount(`Valor Transacción: ${valorRaw}`) ??
    extractAmount(valorRaw)
  if (amount == null) return null

  const fechaRaw = fieldAfterLabel(text, ['Fecha'])
  const date = fechaRaw
    ? extractBogotaDate(`Fecha: ${fechaRaw}`, fallbackInstant)
    : extractBogotaDate(text, fallbackInstant)

  const direction = directionFromClase(clase)

  const lugarRaw = fieldAfterLabel(text, ['Lugar de Transacción', 'Lugar de Transaccion'])
  let merchant: string | null = null
  if (lugarRaw) {
    const cleaned = cleanMerchant(lugarRaw)
    if (cleaned && !isGenericLugar(cleaned)) {
      merchant = cleaned
    }
  }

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

    if (looksLabeled(text)) {
      return parseLabeledNotice(text, from, subject, fallbackInstant)
    }

    return null
  },
}
