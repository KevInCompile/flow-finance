import { assertPublicHttps } from './settings'
import { findProvider, type ProviderId } from './providers'

type CompleteInput = {
  provider: ProviderId
  model: string
  apiKey: string
  baseURL?: string | null
  system: string
  prompt: string
  json?: boolean
  /** Override default 25s fetch timeout. */
  timeoutMs?: number
  /** Cap completion length when the provider supports it. */
  maxTokens?: number
}

export async function completeText(input: CompleteInput) {
  const provider = findProvider(input.provider)
  if (!provider) throw new Error('Proveedor de IA no soportado')

  const customBaseURL = input.baseURL?.trim() || null
  const baseURL = (customBaseURL || provider.baseURL).replace(/\/$/, '')
  if (!baseURL) throw new Error('Falta la URL del proveedor')

  const revalidateCustomBase = Boolean(customBaseURL)

  if (provider.protocol === 'anthropic' && input.provider === 'anthropic') {
    return completeAnthropic(input, baseURL, revalidateCustomBase)
  }
  return completeOpenAI(input, baseURL, revalidateCustomBase)
}

async function safeBaseURL(baseURL: string, revalidateCustomBase: boolean) {
  if (!revalidateCustomBase) return baseURL.replace(/\/$/, '')
  // Re-check immediately before fetch to cover stored URLs and DNS rebinding.
  return assertPublicHttps(baseURL)
}

async function completeOpenAI(
  input: CompleteInput,
  baseURL: string,
  revalidateCustomBase: boolean,
) {
  const safeBase = await safeBaseURL(baseURL, revalidateCustomBase)
  const body: Record<string, unknown> = {
    model: input.model,
    temperature: 0.3,
    messages: [
      { role: 'system', content: input.system },
      { role: 'user', content: input.prompt },
    ],
  }
  if (input.json) body.response_format = { type: 'json_object' }
  if (input.maxTokens != null) body.max_tokens = input.maxTokens

  const response = await fetch(`${safeBase}/chat/completions`, {
    method: 'POST',
    redirect: 'error',
    headers: {
      Authorization: `Bearer ${input.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(input.timeoutMs ?? 25000),
  })

  if (!response.ok && input.json && response.status === 400) {
    return completeOpenAI({ ...input, json: false }, baseURL, revalidateCustomBase)
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const message = payload?.error?.message || payload?.message || 'El proveedor rechazó la solicitud'
    throw new Error(String(message).slice(0, 240))
  }

  const text = payload?.choices?.[0]?.message?.content
  if (!text || typeof text !== 'string') throw new Error('El proveedor no devolvió texto')
  return text
}

async function completeAnthropic(
  input: CompleteInput,
  baseURL: string,
  revalidateCustomBase: boolean,
) {
  const safeBase = await safeBaseURL(baseURL, revalidateCustomBase)
  const response = await fetch(`${safeBase}/v1/messages`, {
    method: 'POST',
    redirect: 'error',
    headers: {
      'x-api-key': input.apiKey,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: input.model,
      max_tokens: input.maxTokens ?? 1400,
      system: input.system,
      messages: [{ role: 'user', content: input.prompt }],
    }),
    signal: AbortSignal.timeout(input.timeoutMs ?? 25000),
  })

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const message = payload?.error?.message || 'Anthropic rechazó la solicitud'
    throw new Error(String(message).slice(0, 240))
  }

  const text = payload?.content?.find((part: { type?: string }) => part.type === 'text')?.text
  if (!text || typeof text !== 'string') throw new Error('Anthropic no devolvió texto')
  return text
}

export function extractJson(text: string) {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end <= start) throw new Error('La IA no devolvió un resultado reconocible')
  return JSON.parse(text.slice(start, end + 1))
}
