import { withTransaction } from '@/lib/db'

export async function deleteSavingGoal(id: string, user_id: string) {
  await withTransaction(async (query) => {
    const ownership = await query`
      SELECT id FROM saving_goals WHERE Id = ${id} AND user_id = ${user_id}
    `
    if (!ownership.rowCount) {
      throw new Error('Saving goal not found')
    }

    const registries = await query`
      SELECT account_id, amount FROM saving_goals_register WHERE saving_goal_id = ${id}
    `

    for (const registry of registries.rows) {
      const { amount, account_id } = registry
      const updated = await query`
        UPDATE accounts
        SET Value = Value + ${amount}
        WHERE id = ${account_id} AND user_id = ${user_id}
      `
      if (!updated.rowCount) {
        throw new Error('Account not found')
      }
    }

    await query`DELETE FROM saving_goals_register WHERE saving_goal_id = ${id}`

    const deleted = await query`
      DELETE FROM saving_goals WHERE Id = ${id} AND user_id = ${user_id}
    `
    if (!deleted.rowCount) {
      throw new Error('Saving goal not found')
    }
  })
}
