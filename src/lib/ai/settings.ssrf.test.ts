import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const lookupMock = vi.fn()

vi.mock('dns/promises', () => ({
  lookup: (...args: unknown[]) => lookupMock(...args),
}))

describe('assertPublicHttps anti-SSRF', () => {
  beforeEach(() => {
    vi.resetModules()
    lookupMock.mockReset()
  })

  afterEach(() => {
    lookupMock.mockReset()
  })

  it('rejects non-https and blocked hostnames without DNS', async () => {
    const { assertPublicHttps } = await import('./settings')
    await expect(assertPublicHttps('http://example.com')).rejects.toThrow(/https/)
    await expect(assertPublicHttps('https://localhost/v1')).rejects.toThrow(/no está permitida/)
    await expect(assertPublicHttps('https://127.0.0.1/v1')).rejects.toThrow(/no está permitida/)
    await expect(assertPublicHttps('https://[::1]/v1')).rejects.toThrow(/no está permitida/)
    expect(lookupMock).not.toHaveBeenCalled()
  })

  it('rejects when any resolved address is private', async () => {
    lookupMock.mockResolvedValue([
      { address: '8.8.8.8', family: 4 },
      { address: '10.0.0.5', family: 4 },
    ])
    const { assertPublicHttps } = await import('./settings')
    await expect(assertPublicHttps('https://evil.example/v1')).rejects.toThrow(/no está permitida/)
    expect(lookupMock).toHaveBeenCalledWith('evil.example', { all: true })
  })

  it('rejects when DNS resolves to ULA or loopback IPv6', async () => {
    lookupMock.mockResolvedValue([{ address: 'fc00::1', family: 6 }])
    const { assertPublicHttps } = await import('./settings')
    await expect(assertPublicHttps('https://ula.example')).rejects.toThrow(/no está permitida/)
  })

  it('allows public HTTPS hosts whose DNS is fully public', async () => {
    lookupMock.mockResolvedValue([
      { address: '1.1.1.1', family: 4 },
      { address: '2001:4860:4860::8888', family: 6 },
    ])
    const { assertPublicHttps } = await import('./settings')
    await expect(assertPublicHttps('https://api.openai.com/v1/')).resolves.toBe(
      'https://api.openai.com/v1',
    )
  })

  it('rejects when DNS lookup fails', async () => {
    lookupMock.mockRejectedValue(new Error('ENOTFOUND'))
    const { assertPublicHttps } = await import('./settings')
    await expect(assertPublicHttps('https://missing.example')).rejects.toThrow(/resolver/)
  })
})
