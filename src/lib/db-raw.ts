import { isLocalDatabase } from '@/lib/db'
import { Pool, type QueryResult } from 'pg'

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

/** Parameterized raw query via the shared pg pool (local + Neon URL). */
export async function queryRawParams(text: string, values: unknown[] = []) {
  return pool().query(text, values)
}

export type RawExec = (text: string, values?: unknown[]) => Promise<QueryResult>

/**
 * Run raw SQL statements on a single connection inside BEGIN/COMMIT.
 * Used so each migration file + its schema_migrations insert is atomic.
 */
export async function withRawTransaction<T>(run: (exec: RawExec) => Promise<T>): Promise<T> {
  const client = await pool().connect()
  try {
    await client.query('BEGIN')
    const result = await run((text, values) => client.query(text, values))
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
