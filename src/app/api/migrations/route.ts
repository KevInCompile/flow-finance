import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { assertCronAuth } from '@/lib/cron-auth'
import { queryRaw } from '@/lib/db-raw'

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

export async function GET(request: Request) {
  const unauthorized = assertCronAuth(request)
  if (unauthorized) return unauthorized

  try {
    const migrationsDir = path.join(process.cwd(), 'src/app/api/libs/migrations')
    const files = fs
      .readdirSync(migrationsDir)
      .filter((name) => name.endsWith('.sql'))
      .sort((a, b) => a.localeCompare(b))

    const results: {
      file: string
      statement: string
      status?: string
      error?: string
      result?: unknown
    }[] = []

    for (const file of files) {
      const migrationSQL = fs.readFileSync(path.join(migrationsDir, file), 'utf8')
      const statements = splitStatements(migrationSQL)

      for (const statement of statements) {
        try {
          if (statement.toUpperCase().startsWith('SELECT')) {
            const result = await queryRaw(statement)
            results.push({
              file,
              statement: statement.substring(0, 100) + '...',
              result: 'rows' in result ? result.rows : result,
            })
          } else {
            await queryRaw(statement)
            results.push({
              file,
              statement: statement.substring(0, 100) + '...',
              status: 'success',
            })
          }
        } catch (error: unknown) {
          results.push({
            file,
            statement: statement.substring(0, 100) + '...',
            status: 'error',
            error: error instanceof Error ? error.message : String(error),
          })
        }
      }
    }

    return NextResponse.json(
      {
        message: 'Migrations executed',
        files,
        total_statements: results.length,
        results,
      },
      { status: 200 },
    )
  } catch (error: unknown) {
    return NextResponse.json(
      {
        error: 'Migration failed',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
