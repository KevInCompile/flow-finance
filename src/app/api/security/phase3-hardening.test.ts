import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'
import path from 'path'

const root = path.join(__dirname, '../../../..')

describe('Phase 3 docker / gitignore hardening (B7)', () => {
  it('binds Postgres to localhost and requires env credentials', () => {
    const compose = readFileSync(path.join(root, 'docker-compose.yml'), 'utf8')
    expect(compose).toContain('127.0.0.1:5432:5432')
    expect(compose).not.toMatch(/ports:\s*\n\s*-\s*"5432:5432"/)
    expect(compose).toContain('${POSTGRES_USER:?Set POSTGRES_USER}')
    expect(compose).toContain('${POSTGRES_PASSWORD:?Set POSTGRES_PASSWORD}')
    expect(compose).toContain('${POSTGRES_DB:?Set POSTGRES_DB}')
    expect(compose).not.toMatch(/POSTGRES_USER:\s*postgres\b/)
    expect(compose).not.toMatch(/POSTGRES_PASSWORD:\s*postgres\b/)
  })

  it('ignores .env files while allowing .env.example', () => {
    const gitignore = readFileSync(path.join(root, '.gitignore'), 'utf8')
    expect(gitignore).toMatch(/^\.env$/m)
    expect(gitignore).toMatch(/^\.env\.\*$/m)
    expect(gitignore).toContain('!.env.example')
  })
})

describe('Phase 3 console.log cleanup (I4)', () => {
  it('keeps API routes and lib services free of console.log', () => {
    const { execSync } = require('child_process') as typeof import('child_process')
    const output = execSync(
      "rg -n --glob '!**/*.test.ts' 'console\\.log' src/app/api src/lib || true",
      { cwd: root, encoding: 'utf8' },
    ).trim()
    expect(output).toBe('')
  })
})
