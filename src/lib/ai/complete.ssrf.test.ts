import { beforeEach, describe, expect, it, vi } from 'vitest'

const assertPublicHttpsMock = vi.fn(async (url: string) => url.replace(/\/$/, ''))
const fetchMock = vi.fn()

vi.mock('./settings', () => ({
  assertPublicHttps: (...args: unknown[]) => assertPublicHttpsMock(...args),
}))

describe('completeText custom base URL SSRF recheck', () => {
  beforeEach(() => {
    vi.resetModules()
    assertPublicHttpsMock.mockClear()
    assertPublicHttpsMock.mockImplementation(async (url: string) => url.replace(/\/$/, ''))
    fetchMock.mockReset()
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: 'ok' } }] }),
    })
    vi.stubGlobal('fetch', fetchMock)
  })

  it('re-validates a custom/user-configured base URL immediately before fetch', async () => {
    const { completeText } = await import('./complete')
    await completeText({
      provider: 'compatible',
      model: 'local-model',
      apiKey: 'sk-test-key',
      baseURL: 'https://llm.example.com/v1',
      system: 'sys',
      prompt: 'hi',
    })

    expect(assertPublicHttpsMock).toHaveBeenCalledWith('https://llm.example.com/v1')
    expect(fetchMock).toHaveBeenCalledWith(
      'https://llm.example.com/v1/chat/completions',
      expect.objectContaining({ method: 'POST', redirect: 'error' }),
    )
    expect(assertPublicHttpsMock.mock.invocationCallOrder[0]).toBeLessThan(
      fetchMock.mock.invocationCallOrder[0],
    )
  })

  it('does not re-validate built-in provider base URLs', async () => {
    const { completeText } = await import('./complete')
    await completeText({
      provider: 'openai',
      model: 'gpt-4o-mini',
      apiKey: 'sk-test-key',
      baseURL: null,
      system: 'sys',
      prompt: 'hi',
    })

    expect(assertPublicHttpsMock).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.openai.com/v1/chat/completions',
      expect.any(Object),
    )
  })

  it('blocks the fetch when assertPublicHttps rejects a stored custom URL', async () => {
    assertPublicHttpsMock.mockRejectedValue(new Error('Esa URL no está permitida'))
    const { completeText } = await import('./complete')

    await expect(
      completeText({
        provider: 'compatible',
        model: 'local-model',
        apiKey: 'sk-test-key',
        baseURL: 'https://evil.internal/v1',
        system: 'sys',
        prompt: 'hi',
      }),
    ).rejects.toThrow(/no está permitida/)

    expect(fetchMock).not.toHaveBeenCalled()
  })
})
