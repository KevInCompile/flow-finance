import { sql } from '@/lib/db'

const SELECT_SAVING_GOALS = (user_id: string) => {
  return sql`SELECT * FROM saving_goals where user_id=${user_id}`
}

export { SELECT_SAVING_GOALS }
