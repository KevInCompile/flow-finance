import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { extractMessageBody, gmailMessageFromHtml } from '../message-body'
import { extractAmount, parseColombianAmount } from './amount'
import { extractBogotaDate } from './date'
import { htmlToPlainText } from './html'
import { parseBankEmail } from './index'

type Sample = { from: string; subject: string; html: string }

const samplesPath = join(dirname(fileURLToPath(import.meta.url)), 'fixtures/davivienda-samples.json')
const samples = JSON.parse(readFileSync(samplesPath, 'utf8')) as Sample[]

function labeledHtml(fields: {
  fecha: string
  valor: string
  clase: string
  lugar: string
}) {
  return `<!DOCTYPE html><html><body><p>Apreciado(a) CLIENTE EJEMPLO:</p>
<p>Le informamos que se ha registrado el siguiente movimiento de su Cta de Ahorros terminada (o) en ****9999:</p>
<p>Fecha: ${fields.fecha}<br>
   Hora: 14:22:00<br>
   Valor Transacción: ${fields.valor}
   Clase de Movimiento:   ${fields.clase}<br>
    Lugar de Transacción: ${fields.lugar}</p>
<p>Atentamente,</p><p>BANCO DAVIVIENDA S.A.</p></body></html>`
}

function parseSample(sample: Sample, internalDate?: string) {
  const message = gmailMessageFromHtml(sample.html, {
    id: 'sample',
    internalDate,
  })
  const body = extractMessageBody(message)
  expect(body).toMatch(/<|>/)
  const internalMs = Number(internalDate)
  const receivedAt =
    Number.isFinite(internalMs) && internalMs > 0 ? new Date(internalMs) : undefined
  return parseBankEmail(
    { from: sample.from, subject: sample.subject, body },
    { receivedAt },
  )
}

function parseLabeled(fields: {
  fecha: string
  valor: string
  clase: string
  lugar: string
}) {
  return parseSample({
    from: 'BANCO_DAVIVIENDA@davivienda.com',
    subject: 'DAVIVIENDA',
    html: labeledHtml(fields),
  })
}

