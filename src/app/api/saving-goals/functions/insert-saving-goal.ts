import { sql } from '@/lib/db'
import { createNotification, goalReachedDedupeKey } from '@/lib/notifications'

export async function insertNewSavingGoal(data: any) {
  const { moneySaved: ms, goal: g, nameGoal, user_id } = data
  const moneySaved = parseInt(ms)
  const goal = parseInt(g)

  await sql`INSERT INTO saving_goals (user_id, money_saved, goal, name_goal) VALUES (${user_id}, ${moneySaved}, ${goal}, ${nameGoal});`

  const { rows } = await sql`SELECT * FROM saving_goals where user_id = ${user_id} ORDER BY Id DESC LIMIT 1`

  const row = rows[0]
  if (row && goal > 0 && moneySaved >= goal) {
    try {
      const name = String(row.name_goal || nameGoal || 'Meta').slice(0, 80)
      await createNotification({
        userId: user_id,
        type: 'goal_reached',
        title: 'Meta de ahorro alcanzada',
        body: `Completaste la meta "${name}".`,
        href: '/private/saving-goals',
        dedupeKey: goalReachedDedupeKey(row.id),
      })
    } catch {}
  }

  return row
}
