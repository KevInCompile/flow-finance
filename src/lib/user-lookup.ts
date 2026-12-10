import { isLocalDatabase, sql } from '@/lib/db'
import { seedDemoIfEmpty } from '@/lib/demo-data'

type UserRow = { id: string; username: string }

const memory = new Map<string, { row: UserRow; at: number }>()
const inflight = new Map<string, Promise<UserRow | null>>()

function isTransient(error: unknown) {
  const parts = [error]
  if (error && typeof error === 'object') {
    if ('cause' in error) parts.push(error.cause)
    if ('sourceError' in error) parts.push(error.sourceError)
  }
  return /ECONNRESET|fetch failed|ETIMEDOUT|EAI_AGAIN/i.test(parts.map(String).join(' '))
}

async function loadUser(email: string) {
  let last: unknown
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const { rows } = await sql`SELECT id, username FROM users WHERE email = ${email}`
      const found = rows[0]
      if (!found) return null
      const row = { id: String(found.id), username: String(found.username) }
      memory.set(email, { row, at: Date.now() })
      return row
    } catch (error) {
      last = error
      if (!isTransient(error) || attempt === 2) throw error
      await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)))
    }
  }
  throw last
}

export function findUserByEmail(email: string) {
  const cached = memory.get(email)
  if (cached && Date.now() - cached.at < 60_000) return Promise.resolve(cached.row)

  const current = inflight.get(email)
  if (current) return current

  const promise = loadUser(email).finally(() => inflight.delete(email))
  inflight.set(email, promise)
  return promise
}

export function rememberUser(email: string, row: UserRow) {
  memory.set(email, { row, at: Date.now() })
}

export async function ensureUser(email: string, username: string) {
  const existing = await findUserByEmail(email)
  if (existing) return existing

  const { rows } = await sql`
    INSERT INTO users (email, username)
    VALUES (${email}, ${username})
    ON CONFLICT (email) DO UPDATE SET username = users.username
    RETURNING id, username
  `
  const row = { id: String(rows[0].id), username: String(rows[0].username) }
  rememberUser(email, row)
  if (isLocalDatabase()) await seedDemoIfEmpty(row.id)
  return row
}
