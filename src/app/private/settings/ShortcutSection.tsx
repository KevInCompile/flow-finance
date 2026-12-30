'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { RefreshCw } from 'lucide-react'
import DeleteConfirmation from '@/app/components/DeleteConfirmation/DeleteConfirmation'

type TokenMeta = {
  id: number
  name: string
  tokenPrefix: string
  createdAt: string
  lastUsedAt: string | null
  revokedAt: string | null
  active: boolean
}

function formatCreated(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('es-CO', { timeZone: 'America/Bogota' })
}

export default function ShortcutSection() {
  const [tokens, setTokens] = useState<TokenMeta[]>([])
  const [loading, setLoading] = useState(true)
  const [freshToken, setFreshToken] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<'regenerate' | 'revoke' | null>(null)
  const tokenRef = useRef<HTMLElement | null>(null)
  const regenerateRef = useRef<HTMLButtonElement>(null)
  const revokeRef = useRef<HTMLButtonElement>(null)
  const nextActionRef = useRef<HTMLButtonElement>(null)

  const active = tokens.find((token) => token.active) ?? null
  const tokenPreview = active ? `${active.tokenPrefix}…` : ''

  const load = async () => {
    const response = await fetch('/api/pending-tokens')
    const data = await response.json().catch(() => null)
    if (response.ok) setTokens((data?.tokens || []) as TokenMeta[])
    setLoading(false)
  }

  useEffect(() => {
    void load()
  }, [])

  const generate = async () => {
    setBusy(true)
    try {
      const response = await fetch('/api/pending-tokens', { method: 'POST' })
      const data = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(data?.error || 'No se pudo generar el token')
        return false
      }
      setFreshToken(String(data.token))
      setTokens((current) => {
        const revoked = current.map((token) =>
          token.active ? { ...token, active: false, revokedAt: new Date().toISOString() } : token,
        )
        return [data.meta as TokenMeta, ...revoked]
      })
      setConfirm(null)
    } catch {
      toast.error('No se pudo generar el token')
      return false
    } finally {
      setBusy(false)
    }
  }

  const revoke = async () => {
    setBusy(true)
    try {
      const response = await fetch('/api/pending-tokens', { method: 'DELETE' })
      const data = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(data?.error || 'No se pudo revocar el token')
        return false
      }
      setFreshToken(null)
      setTokens((current) =>
        current.map((token) =>
          token.active ? { ...token, active: false, revokedAt: new Date().toISOString() } : token,
        ),
      )
      setConfirm(null)
      toast.success('Token revocado')
    } catch {
      toast.error('No se pudo revocar el token')
      return false
    } finally {
      setBusy(false)
    }
  }

  const copyToken = async () => {
    if (!freshToken) return
    try {
      await navigator.clipboard.writeText(freshToken)
      toast.success('Token copiado')
    } catch {
      const node = tokenRef.current
      if (node) {
        const range = document.createRange()
        range.selectNodeContents(node)
        const selection = window.getSelection()
        selection?.removeAllRanges()
        selection?.addRange(range)
      }
      toast.error('No se pudo copiar. Mantén presionado el token y elige Copiar.')
    }
  }

  // A successful action unmounts the opening button, so focus moves to the button that replaces it.
  const restoreFocus = (event: Event, opener: RefObject<HTMLButtonElement>) => {
    event.preventDefault()
    const target = opener.current ?? nextActionRef.current
    target?.focus()
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-[12px] border border-[#343034] bg-[#191919]" />
  }

  return (
    <section className="rounded-[12px] border border-[#343034] bg-[#191919] p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[18px] font-semibold text-[#c994ff]">Atajo de iPhone</h2>
        <Link
          href="/private/review"
          className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#d9b2ff] underline-offset-4 hover:underline"
        >
          Ver Por revisar
        </Link>
      </div>
      <p className="mt-1 text-sm text-[#b7b0bc]">
        Envía a Por revisar los pagos que detecte una automatización de Atajos. Nada se registra
        hasta que lo confirmes.
      </p>

      {freshToken ? (
        <div className="mt-5 flex flex-col gap-3 rounded-[8px] border border-[#60417d] bg-[#2b2037] p-4">
          <p className="text-sm text-[#f5f2f6]">
            Copia este token ahora. Por seguridad no volverá a mostrarse.
          </p>
          <code
            ref={(node) => {
              tokenRef.current = node
            }}
            className="break-all rounded-[8px] bg-[#242424] px-3 py-3 text-[16px] text-[#f5f2f6]"
          >
            {freshToken}
          </code>
          <div className="flex flex-wrap gap-2">
            <button
              ref={nextActionRef}
              type="button"
              onClick={() => void copyToken()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-sm font-semibold text-[#171309]"
            >
              Copiar
            </button>
            <button
              type="button"
              onClick={() => setFreshToken(null)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-4 text-sm font-semibold text-[#f5f2f6]"
            >
              Ya lo copié
            </button>
          </div>
        </div>
      ) : null}

      {!active && !freshToken ? (
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-[#b7b0bc]">Aún no tienes un token.</span>
          <button
            ref={nextActionRef}
            type="button"
            disabled={busy}
            onClick={() => void generate()}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-sm font-semibold text-[#171309] disabled:opacity-60"
          >
            {busy ? 'Generando…' : 'Generar token'}
          </button>
        </div>
      ) : null}

      {active && !freshToken ? (
        <div className="mt-5 flex flex-col gap-3">
          <p className="text-sm text-[#b7b0bc]">
            Token activo: {active.tokenPrefix}… · Creado el {formatCreated(active.createdAt)}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              ref={regenerateRef}
              type="button"
              disabled={busy}
              onClick={() => setConfirm('regenerate')}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-4 text-sm font-semibold text-[#f5f2f6] disabled:opacity-60"
            >
              Regenerar token
            </button>
            <button
              ref={revokeRef}
              type="button"
              disabled={busy}
              onClick={() => setConfirm('revoke')}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-4 text-sm font-semibold text-[#f87171] disabled:opacity-60"
            >
              Revocar token
            </button>
          </div>
        </div>
      ) : null}

      {active || freshToken ? (
        <div className="mt-5 flex flex-col gap-4">
          <a
            href="https://www.icloud.com/shortcuts/cfbe3bfa84674d7ea3a5c0df05e97a80"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-sm font-semibold text-[#171309] transition-colors hover:bg-[#e5b81a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-fit"
          >
            Instalar atajo
          </a>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-[#b7b0bc]">
            <li>Genera y copia el token.</li>
            <li>Instala el atajo.</li>
            <li>
              Ábrelo y reemplaza <code className="text-[#f5f2f6]">PEGA_TU_TOKEN</code> en el primer
              bloque de Texto por tu token.
            </li>
            <li>
              Toca la flecha del bloque «Cuando se use…» y activa la automatización. Llega apagada.
              Si te ofrece pedir confirmación antes de ejecutar, déjala desactivada.
            </li>
          </ol>
          <p className="text-sm text-[#b7b0bc]">
            Funciona con los pagos que haces acercando el iPhone al datáfono. Si lo ejecutas a mano
            va a dar error, porque no hay un pago.
          </p>
        </div>
      ) : null}

      <DeleteConfirmation
        open={confirm === 'revoke'}
        onOpenChange={(open) => {
          if (!open) setConfirm(null)
        }}
        onCloseAutoFocus={(event) => restoreFocus(event, revokeRef)}
        title="¿Revocar el token?"
        itemCategory="TOKEN"
        itemName={tokenPreview}
        message="El Atajo dejará de enviar movimientos hasta que generes uno nuevo."
        confirmLabel="Revocar token"
        pendingLabel="Revocando…"
        deleteItem={revoke}
      />

      <DeleteConfirmation
        open={confirm === 'regenerate'}
        onOpenChange={(open) => {
          if (!open) setConfirm(null)
        }}
        onCloseAutoFocus={(event) => restoreFocus(event, regenerateRef)}
        title="¿Regenerar el token?"
        itemCategory="TOKEN"
        itemName={tokenPreview}
        message="El token actual dejará de funcionar y tendrás que actualizar el Atajo."
        confirmLabel="Regenerar token"
        pendingLabel="Regenerando…"
        icon={<RefreshCw size={16} aria-hidden="true" />}
        deleteItem={generate}
      />
    </section>
  )
}
