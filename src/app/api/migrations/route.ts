import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { assertCronAuth } from '@/lib/cron-auth'
import { queryRaw } from '@/lib/db-raw'
import { sql } from '@/lib/db'

function splitStatements(migrationSQL: string) {
  return migrationSQL
    .split(';')
    .map((statement) => statement.trim())
    .filter((statement) => {
      if (!statement.length) return false
      const withoutComments = statement
        .split('\n')
        .filter((line) => !line.trim().startsWith('--'))
        .join('\n')
        .trim()
      return withoutComments.length > 0
    })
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

async function isMigrationApplied(filename: string) {
  const result = await sql`
    SELECT 1 FROM schema_migrations WHERE filename = ${filename} LIMIT 1
  `
  return result.rows.length > 0
}

async function markMigrationApplied(filename: string) {
  await sql`
    INSERT INTO schema_migrations (filename) VALUES (${filename})
    ON CONFLICT (filename) DO NOTHING
  `
}

export async function POST(request: Request) {
  const unauthorized = assertCronAuth(request)
  if (unauthorized) return unauthorized

  try {
    await ensureMigrationsTable()

    const migrationsDir = path.join(process.cwd(), 'src/app/api/libs/migrations')
    const files = fs
      .readdirSync(migrationsDir)
      .filter((name) => name.endsWith('.sql'))
      .sort((a, b) => a.localeCompare(b))

    const applied: string[] = []
    const skipped: string[] = []

    for (const file of files) {
      if (await isMigrationApplied(file)) {
        skipped.push(file)
        continue
      }

      const migrationSQL = fs.readFileSync(path.join(migrationsDir, file), 'utf8')
      const statements = splitStatements(migrationSQL)

      for (const statement of statements) {
        await queryRaw(statement)
      }

      await markMigrationApplied(file)
      applied.push(file)
    }

    return NextResponse.json(
      {
        message: 'Migrations executed',
        applied,
        skipped,
      },
      { status: 200 },
    )
  } catch (error: unknown) {
    console.error('[migrations]', error)
    return NextResponse.json({ error: 'Migration failed' }, { status: 500 })
  }
}
