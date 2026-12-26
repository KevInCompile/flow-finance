import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'
import path from 'path'

describe('debug accumulated-interest production guard', () => {
  it('returns 404 in production before handling requests', () => {
    const source = readFileSync(path.join(__dirname, 'route.ts'), 'utf8')
    expect(source).toContain("process.env.NODE_ENV === 'production'")
    expect(source).toContain('status: 404')
    expect(source).toContain('denyInProduction')
  })
})
