import { describe, expect, it } from 'vitest'
import { extractAmount, parseColombianAmount } from './amount'
import { bogotaDateFromInstant, extractBogotaDate } from './date'
import { parseBankEmail } from './index'

describe('parseColombianAmount', () => {
  it('parses dotted thousands', () => {
    expect(parseColombianAmount('$45.000')).toBe(45000)
    expect(parseColombianAmount('1.250.000')).toBe(1250000)
  })

  it('parses decimal comma', () => {
    expect(parseColombianAmount('$12.500,50')).toBe(12500.5)
  })

  it('parses US-style decimals and thousands', () => {
    expect(parseColombianAmount('$1,250.00')).toBe(1250)
    expect(parseColombianAmount('$104,000')).toBe(104000)
    expect(parseColombianAmount('$1,525,000')).toBe(1525000)
  })

  it('tolerates Wallet-style currency spacing (NBSP / COP)', () => {
    expect(parseColombianAmount('$\u00A018.000')).toBe(18000)
    expect(parseColombianAmount('COP\u00A018.000')).toBe(18000)
    expect(parseColombianAmount('COP 18.000')).toBe(18000)
    expect(parseColombianAmount('$\u202F18.000')).toBe(18000)
  })
})

describe('extractBogotaDate', () => {
  it('reads ISO and Spanish dates', () => {
    expect(extractBogotaDate('Fecha: 2024-03-15')).toBe('2024-03-15')
    expect(extractBogotaDate('15/03/2024')).toBe('2024-03-15')
    expect(extractBogotaDate('15 de marzo de 2024')).toBe('2024-03-15')
  })

  it('falls back to America/Bogota calendar day', () => {
    const instant = new Date('2024-06-01T04:30:00.000Z') // still May 31 in Bogota
    expect(bogotaDateFromInstant(instant)).toBe('2024-05-31')
    expect(extractBogotaDate('sin fecha', instant)).toBe('2024-05-31')
  })
})

describe('parseBankEmail', () => {
  it('parses Davivienda compra as expense', () => {
    const parsed = parseBankEmail({
      from: 'alertas@davivienda.com',
      subject: 'Compra aprobada',
      body: 'Davivienda: Compra por $85.900 en EXITO CALI el 12/04/2024.',
    })
    expect(parsed).toMatchObject({
      bank: 'davivienda',
      direction: 'expense',
      amount: 85900,
      date: '2024-04-12',
      merchant: expect.stringMatching(/exito/i),
    })
    expect(parsed?.description.toLowerCase()).toContain('exito')
    expect(parsed?.merchant?.toLowerCase()).not.toContain('compra')
  })

  it('parses Davivienda PSE payment', () => {
    const parsed = parseBankEmail({
      from: 'notificaciones@davivienda.com',
      subject: 'Pago PSE',
      body: 'Realizaste un pago PSE por $120.000 a EPS SURA el 2024-05-01.',
    })
    expect(parsed).toMatchObject({
      bank: 'davivienda',
      direction: 'expense',
      amount: 120000,
      date: '2024-05-01',
    })
  })

  it('parses Davivienda abono as income', () => {
    const parsed = parseBankEmail({
      from: 'alertas@davivienda.com',
      subject: 'Abono recibido',
      body: 'Recibiste un abono por $500.000 de NOMINA ACME el 03 de junio de 2024.',
    })
    expect(parsed).toMatchObject({
      bank: 'davivienda',
      direction: 'income',
      amount: 500000,
      date: '2024-06-03',
    })
  })

  it('parses Nequi envío and recibo', () => {
    const sent = parseBankEmail({
      from: 'noreply@nequi.com',
      subject: 'Enviaste dinero',
      body: 'Enviaste $25.000 a Juan Perez el 10/07/2024.',
    })
    expect(sent).toMatchObject({
      bank: 'nequi',
      direction: 'expense',
      amount: 25000,
      date: '2024-07-10',
    })

    const received = parseBankEmail({
      from: 'noreply@nequi.com',
      subject: 'Recibiste dinero',
      body: 'Recibiste $80.000 de Maria Lopez el 11/07/2024.',
    })
    expect(received).toMatchObject({
      bank: 'nequi',
      direction: 'income',
      amount: 80000,
      date: '2024-07-11',
    })
  })

  it('parses Bancolombia compra and Bre-B income', () => {
    const purchase = parseBankEmail({
      from: 'alertas@bancolombia.com.co',
      subject: 'Compra con tarjeta',
      body: 'Bancolombia: Compra por $42.300 en RAPPI el 2024-08-20.',
    })
    expect(purchase).toMatchObject({
      bank: 'bancolombia',
      direction: 'expense',
      amount: 42300,
      date: '2024-08-20',
      merchant: expect.stringMatching(/rappi/i),
    })

    const breb = parseBankEmail({
      from: 'alertas@bancolombia.com.co',
      subject: 'Transferencia Bre-B recibida',
      body: 'Recibiste una transferencia Bre-B por $150.000 de Carlos Ruiz el 21/08/2024.',
    })
    expect(breb).toMatchObject({
      bank: 'bancolombia',
      direction: 'income',
      amount: 150000,
      date: '2024-08-21',
    })
    expect(breb?.description.toLowerCase()).toContain('bre-b')
  })

  it('parses Bancolombia transferencia saliente', () => {
    const parsed = parseBankEmail({
      from: 'alertas@bancolombia.com.co',
      subject: 'Transferencia realizada',
      body: 'Hiciste una transferencia por $200.000 a AHORROS el 22 de agosto de 2024.',
    })
    expect(parsed).toMatchObject({
      bank: 'bancolombia',
      direction: 'expense',
      amount: 200000,
      date: '2024-08-22',
    })
  })

  it('returns null for unrelated mail', () => {
    expect(
      parseBankEmail({
        from: 'news@example.com',
        subject: 'Hello',
        body: 'No bank content here',
      }),
    ).toBeNull()
  })

  it('extractAmount finds values in mixed text', () => {
    expect(extractAmount('Valor: COP 9.900')).toBe(9900)
  })
})
