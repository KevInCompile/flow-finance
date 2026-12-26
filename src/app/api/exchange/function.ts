import { withTransaction } from '@/lib/db'

type ExchangeForm = {
  user_id: string
  fromAccountId: string
  toAccountId: string
  value: string
}

export async function performExchange(form: ExchangeForm) {
  const { user_id, fromAccountId, toAccountId, value } = form
  const amount = Number(value)
  const fromId = Number(fromAccountId)
  const toId = Number(toAccountId)

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Invalid amount')
  }
  if (!Number.isFinite(fromId) || !Number.isFinite(toId)) {
    throw new Error('Invalid account')
  }
  if (fromId === toId) {
    throw new Error('Accounts must differ')
  }

  return withTransaction(async (query) => {
    const fromAccount = await query`
      SELECT id, value FROM accounts
      WHERE id = ${fromId} AND user_id = ${user_id}
    `
    if (!fromAccount.rows[0]) {
      throw new Error('Source account not found')
    }

    const toAccount = await query`
      SELECT id FROM accounts
      WHERE id = ${toId} AND user_id = ${user_id}
    `
    if (!toAccount.rows[0]) {
      throw new Error('Destination account not found')
    }

    const deducted = await query`
      UPDATE accounts
      SET value = value - ${amount}
      WHERE id = ${fromId} AND user_id = ${user_id}
    `
    if (!deducted.rowCount) {
      throw new Error('Source account not found')
    }

    const credited = await query`
      UPDATE accounts
      SET value = value + ${amount}
      WHERE id = ${toId} AND user_id = ${user_id}
    `
    if (!credited.rowCount) {
      throw new Error('Destination account not found')
    }

    await query`
      INSERT INTO exchanges (from_account_id, to_account_id, user_id, value)
      VALUES (${fromId}, ${toId}, ${user_id}, ${amount})
    `

    const { rows } = await query`
      SELECT e.id, a1.name AS FromAccountName, a2.name AS ToAccountName,
        e.user_id, e.Date, e.Value
      FROM exchanges AS e
      INNER JOIN accounts AS a1 ON e.from_account_id = a1.Id AND a1.user_id = e.user_id
      INNER JOIN accounts AS a2 ON e.to_account_id = a2.Id AND a2.user_id = e.user_id
      WHERE e.user_id = ${user_id}
      ORDER BY Id DESC
      LIMIT 1
    `

    return rows[0]
  })
}
