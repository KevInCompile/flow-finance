import { neonConfig } from '@neondatabase/serverless'

const installed = Symbol.for('ghost-finance.neon-retry')

function requestUrl(input: RequestInfo | URL) {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.href
  return input.url
}

function isTransient(error: unknown) {
  const parts = [error]
  if (error && typeof error === 'object') {
    if ('cause' in error) parts.push(error.cause)
    if ('sourceError' in error) parts.push(error.sourceError)
  }
  const text = parts.map((part) => String(part)).join(' ')
  return /ECONNRESET|fetch failed|ETIMEDOUT|EAI_AGAIN|UND_ERR_SOCKET|other side closed/i.test(text)
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function installNeonRetry() {
  const target = globalThis as typeof globalThis & { [installed]?: boolean }
  if (target[installed]) return
  target[installed] = true

  const original = globalThis.fetch.bind(globalThis)
  const retryingFetch: typeof fetch = async (input, init) => {
    const url = requestUrl(input)
    if (!url.includes('neon.tech')) return original(input, init)

    let last: unknown
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await original(input, init)
      } catch (error) {
        last = error
        if (!isTransient(error) || attempt === 2) throw error
        await wait(350 * (attempt + 1))
      }
    }
    throw last
  }

  globalThis.fetch = retryingFetch
  neonConfig.fetchFunction = retryingFetch
}
