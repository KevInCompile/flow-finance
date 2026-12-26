import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'
import path from 'path'

describe('migrations route hardening', () => {
  const source = readFileSync(path.join(__dirname, 'route.ts'), 'utf8')

  it('only exposes POST and delegates to the atomic runner', () => {
    expect(source).toContain('export async function POST')
    expect(source).not.toMatch(/export async function GET/)
    expect(source).toContain('runPendingMigrations')
    expect(source).toContain('assertCronAuth')
  })

  it('returns a generic error without leaking SQL details', () => {
    expect(source).toContain("{ error: 'Migration failed' }")
    expect(source).toContain("console.error('[migrations]'")
    expect(source).not.toContain('details:')
  })
})
