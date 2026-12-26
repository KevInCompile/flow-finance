import { sql, withTransaction, type Sql } from '@/lib/db'

const SELECT_PAYMENTS = (id: string) => sql`SELECT debts_id, pay_value FROM payments WHERE id = ${id}`

const SELECT_OWNED_PAYMENT = (id: string, user_id: string, query: Sql = sql) =>
  query`
    SELECT p.id, p.debts_id, p.pay_value
    FROM payments p
    INNER JOIN debts d ON p.debts_id = d.id
    WHERE p.id = ${id} AND d.user_id = ${user_id}
  `

const UPDATE_PAYMENTS = (payvalue: number, debtsid: number) =>
  sql`UPDATE debts SET total_due = total_due + ${payvalue} where id = ${debtsid}`

const DELETE_PAYMENTS = (id: string) => {
  return sql`DELETE FROM payments where id = ${id}`
}

const DELETE_OWNED_PAYMENT = async (id: string, user_id: string) => {
  await withTransaction(async (query) => {
    const owned = await SELECT_OWNED_PAYMENT(id, user_id, query)
    if (!owned.rowCount) {
      throw new Error('Payment not found')
    }

    const deleted = await query`
      DELETE FROM payments p
      USING debts d
      WHERE p.id = ${id}
        AND p.debts_id = d.id
        AND d.user_id = ${user_id}
    `
    if (!deleted.rowCount) {
      throw new Error('Payment not found')
    }
  })
}

const INSERT_PAYMENTS = (
  debtID: number,
  paymentType: string,
  payFormatted: number,
  capitalPaid?: number,
  interestPaid?: number,
) => {
  // Si no se proporcionan capitalPaid e interestPaid, calcularlos basados en el estado actual de la deuda
  if (capitalPaid === undefined || interestPaid === undefined) {
    // Por defecto, asumir que todo es capital (para pagos sin interés o donde no se especifica)
    capitalPaid = payFormatted
    interestPaid = 0
  }

  return sql`INSERT INTO payments (debts_id, payment_type, pay_value, capital_paid, interest_paid)
             VALUES (${debtID}, ${paymentType}, ${payFormatted}, ${capitalPaid}, ${interestPaid})`
}

const VERIFY_DEBT_OWNERSHIP = (debtID: number, user_id: string, query: Sql = sql) =>
  query`SELECT id FROM debts WHERE id = ${debtID} AND user_id = ${user_id}`

const UPDATE_FORMATT_PAYMENTS = (payFormatted: number, debtID: number) => {
  return sql`UPDATE debts SET total_due = total_due - ${payFormatted} where id = ${debtID}`
}

export {
  SELECT_PAYMENTS,
  SELECT_OWNED_PAYMENT,
  UPDATE_PAYMENTS,
  DELETE_PAYMENTS,
  DELETE_OWNED_PAYMENT,
  INSERT_PAYMENTS,
  VERIFY_DEBT_OWNERSHIP,
  UPDATE_FORMATT_PAYMENTS,
}
