import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { extractMessageBody, gmailMessageFromHtml } from '../message-body'
import { extractAmount, parseColombianAmount } from './amount'
import { extractBogotaDate } from './date'
import { parseBankEmail } from './index'

type Sample = { from: string; subject: string; html: string }

const samplesPath = join(dirname(fileURLToPath(import.meta.url)), 'fixtures/davivienda-samples.json')
const samples = JSON.parse(readFileSync(samplesPath, 'utf8')) as Sample[]

function parseSample(sample: Sample, internalDate?: string) {
  const message = gmailMessageFromHtml(sample.html, {
    id: 'sample',
    internalDate,
  })
  const body = extractMessageBody(message)
  // Production path: sync hands raw HTML from extractMessageBody to parseBankEmail.
  expect(body).toMatch(/<|>/)
  const internalMs = Number(internalDate)
  const receivedAt =
    Number.isFinite(internalMs) && internalMs > 0 ? new Date(internalMs) : undefined
  return parseBankEmail(
    { from: sample.from, subject: sample.subject, body },
    { receivedAt },
  )
}

describe('extractAmount comma thousands (regression)', () => {
  it('does not truncate US-style thousands after $', () => {
    expect(extractAmount('Valor Transacción: $104,000')).toBe(104000)
    expect(extractAmount('Valor Transacción: $238,041')).toBe(238041)
    expect(extractAmount('Valor Transacción: $1,525,000')).toBe(1525000)
    expect(extractAmount('Valor Transacción: $125,000')).toBe(125000)
    expect(parseColombianAmount('$238,041')).toBe(238041)
  })
})

describe('extractBogotaDate YYYY/MM/DD (regression)', () => {
  it('reads Davivienda Fecha: 2026/12/28', () => {
    expect(extractBogotaDate('Fecha: 2026/12/28')).toBe('2026-12-28')
    expect(extractBogotaDate('Fecha: 2026/11/10')).toBe('2026-11-10')
  })

  it('falls back to receivedAt instead of wall clock when body has no date', () => {
    const receivedAt = new Date('2026-12-28T15:00:00.000Z')
    expect(extractBogotaDate('sin fecha en el cuerpo', receivedAt)).toBe('2026-12-28')
  })
})

describe('Davivienda HTML samples via extractMessageBody', () => {
  it('loads 7 fixtures (6 notices + 1 promo)', () => {
    expect(samples).toHaveLength(7)
  })

  it('sample 0: Abono Bre-B $125,000 — income, no generic merchant', () => {
    const parsed = parseSample(samples[0])
    expect(parsed).toMatchObject({
      bank: 'davivienda',
      direction: 'income',
      amount: 125000,
      date: '2026-11-10',
      merchant: null,
    })
    expect(parsed?.description.toLowerCase()).toContain('transferencia')
  })

  it('sample 1: Descuento PSE $1,525,000 — expense with real merchant', () => {
    const parsed = parseSample(samples[1])
    expect(parsed).toMatchObject({
      bank: 'davivienda',
      direction: 'expense',
      amount: 1525000,
      date: '2026-11-12',
    })
    expect(parsed?.merchant?.toLowerCase()).toContain('tienda ejemplo')
    expect(parsed?.merchant?.toLowerCase()).not.toBe('app davivienda')
  })

  it('sample 2: Descuento bolsillo $87,350 — App Davivienda is not merchant', () => {
    const parsed = parseSample(samples[2])
    expect(parsed).toMatchObject({
      direction: 'expense',
      amount: 87350,
      date: '2026-11-13',
      merchant: null,
    })
    expect(parsed?.description.toLowerCase()).toMatch(/bolsillo|transferencia/)
  })

  it('sample 3: Descuento pago servicios $45,900', () => {
    const parsed = parseSample(samples[3])
    expect(parsed).toMatchObject({
      direction: 'expense',
      amount: 45900,
      date: '2026-11-17',
      merchant: null,
    })
  })

  it('sample 4: Descuento transferencia llave $60,000', () => {
    const parsed = parseSample(samples[4])
    expect(parsed).toMatchObject({
      direction: 'expense',
      amount: 60000,
      date: '2026-11-18',
      merchant: null,
    })
  })

  it('sample 5: Descuento transferencia llave $32,480', () => {
    const parsed = parseSample(samples[5])
    expect(parsed).toMatchObject({
      direction: 'expense',
      amount: 32480,
      date: '2026-11-20',
      merchant: null,
    })
  })

  it('sample 6: DaviPlata promo does not create a movement', () => {
    expect(parseSample(samples[6])).toBeNull()
  })

  it('uses Gmail internalDate when Fecha is missing', () => {
    const html = samples[0].html.replace(/Fecha:\s*2026\/11\/10/i, 'Fecha: ')
    const internalDate = String(Date.parse('2026-12-28T18:00:00.000Z'))
    const parsed = parseSample(
      { from: samples[0].from, subject: samples[0].subject, html },
      internalDate,
    )
    expect(parsed?.date).toBe('2026-12-28')
    expect(parsed?.amount).toBe(125000)
  })
})
