import { describe, expect, it } from 'vitest'
import { getClientIp } from './request-ip'

describe('getClientIp', () => {
  it('prefers x-real-ip over X-Forwarded-For', () => {
    const request = new Request('http://localhost', {
      headers: {
        'x-real-ip': '198.51.100.4',
        'x-forwarded-for': '203.0.113.9, 10.0.0.1',
      },
    })
    expect(getClientIp(request)).toBe('198.51.100.4')
  })

  it('uses the first X-Forwarded-For hop when x-real-ip is absent', () => {
    const request = new Request('http://localhost', {
      headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' },
    })
    expect(getClientIp(request)).toBe('203.0.113.9')
  })

  it('falls back to unknown', () => {
    expect(getClientIp(new Request('http://localhost'))).toBe('unknown')
  })
})
