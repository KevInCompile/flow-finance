import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'
import path from 'path'

describe('income route ownership', () => {
  const source = readFileSync(path.join(__dirname, 'route.ts'), 'utf8')

  it('scopes POST account checks and balance updates by user_id inside withTransaction', () => {
    expect(source).toContain('withTransaction')
    expect(source).toContain('SELECT id FROM accounts WHERE id = ${accountId} AND user_id = ${userId}')
    expect(source).toContain('WHERE id = ${accountId} AND user_id = ${userId}')
  })

  it('scopes DELETE income lookup by user_id', () => {
    expect(source).toContain('SELECT value, account_id FROM incomes WHERE Id = ${id} AND user_id = ${userId}')
    expect(source).toContain('DELETE FROM incomes WHERE id = ${id} AND user_id = ${userId}')
  })

  it('uses zod validation and handleError for safe client responses', () => {
    expect(source).toContain('incomeCreateSchema')
    expect(source).toContain('handleError')
  })
})
