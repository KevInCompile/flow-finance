import { withTransaction } from '@/lib/db'
import { createNotification, goalReachedDedupeKey } from '@/lib/notifications'

export async function updateSavingGoal(
  data: { amount: string | number; accountId: string | number; savingGoalId: string | number },
  user_id: string,
) {
  const { amount, accountId, savingGoalId } = data
  const parsedAmount = parseFloat(String(amount))

  const updated = await withTransaction(async (query) => {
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

  if (updated) {
    const moneySaved = Number(updated.money_saved) || 0
    const goalAmount = Number(updated.goal) || 0
    if (goalAmount > 0 && moneySaved >= goalAmount) {
      try {
        const name = String(updated.name_goal || 'Meta').slice(0, 80)
        await createNotification({
          userId: user_id,
          type: 'goal_reached',
          title: 'Meta de ahorro alcanzada',
          body: `Completaste la meta "${name}".`,
          href: '/private/saving-goals',
          dedupeKey: goalReachedDedupeKey(updated.id),
        })
      } catch {}
    }
  }

  return updated
}