describe('extractAmount comma thousands (regression)', () => {
  it('does not truncate US-style thousands after $', () => {
    expect(extractAmount('Valor Transacción: $96,500')).toBe(96500)
    expect(extractAmount('Valor Transacción: $417,862')).toBe(417862)
    expect(extractAmount('Valor Transacción: $2,480,000')).toBe(2480000)
    expect(extractAmount('Valor Transacción: $56,700')).toBe(56700)
    expect(parseColombianAmount('$417,862')).toBe(417862)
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

describe('Davivienda labeled classes', () => {
  it('parses Compra en Establecimiento with real merchant as description', () => {
    const parsed = parseLabeled({
      fecha: '2026/12/01',
      valor: '$56,700',
      clase: 'Compra en Establecimiento,',
      lugar: 'TIENDA D1 CENTRO',
    })
    expect(parsed).toMatchObject({
      direction: 'expense',
      amount: 56700,
      date: '2026-12-01',
      merchant: 'TIENDA D1 CENTRO',
      description: 'TIENDA D1 CENTRO',
    })
  })

  it('keeps * in merchant names and strips PSE prefix', () => {
    const parsed = parseLabeled({
      fecha: '2026/12/02',
      valor: '$18,900',
      clase: 'Compra en Establecimiento,',
      lugar: 'PSE BOLD SA*CAFE EJEMPLO',
    })
    expect(parsed?.merchant).toBe('BOLD SA*CAFE EJEMPLO')
    expect(parsed?.description).toBe('BOLD SA*CAFE EJEMPLO')
  })

  it('parses Descuento Compra con llave as expense', () => {
    const parsed = parseLabeled({
      fecha: '2026/12/03',
      valor: '$12,450',
      clase: 'Descuento Compra con llave',
      lugar: 'App Davivienda',
    })
    expect(parsed).toMatchObject({
      direction: 'expense',
      amount: 12450,
      merchant: null,
      description: 'Descuento Compra con llave',
    })
  })

  it('parses Abono Pago de Nomina with portal merchant', () => {
    const parsed = parseLabeled({
      fecha: '2026/12/04',
      valor: '$3,250,000',
      clase: 'Abono Pago de Nomina,',
      lugar: 'Portal pyme EMPRESA EJEMPLO',
    })
    expect(parsed).toMatchObject({
      direction: 'income',
      amount: 3250000,
      merchant: 'Portal pyme EMPRESA EJEMPLO',
      description: 'Portal pyme EMPRESA EJEMPLO',
    })
  })

  it('treats DAVIPLATA and corresponsales as generic channels', () => {
    expect(
      parseLabeled({
        fecha: '2026/12/05',
        valor: '$40,000',
        clase: 'Abono Transferencia de Daviplata a Cuenta,',
        lugar: 'DAVIPLATA',
      }),
    ).toMatchObject({
      direction: 'income',
      amount: 40000,
      merchant: null,
      description: 'Abono Transferencia de Daviplata a Cuenta',
    })

    expect(
      parseLabeled({
        fecha: '2026/12/06',
        valor: '$75,000',
        clase: 'Abono',
        lugar: 'Corresp Bancario Pto Pago',
      }),
    ).toMatchObject({
      direction: 'income',
      amount: 75000,
      merchant: null,
      description: 'Abono',
    })
  })

  it('keeps unknown labeled classes as expense with the class text', () => {
    const parsed = parseLabeled({
      fecha: '2026/12/07',
      valor: '$9,999',
      clase: 'Ajuste Especial XYZ,',
      lugar: 'App Davivienda',
    })
    expect(parsed).toMatchObject({
      direction: 'expense',
      amount: 9999,
      merchant: null,
      description: 'Ajuste Especial XYZ',
    })
  })

  it('does not fall through to heuristics for labeled notices', () => {
    const html = labeledHtml({
      fecha: '2026/12/08',
      valor: '$22,000',
      clase: 'Compra en Establecimiento,',
      lugar: 'TIENDA D1 CENTRO',
    })
    const plain = htmlToPlainText(html)
    expect(plain).toMatch(/Clase de Movimiento/i)
    const parsed = parseBankEmail({
      from: 'BANCO_DAVIVIENDA@davivienda.com',
      subject: 'DAVIVIENDA',
      body: html,
    })
    expect(parsed?.description).toBe('TIENDA D1 CENTRO')
    expect(parsed?.merchant).toBe('TIENDA D1 CENTRO')
  })
})

describe('Davivienda HTML samples via extractMessageBody', () => {
  it('loads 7 fixtures (6 notices + 1 promo)', () => {
    expect(samples).toHaveLength(7)
  })

  it('sample 0: Abono Bre-B — income, no generic merchant', () => {
    const parsed = parseSample(samples[0])
    expect(parsed).toMatchObject({
      bank: 'davivienda',
      direction: 'income',
      amount: 125000,
      date: '2026-11-10',
      merchant: null,
      description: 'Abono Transferencia a su llave',
    })
  })

  it('sample 1: Descuento with real merchant uses merchant as description', () => {
    const parsed = parseSample(samples[1])
    expect(parsed).toMatchObject({
      bank: 'davivienda',
      direction: 'expense',
      amount: 1525000,
      date: '2026-11-12',
      merchant: 'P.A. TIENDA EJEMPLO',
      description: 'P.A. TIENDA EJEMPLO',
    })
  })

  it('sample 2: Descuento bolsillo — App Davivienda is not merchant', () => {
    const parsed = parseSample(samples[2])
    expect(parsed).toMatchObject({
      direction: 'expense',
      amount: 87350,
      date: '2026-11-13',
      merchant: null,
      description: 'Descuento Transferencia Bolsillo a Cuenta',
    })
  })

  it('sample 3–5: Descuento with App Davivienda channel', () => {
    expect(parseSample(samples[3])).toMatchObject({
      direction: 'expense',
      amount: 45900,
      merchant: null,
      description: 'Descuento Pago Otros Servicios',
    })
    expect(parseSample(samples[4])).toMatchObject({
      direction: 'expense',
      amount: 60000,
      merchant: null,
      description: 'Descuento Transferencia a una llave',
    })
    expect(parseSample(samples[5])).toMatchObject({
      direction: 'expense',
      amount: 32480,
      merchant: null,
      description: 'Descuento Transferencia a llave',
    })
  })

  it('sample 6: DaviPlata promo does not create a movement', () => {
    expect(parseSample(samples[6])).toBeNull()
  })

  it('rejects marketing pre-approval and card-registration notices', () => {
    expect(
      parseBankEmail({
        from: 'beneficios@notificaciones.davivienda.com',
        subject: '¡Tienes la Tarjeta de Crédito DaviPlata Pre-aprobada! Pide hasta $8 millones de cupo',
        body: '<p>Pide hasta $8 millones de cupo en minutos.</p>',
      }),
    ).toBeNull()

    expect(
      parseBankEmail({
        from: 'BANCO_DAVIVIENDA@davivienda.com',
        subject: 'DAVIVIENDA',
        body:
          'Apreciado cliente su tarjeta Davivienda *0000 fue registrada en APPLE.COM/BILL si desconoce esta solicitud comuniquese con nuestra línea 6013383838',
      }),
    ).toBeNull()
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
