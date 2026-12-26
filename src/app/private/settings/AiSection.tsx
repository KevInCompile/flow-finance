'use client'

import { AI_PROVIDERS, findProvider, type ProviderId } from '@/lib/ai/providers'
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

const fieldClass = 'h-12 w-full rounded-md border-2 border-white bg-transparent px-3 text-white outline-none'

export default function AiSection() {
  const [settings, setSettings] = useState<PublicSettings>(EMPTY)
  const [apiKey, setApiKey] = useState('')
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
    toast.success('La IA usará esta cuenta')
  }

  const remove = async () => {
    const response = await fetch('/api/ai/settings', { method: 'DELETE' })
    if (!response.ok) return toast.error('No se pudo quitar la clave')
    setSettings(EMPTY)
    setApiKey('')
    toast.success('Clave eliminada')
  }

  if (loading) return <div className="h-64 animate-pulse rounded-xl bg-[#191919]" />

  return (
    <section className="rounded-xl bg-[#191919] p-6 shadow-lg">
      <h2 className="text-lg font-semibold text-purple-500">Inteligencia artificial</h2>
      <p className="mt-1 text-sm text-gray-400">
        La clave se guarda cifrada y solo se usa en el servidor para el consejo del mes y el registro por frase.
      </p>
      <form onSubmit={save} className="mt-5 flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm text-gray-300">
          Proveedor
          <select className="selectField" value={settings.provider} onChange={(event) => onProvider(event.target.value as ProviderId)}>
            {AI_PROVIDERS.map((provider) => (
              <option key={provider.id} value={provider.id} className="text-black">
                {provider.label}
              </option>
            ))}
          </select>
        </label>
        {settings.provider === 'compatible' && (
          <label className="flex flex-col gap-1 text-sm text-gray-300">
            URL base
            <input
              className={fieldClass}
              placeholder="https://api.ejemplo.com/v1"
              value={settings.baseUrl}
              onChange={(event) => setSettings((current) => ({ ...current, baseUrl: event.target.value }))}
              required
            />
          </label>
        )}
        <label className="flex flex-col gap-1 text-sm text-gray-300">
          Modelo
          <input
            className={fieldClass}
            value={settings.model}
            onChange={(event) => setSettings((current) => ({ ...current, model: event.target.value }))}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-gray-300">
          API key
          <input
            type="password"
            autoComplete="off"
            className={fieldClass}
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
            placeholder={settings.configured ? `Guardada ${settings.keyHint}` : 'Pega tu clave'}
            required={!settings.configured}
          />
        </label>
        <div className="flex items-center justify-between gap-3">
          {settings.configured ? (
            <button type="button" onClick={remove} className="text-sm text-gray-400 underline">
              Quitar clave
            </button>
          ) : (
            <span className="text-sm text-gray-500">Sin clave, el consejo y el registro por frase quedan apagados.</span>
          )}
          <button disabled={saving} className="rounded-md bg-palette px-4 py-2 font-medium text-black disabled:opacity-60">
            {saving ? 'Guardando…' : 'Guardar IA'}
          </button>
        </div>
      </form>
    </section>
  )
}
