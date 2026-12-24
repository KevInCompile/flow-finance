import { Pool, types, type PoolClient, type QueryResult } from 'pg'

types.setTypeParser(1082, (value) => value)
types.setTypeParser(1114, (value) => value)
types.setTypeParser(1184, (value) => value)

type SqlValues = unknown[]
type SqlResult = QueryResult

export type Sql = (strings: TemplateStringsArray, ...values: SqlValues) => Promise<SqlResult>

const connectionString = process.env.POSTGRES_URL || ''

function hostOf(url: string) {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

const host = hostOf(connectionString)

export function isLocalDatabase() {
  return host === 'localhost' || host === '127.0.0.1'
}

if (process.env.NODE_ENV === 'development' && !isLocalDatabase()) {
  throw new Error(
    'En desarrollo Ghost Finance no usa la base de producción. En .env.local, POSTGRES_URL debe ser postgresql://localhost:5432/ghost_finance y hay que reiniciar pnpm run dev.',
  )
}

const globalForDb = globalThis as typeof globalThis & { ghostPgPool?: Pool }

function pool() {
  if (!globalForDb.ghostPgPool) {
    globalForDb.ghostPgPool = new Pool({ connectionString })
  }
  return globalForDb.ghostPgPool
}

function statement(strings: TemplateStringsArray, values: SqlValues) {
  let text = ''
  for (let i = 0; i < strings.length; i++) {
    text += strings[i]
    if (i < values.length) text += `$${i + 1}`
  }
  return text
}

async function localSql(strings: TemplateStringsArray, ...values: SqlValues) {
  return pool().query(statement(strings, values), values)
}

async function remoteSql(strings: TemplateStringsArray, ...values: SqlValues) {
  const { sql } = await import('@vercel/postgres')
  return sql(strings, ...(values as (string | number | boolean | null | undefined)[]))
}

export const sql: Sql = (strings, ...values) =>
  isLocalDatabase() ? localSql(strings, ...values) : remoteSql(strings, ...values)

/** Execute a raw SQL string (migrations). Prefer tagged `sql` for app queries. */
export async function queryRaw(text: string): Promise<SqlResult> {
  if (isLocalDatabase()) {
    return pool().query(text)
  }
  const { sql: vercelSql } = await import('@vercel/postgres')
  return vercelSql.query(text)
}

export async function withTransaction<T>(run: (query: Sql) => Promise<T>) {
  const client: PoolClient = await pool().connect()
  const query: Sql = (strings, ...values) => client.query(statement(strings, values), values)
  try {
    await client.query('BEGIN')
    const result = await run(query)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
