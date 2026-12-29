import { beforeEach, describe, expect, it, vi } from 'vitest'

const { queryRawMock, queryRawParamsMock, withRawTransactionMock, execMock } = vi.hoisted(() => {
  const execMock = vi.fn()
  const withRawTransactionMock = vi.fn(async (run: (exec: typeof execMock) => Promise<unknown>) =>
    run(execMock),
  )
  return {
    queryRawMock: vi.fn(),
    queryRawParamsMock: vi.fn(),
    withRawTransactionMock,
    execMock,
  }
})

vi.mock('@/lib/db-raw', () => ({
  queryRaw: (...args: unknown[]) => queryRawMock(...args),
  queryRawParams: (...args: unknown[]) => queryRawParamsMock(...args),
  withRawTransaction: (run: (exec: typeof execMock) => Promise<unknown>) =>
    withRawTransactionMock(run),
}))

import {
  BASELINE_TABLE_BY_MIGRATION,
  EXCLUDED_MIGRATION_FILES,
  selectMigrationFiles,
  shouldBaselineMigration,
  splitStatements,
} from './run-migrations'
import { readFileSync } from 'fs'
import path from 'path'

describe('selectMigrationFiles', () => {
  it('excludes run-migrations.sql and keeps only numbered SQL files', () => {
    expect(
      selectMigrationFiles([
        'run-migrations.sql',
        '008_gmail_connections.sql',
        'notes.txt',
        '010_categories_type.sql',
        '009_notifications.sql',
        '007_fresh_schema.sql',
        '006_user_ai_settings.sql',
      ]),
    ).toEqual([
      '006_user_ai_settings.sql',
      '007_fresh_schema.sql',
      '008_gmail_connections.sql',
      '009_notifications.sql',
      '010_categories_type.sql',
    ])

  })

  it('lists run-migrations.sql as an excluded migration file', () => {
    expect(EXCLUDED_MIGRATION_FILES.has('run-migrations.sql')).toBe(true)
  })
})

describe('splitStatements', () => {
  it('drops comment-only chunks', () => {
    expect(
      splitStatements(`
        -- only a comment
        CREATE TABLE IF NOT EXISTS demo (id INT);
        -- trailing
      `),
    ).toEqual(['CREATE TABLE IF NOT EXISTS demo (id INT)'])
  })
})

describe('shouldBaselineMigration', () => {
  beforeEach(() => {
    queryRawParamsMock.mockReset()
  })

  it('baselines 007 when users already exists (production schema)', async () => {
    queryRawParamsMock.mockResolvedValueOnce({ rows: [{ '?column?': 1 }] })
    await expect(shouldBaselineMigration('007_fresh_schema.sql')).resolves.toBe(true)
    expect(queryRawParamsMock.mock.calls[0][1]).toEqual(['users'])
  })

  it('does not baseline 008 when user_gmail_connections is missing', async () => {
    queryRawParamsMock.mockResolvedValueOnce({ rows: [] })
    await expect(shouldBaselineMigration('008_gmail_connections.sql')).resolves.toBe(false)
    expect(queryRawParamsMock.mock.calls[0][1]).toEqual(['user_gmail_connections'])
  })

  it('maps historical files to baseline probe tables', () => {
    expect(BASELINE_TABLE_BY_MIGRATION['006_user_ai_settings.sql']).toBe('user_ai_settings')
    expect(BASELINE_TABLE_BY_MIGRATION['008_gmail_connections.sql']).toBe(
      'user_gmail_connections',
    )
  })
})

describe('migration route uses atomic apply', () => {
  it('wraps each migration file apply with withRawTransaction in the runner', () => {
    const source = readFileSync(path.join(__dirname, 'run-migrations.ts'), 'utf8')
    expect(source).toContain('withRawTransaction')
    expect(source).toContain('INSERT INTO schema_migrations')
    expect(source).toContain('EXCLUDED_MIGRATION_FILES')
    expect(source).toMatch(/for \(const statement of statements\)/)
  })
})

describe('013_period_start_day migration', () => {
  it('is numbered, selected by the runner, and adds period_start_day idempotently', () => {
    const filename = '013_period_start_day.sql'
    expect(selectMigrationFiles([filename, 'run-migrations.sql'])).toEqual([filename])
    const sql = readFileSync(
      path.join(__dirname, '../libs/migrations', filename),
      'utf8',
    )
    expect(sql).toMatch(/ADD COLUMN IF NOT EXISTS period_start_day/)
    expect(sql).toMatch(/DEFAULT 1/)
    expect(sql).toMatch(/period_start_day >= 1 AND period_start_day <= 31/)
  })
})
