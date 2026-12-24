import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { queryRaw } from '@/lib/db'
import { isAuthFailure, requireIngestAuth } from '../integrations/auth'

const MIGRATIONS_DIR = path.join(process.cwd(), 'src/app/api/libs/migrations')

const ALLOWED_FILES = new Set([
  '008_external_id.sql',
  '006_user_ai_settings.sql',
  '007_fresh_schema.sql',
  'run-migrations.sql',
])

function splitStatements(migrationSQL: string) {
  return migrationSQL
    .split(';')
    .map((statement) => statement.trim())
    .filter((statement) => {
      if (!statement.length) return false
      // Keep statements that are only comments out of the runner.
      const withoutComments = statement
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0 && !line.startsWith('--'))
        .join('\n')
      return withoutComments.length > 0
    })
}

/**
 * GET /api/migrations?file=008_external_id.sql
 *
 * Protected by the same Bearer INGEST_TOKEN as the integration API.
 * Defaults to 008_external_id.sql so deploy can apply the ingest migration safely.
 */
export async function GET(request: Request) {
  const auth = await requireIngestAuth(request)
  if (isAuthFailure(auth)) return auth.response

  try {
    const { searchParams } = new URL(request.url)
    const fileName = searchParams.get('file') || '008_external_id.sql'

    if (!ALLOWED_FILES.has(fileName) || fileName.includes('..') || fileName.includes('/')) {
      return NextResponse.json(
        { error: 'Invalid migration file', allowed: Array.from(ALLOWED_FILES) },
        { status: 400 },
      )
    }

    const migrationPath = path.join(MIGRATIONS_DIR, fileName)
    if (!fs.existsSync(migrationPath)) {
      return NextResponse.json({ error: `Migration file not found: ${fileName}` }, { status: 404 })
    }

    const migrationSQL = fs.readFileSync(migrationPath, 'utf8')
    const statements = splitStatements(migrationSQL)
    const results = []

    for (const statement of statements) {
      try {
        const result = await queryRaw(statement)
        results.push({
          statement: statement.substring(0, 120) + (statement.length > 120 ? '...' : ''),
          status: 'success',
          rowCount: result.rowCount,
          rows: statement.toUpperCase().includes('SELECT') ? result.rows : undefined,
        })
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error)
        results.push({
          statement: statement.substring(0, 120) + (statement.length > 120 ? '...' : ''),
          status: 'error',
          error: message,
        })
      }
    }

    const failed = results.some((r) => r.status === 'error')
    return NextResponse.json(
      {
        message: failed ? 'Migration completed with errors' : 'Migrations executed',
        file: fileName,
        total_statements: statements.length,
        results,
      },
      { status: failed ? 500 : 200 },
    )
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error)
    return NextResponse.json(
      {
        error: 'Migration failed',
        details: message,
      },
      { status: 500 },
    )
  }
}
