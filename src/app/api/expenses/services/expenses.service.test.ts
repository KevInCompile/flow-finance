import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'
import path from 'path'

describe('GET_EXPENSES join isolation', () => {
  it('scopes account and category joins to expense owner', () => {
    const source = readFileSync(path.join(__dirname, 'expenses.service.ts'), 'utf8')

    expect(source).toContain('INNER JOIN accounts AS a ON e.account_id = a.id AND a.user_id = e.user_id')
    expect(source).toContain(
      'INNER JOIN categories AS c ON e.category_id = c.id AND c.user_id = e.user_id',
    )
  })
})
