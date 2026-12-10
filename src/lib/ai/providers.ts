export const AI_PROVIDERS = [
  {
    id: 'deepseek',
    label: 'DeepSeek',
    defaultModel: 'deepseek-chat',
    baseURL: 'https://api.deepseek.com/v1',
    protocol: 'openai',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    baseURL: 'https://api.openai.com/v1',
    protocol: 'openai',
  },
  {
    id: 'groq',
    label: 'Groq',
    defaultModel: 'llama-3.3-70b-versatile',
    baseURL: 'https://api.groq.com/openai/v1',
    protocol: 'openai',
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    defaultModel: 'gemini-2.5-flash',
    baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai',
    protocol: 'openai',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    defaultModel: 'openai/gpt-4o-mini',
    baseURL: 'https://openrouter.ai/api/v1',
    protocol: 'openai',
  },
  {
    id: 'anthropic',
    label: 'Anthropic',
    defaultModel: 'claude-3-5-haiku-latest',
    baseURL: 'https://api.anthropic.com',
    protocol: 'anthropic',
  },
  {
    id: 'compatible',
    label: 'Otro (compatible con OpenAI)',
    defaultModel: '',
    baseURL: '',
    protocol: 'openai',
  },
] as const

export type ProviderId = (typeof AI_PROVIDERS)[number]['id']

export function findProvider(id: string) {
  return AI_PROVIDERS.find((provider) => provider.id === id)
}
