'use client'

import { AI_PROVIDERS, findProvider, type ProviderId } from '@/lib/ai/providers'
import { Eye, EyeOff, Sparkles } from 'lucide-react'
import { FormEvent, useEffect, useState } from 'react'
import { toast } from 'sonner'

type PublicSettings = {
  configured: boolean
  provider: ProviderId
  model: string
  baseUrl: string
  keyHint: string | null
}

const EMPTY: PublicSettings = {
  configured: false,
  provider: 'deepseek',
  model: 'deepseek-chat',
  baseUrl: '',
  keyHint: '',
}

const fieldClass =
  'min-h-11 w-full rounded-[8px] border border-input bg-[#242424] px-3 text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring'

export default function AiSection() {
  const [settings, setSettings] = useState<PublicSettings>(EMPTY)
  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const load = async () => {
      const response = await fetch('/api/ai/settings')
      const data = await response.json()
      if (response.ok && data.configured) {
        setSettings({
          configured: true,
          provider: data.provider,
          model: data.model,
          baseUrl: data.baseUrl ?? '',
          keyHint: data.keyHint ?? '',
        })
      }
      setLoading(false)
    }
    load()
  }, [])

  const onProvider = (providerId: ProviderId) => {
    const next = findProvider(providerId)
    setSettings((current) => {
      const previous = findProvider(current.provider)
      const modelUntouched = !current.model || current.model === previous?.defaultModel
      return {
        ...current,
        provider: providerId,
        model: modelUntouched ? next?.defaultModel ?? '' : current.model,
        baseUrl: providerId === 'compatible' ? current.baseUrl : '',
      }
    })
  }

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    const response = await fetch('/api/ai/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: settings.provider,
        model: settings.model,
        baseUrl: settings.baseUrl,
        apiKey,
      }),
    })
    const data = await response.json()
    setSaving(false)
    if (!response.ok) return toast.error(data.error || 'No se pudo guardar')
    setSettings({
      configured: true,
      provider: data.provider,
      model: data.model,
      baseUrl: data.baseUrl ?? '',
      keyHint: data.keyHint ?? '',
    })
    setApiKey('')
    setShowKey(false)
    toast.success('La IA usará esta cuenta')
  }

  const remove = async () => {
    const response = await fetch('/api/ai/settings', { method: 'DELETE' })
    if (!response.ok) return toast.error('No se pudo quitar la clave')
    setSettings(EMPTY)
    setApiKey('')
    setShowKey(false)
    toast.success('Clave eliminada')
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-[12px] border border-[#343034] bg-[#191919]" />
  }

  return (
    <section className="rounded-[12px] border border-[#343034] bg-[#191919] p-6">
      <div className="flex items-center gap-2">
        <Sparkles className="h-5 w-5 shrink-0 text-[#c994ff]" aria-hidden="true" />
        <h2 className="text-[18px] font-semibold text-[#c994ff]">Inteligencia artificial</h2>
      </div>
      <p className="mt-1 text-sm text-[#b7b0bc]">
        La clave se guarda cifrada y solo se usa en el servidor para el consejo del mes y el
        registro por frase.
      </p>
      <form onSubmit={save} className="mt-5 flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm text-[#b7b0bc]">
          Proveedor
          <select
            className="selectField min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            value={settings.provider}
            onChange={(event) => onProvider(event.target.value as ProviderId)}
          >
            {AI_PROVIDERS.map((provider) => (
              <option key={provider.id} value={provider.id} className="bg-[#191919] text-[#f5f2f6]">
                {provider.label}
              </option>
            ))}
          </select>
        </label>
        {settings.provider === 'compatible' && (
          <label className="flex flex-col gap-1.5 text-sm text-[#b7b0bc]">
            URL base
            <input
              className={fieldClass}
              placeholder="https://api.ejemplo.com/v1"
              value={settings.baseUrl}
              onChange={(event) =>
                setSettings((current) => ({ ...current, baseUrl: event.target.value }))
              }
              required
            />
          </label>
        )}
        <label className="flex flex-col gap-1.5 text-sm text-[#b7b0bc]">
          Modelo
          <input
            className={fieldClass}
            value={settings.model}
            onChange={(event) =>
              setSettings((current) => ({ ...current, model: event.target.value }))
            }
            required
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm text-[#b7b0bc]">
          API key
          <div className="flex gap-2">
            <input
              type={showKey ? 'text' : 'password'}
              autoComplete="off"
              className={`min-w-0 flex-1 ${fieldClass}`}
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              placeholder={settings.configured ? `Guardada ${settings.keyHint}` : 'Pega tu clave'}
              required={!settings.configured}
            />
            <button
              type="button"
              onClick={() => setShowKey((current) => !current)}
              aria-label={showKey ? 'Ocultar clave' : 'Mostrar clave'}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border border-input bg-[#242424] text-[#b7b0bc] transition-colors hover:bg-white/5 hover:text-[#f5f2f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {showKey ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
            </button>
          </div>
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {settings.configured ? (
            <button
              type="button"
              onClick={remove}
              className="min-h-11 text-sm text-[#b7b0bc] underline underline-offset-4 hover:text-[#f5f2f6]"
            >
              Quitar clave
            </button>
          ) : (
            <span className="text-sm text-[#766d7c]">
              Sin clave, el consejo y el registro por frase quedan apagados.
            </span>
          )}
          <button
            disabled={saving}
            className="inline-flex min-h-11 items-center justify-center rounded-[8px] bg-[#242424] px-4 text-sm font-semibold text-[#f5f2f6] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            {saving ? 'Guardando…' : 'Guardar clave'}
          </button>
        </div>
      </form>
    </section>
  )
}
