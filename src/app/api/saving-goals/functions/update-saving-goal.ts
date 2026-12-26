import { withTransaction } from '@/lib/db'

export async function updateSavingGoal(
  data: { amount: string | number; accountId: string | number; savingGoalId: string | number },
  user_id: string,
) {
  const { amount, accountId, savingGoalId } = data
  const parsedAmount = parseFloat(String(amount))

  return withTransaction(async (query) => {
    const goal = await query`
      SELECT id FROM saving_goals WHERE Id = ${savingGoalId} AND user_id = ${user_id}
    `
    if (!goal.rowCount) {
      throw new Error('Saving goal not found')
    }

    const account = await query`
      SELECT id FROM accounts WHERE id = ${accountId} AND user_id = ${user_id}
    `
    if (!account.rowCount) {
      throw new Error('Account not found')
    }

    await query`
      INSERT INTO saving_goals_register (saving_goal_id, account_id, amount)
      VALUES (${savingGoalId}, ${accountId}, ${parsedAmount})
    `
    await query`
      UPDATE accounts
      SET value = value - ${parsedAmount}
      WHERE id = ${accountId} AND user_id = ${user_id}
    `
    await query`
      UPDATE saving_goals
      SET money_saved = money_saved + ${parsedAmount}
      WHERE Id = ${savingGoalId} AND user_id = ${user_id}
    `

    const { rows } = await query`
      SELECT * FROM saving_goals WHERE Id = ${savingGoalId} AND user_id = ${user_id}
    `
    return rows[0]
  })
}
