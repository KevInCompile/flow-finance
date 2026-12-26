import fs from 'fs'
import path from 'path'
import { queryRaw, queryRawParams, withRawTransaction } from '@/lib/db-raw'

/** Combined legacy script — unsafe to re-run on production. */
export const EXCLUDED_MIGRATION_FILES = new Set(['run-migrations.sql'])

/** Numbered migration files only (e.g. 006_user_ai_settings.sql). */
export const NUMBERED_MIGRATION_RE = /^\d+_.+\.sql$/

/** Map historical migration → table that proves it was already applied. */
export const BASELINE_TABLE_BY_MIGRATION: Record<string, string> = {
  '006_user_ai_settings.sql': 'user_ai_settings',
  '007_fresh_schema.sql': 'users',
  '008_gmail_connections.sql': 'user_gmail_connections',
}

export function selectMigrationFiles(entries: string[]): string[] {
  return entries
    .filter((name) => name.endsWith('.sql'))
    .filter((name) => !EXCLUDED_MIGRATION_FILES.has(name))
    .filter((name) => NUMBERED_MIGRATION_RE.test(name))
    .sort((a, b) => a.localeCompare(b))
}

export function splitStatements(migrationSQL: string) {
  return migrationSQL
    .split(';')
    .map((statement) =>
      statement
        .split('\n')
        .filter((line) => !line.trim().startsWith('--'))
        .join('\n')
        .trim(),
    )
    .filter((statement) => statement.length > 0)
}

async function tableExists(tableName: string): Promise<boolean> {
  const result = await queryRawParams(
    `SELECT 1
     FROM information_schema.tables
     WHERE table_schema = 'public' AND table_name = $1
     LIMIT 1`,
    [tableName],
  )
  return result.rows.length > 0
}

/** True when users exists but username was already dropped (post-legacy production). */
export async function isPostUsernameProductionSchema(): Promise<boolean> {
  const users = await tableExists('users')
  if (!users) return false

  const result = await queryRawParams(
    `SELECT 1
     FROM information_schema.columns
     WHERE table_schema = 'public'
       AND table_name = 'users'
       AND column_name = 'username'
     LIMIT 1`,
  )
  return result.rows.length === 0
}

export async function shouldBaselineMigration(filename: string): Promise<boolean> {
  const table = BASELINE_TABLE_BY_MIGRATION[filename]
  if (!table) return false

  // Production DBs that already finished the username → user_id migration still have
  // `users` (without username). Baseline the matching historical files by object presence
  // so CREATE/ALTER is not re-attempted blindly when schema_migrations is empty.
  if (filename === '007_fresh_schema.sql') {
    return tableExists('users')
  }

  return tableExists(table)
}

async function ensureMigrationsTable() {
  await queryRaw(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      filename TEXT NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
}

async function listAppliedFilenames(): Promise<Set<string>> {
  const result = await queryRawParams(`SELECT filename FROM schema_migrations`)
  return new Set(result.rows.map((row) => String(row.filename)))
}

async function applyOrBaselineMigration(
  migrationsDir: string,
  file: string,
  alreadyApplied: Set<string>,
): Promise<'applied' | 'baselined' | 'skipped'> {
  if (alreadyApplied.has(file)) return 'skipped'

  if (await shouldBaselineMigration(file)) {
    await withRawTransaction(async (exec) => {
      await exec(
        `INSERT INTO schema_migrations (filename) VALUES ($1) ON CONFLICT (filename) DO NOTHING`,
        [file],
      )
    })
    alreadyApplied.add(file)
    return 'baselined'
  }

  const migrationSQL = fs.readFileSync(path.join(migrationsDir, file), 'utf8')
  const statements = splitStatements(migrationSQL)

  await withRawTransaction(async (exec) => {
    for (const statement of statements) {
      await exec(statement)
    }
    await exec(
      `INSERT INTO schema_migrations (filename) VALUES ($1) ON CONFLICT (filename) DO NOTHING`,
      [file],
    )
  })

  alreadyApplied.add(file)
  return 'applied'
}

export type MigrationRunResult = {
  applied: string[]
  skipped: string[]
  baselined: string[]
  excluded: string[]
}

export async function runPendingMigrations(
  migrationsDir = path.join(process.cwd(), 'src/app/api/libs/migrations'),
): Promise<MigrationRunResult> {
  await ensureMigrationsTable()

  const entries = fs.readdirSync(migrationsDir)
  const excluded = entries.filter((name) => EXCLUDED_MIGRATION_FILES.has(name))
  const files = selectMigrationFiles(entries)
  const alreadyApplied = await listAppliedFilenames()

  const applied: string[] = []
  const skipped: string[] = []
  const baselined: string[] = []

  for (const file of files) {
    const outcome = await applyOrBaselineMigration(migrationsDir, file, alreadyApplied)
    if (outcome === 'applied') applied.push(file)
    else if (outcome === 'baselined') baselined.push(file)
    else skipped.push(file)
  }

  return { applied, skipped, baselined, excluded }
}
