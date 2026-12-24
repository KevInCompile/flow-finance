import { isLocalDatabase } from '@/lib/db'
import { Pool } from 'pg'

const globalForDb = globalThis as typeof globalThis & { ghostPgPool?: Pool }

function pool() {
  if (!globalForDb.ghostPgPool) {
    globalForDb.ghostPgPool = new Pool({ connectionString: process.env.POSTGRES_URL || '' })
  }
  return globalForDb.ghostPgPool
}

/** Run a raw SQL string (migrations). Prefer tagged `sql` for app queries. */
export async function queryRaw(text: string) {
  if (isLocalDatabase()) {
    return pool().query(text)
  }
  const { sql } = await import('@vercel/postgres')
  return sql.query(text)
}
