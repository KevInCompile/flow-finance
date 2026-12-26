import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'
import path from 'path'

describe('middleware auth gate', () => {
  it('protects /private with next-auth withAuth instead of a cookie path matcher', () => {
    const source = readFileSync(path.join(__dirname, 'middleware.ts'), 'utf8')
    expect(source).toContain("from 'next-auth/middleware'")
    expect(source).toContain('withAuth')
    expect(source).toContain("/private/:path*")
    expect(source).not.toContain('/app/:path*')
    expect(source).not.toContain('NEXT_COOKIE')
  })
})
