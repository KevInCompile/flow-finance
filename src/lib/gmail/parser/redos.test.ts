import { describe, expect, it } from 'vitest'
import { extractAmount } from './amount'
import { htmlToPlainText } from './html'
import { parseBankEmail, parsersForSender } from './index'
import { MAX_PLAIN_BODY_CHARS, MAX_RAW_BODY_CHARS } from './limits'

/** Soft budget — CI hosts vary; still catches quadratic blowups (seconds+). */
const BUDGET_MS = 800

function elapsed(fn: () => void): number {
  const start = performance.now()
  fn()
  return performance.now() - start
}

describe('ReDoS / input bounds', () => {
  it('htmlToPlainText finishes quickly on adversarial markup', () => {
    const spaces = ' '.repeat(40_000)
    const evil = `<style${spaces}<script${spaces}<!--${spaces}`
    const ms = elapsed(() => {
      htmlToPlainText(evil)
    })
    expect(ms).toBeLessThan(BUDGET_MS)
  }, 5_000)

  it('htmlToPlainText strips style/script/comments and control chars', () => {
    const plain = htmlToPlainText(
      '<style>bad{}</style><script>alert(1)</script><!-- hide --><p>Ok\u0001valor</p>',
    )
    expect(plain).toContain('Ok')
    expect(plain).toContain('valor')
    expect(plain).not.toMatch(/bad|alert|hide/)
    expect(plain).not.toMatch(/\u0001/)
  })

  it('htmlToPlainText ignores invalid numeric entities', () => {
    expect(htmlToPlainText('&#x110000; &#55296; &#xD800;')).not.toMatch(/[\uD800-\uDFFF]/)
  })

  it('extractAmount finishes quickly on space-padded keyword spam', () => {
    const pad = ' '.repeat(20_000)
    const evil = `valor${pad}transacción${pad}:${pad}$1.000`
    const ms = elapsed(() => {
      extractAmount(evil)
    })
    expect(ms).toBeLessThan(BUDGET_MS)
  }, 5_000)

  it('parseBankEmail clips oversized bodies before parsing', () => {
    const labeled = `Fecha: 2024/04/12
Valor Transacción: $1,000
Clase de Movimiento: Compra,
Lugar de Transacción: TIENDA
Atentamente, BANCO DAVIVIENDA S.A.`
    const huge = 'x'.repeat(MAX_RAW_BODY_CHARS + 50_000) + labeled
    const ms = elapsed(() => {
      const parsed = parseBankEmail({
        from: 'alertas@davivienda.com',
        subject: 'DAVIVIENDA',
        body: huge,
      })
      // Label is past the raw clip → no parse
      expect(parsed).toBeNull()
    })
    expect(ms).toBeLessThan(BUDGET_MS)
    expect(MAX_PLAIN_BODY_CHARS).toBeLessThanOrEqual(30_000)
  }, 5_000)

  it('Davivienda labeled field extraction resists long same-line noise', () => {
    const noise = 'a,'.repeat(5_000)
    const body = `Fecha: 2024/04/12
Valor Transacción: $12,500
Clase de Movimiento: Compra en Establecimiento,
Lugar de Transacción: ${noise}
Atentamente, BANCO DAVIVIENDA S.A.`
    const ms = elapsed(() => {
      const parsed = parseBankEmail({
        from: 'alertas@davivienda.com',
        subject: 'DAVIVIENDA',
        body,
      })
      expect(parsed?.amount).toBe(12500)
      expect((parsed?.merchant || '').length).toBeLessThanOrEqual(100)
    })
    expect(ms).toBeLessThan(BUDGET_MS)
  }, 5_000)

  it('collapses and clips from/subject headers', () => {
    const from = `  alertas@davivienda.com  ${' '.repeat(2_000)}evil`
    const subject = `DAVIVIENDA${'\t'.repeat(200)}extra`
    const parsed = parseBankEmail({
      from,
      subject,
      body: `Fecha: 2024/04/12
Valor Transacción: $10,000
Clase de Movimiento: Compra,
Lugar de Transacción: SHOP
Atentamente, BANCO DAVIVIENDA S.A.`,
    })
    expect(parsed?.bank).toBe('davivienda')
    expect(parsed?.amount).toBe(10000)
  })
})

describe('bank sender routing', () => {
  it('routes Davivienda senders only to davivienda parser', () => {
    expect(parsersForSender('BANCO_DAVIVIENDA@davivienda.com', 'DAVIVIENDA').map((p) => p.id)).toEqual([
      'davivienda',
    ])
  })

  it('does not parse unlabeled Davivienda mail that mentions Bre-B as Bancolombia', () => {
    const parsed = parseBankEmail({
      from: 'BANCO_DAVIVIENDA@davivienda.com',
      subject: 'DAVIVIENDA',
      body:
        'Aviso Davivienda: mencionamos Bre-B y Bancolombia por $150.000 de Carlos Ruiz el 21/08/2024 sin etiquetas Valor Transacción.',
    })
    expect(parsed).toBeNull()
  })
})

describe('rejected movement classes', () => {
  it.each(['Compra rechazada', 'Transferencia fallida', 'Pago declinada en comercio'])(
    'discards clase "%s"',
    (clase) => {
      expect(
        parseBankEmail({
          from: 'alertas@davivienda.com',
          subject: 'DAVIVIENDA',
          body: `Fecha: 2024/04/12
Valor Transacción: $50,000
Clase de Movimiento: ${clase},
Lugar de Transacción: TIENDA
Atentamente, BANCO DAVIVIENDA S.A.`,
        }),
      ).toBeNull()
    },
  )
})
