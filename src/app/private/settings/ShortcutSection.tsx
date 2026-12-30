'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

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

  const active = tokens.find((token) => token.active) ?? null
  const ingestUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/ingest/shortcut`
      : '/api/ingest/shortcut'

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
    const response = await fetch('/api/pending-tokens', { method: 'POST' })
    const data = await response.json().catch(() => null)
    setBusy(false)
    if (!response.ok) {
      toast.error(data?.error || 'No se pudo generar el token')
      return
    }
    setFreshToken(String(data.token))
    setTokens((current) => {
      const revoked = current.map((token) =>
        token.active ? { ...token, active: false, revokedAt: new Date().toISOString() } : token,
      )
      return [data.meta as TokenMeta, ...revoked]
    })
    setConfirm(null)
  }

  const revoke = async () => {
    setBusy(true)
    const response = await fetch('/api/pending-tokens', { method: 'DELETE' })
    const data = await response.json().catch(() => null)
    setBusy(false)
    if (!response.ok) {
      toast.error(data?.error || 'No se pudo revocar el token')
      return
    }
    setFreshToken(null)
    setTokens((current) =>
      current.map((token) =>
        token.active ? { ...token, active: false, revokedAt: new Date().toISOString() } : token,
      ),
    )
    setConfirm(null)
    toast.success('Token revocado')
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

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(ingestUrl)
      toast.success('URL copiada')
    } catch {
      toast.error('No se pudo copiar la URL')
    }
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
              type="button"
              disabled={busy}
              onClick={() => setConfirm('regenerate')}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-4 text-sm font-semibold text-[#f5f2f6] disabled:opacity-60"
            >
              Regenerar token
            </button>
            <button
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

      {/*<details className="mt-5 rounded-[8px] border border-[#343034] bg-[#242424]/30 p-4">
        <summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-[#f5f2f6]">
          Cómo crear la automatización (iOS 26 o anterior)
        </summary>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-[#b7b0bc]">
          <li>
            Abre Atajos, toca Automatización y luego +. Si aparece, elige «Crear automatización
            personal».
          </li>
          <li>
            Elige «Transacción» (en algunas versiones de iOS puede llamarse «Wallet») y selecciona
            tu tarjeta de Wallet.
          </li>
          <li>Elige «Ejecutar inmediatamente» y toca Siguiente.</li>
          <li>
            Agrega la acción «Obtener contenido de URL» con{' '}
            <code className="break-all text-[#f5f2f6]">{ingestUrl}</code>.{' '}
            <button
              type="button"
              onClick={() => void copyUrl()}
              className="inline-flex min-h-[44px] items-center font-medium text-[#d9b2ff] underline-offset-2 hover:underline"
            >
              Copiar URL
            </button>
          </li>
          <li>
            Toca «Mostrar más», cambia el método a POST y agrega el encabezado Authorization con
            Bearer &lt;token&gt; (usa el token que generaste aquí).
          </li>
          <li>
            En «Solicitar cuerpo» elige JSON y agrega cada clave en una línea (en iOS el cuerpo se
            arma campo por campo):
            <ul className="mt-2 list-none space-y-1 pl-0 font-mono text-[12px] text-[#f5f2f6]">
              <li>
                <span className="text-[#b7b0bc]">amount</span> → importe de la transacción (acepta
                $18.000, COP&nbsp;18.000 o con espacios no separables)
              </li>
              <li>
                <span className="text-[#b7b0bc]">merchant</span> → comercio de la transacción
              </li>
              <li>
                <span className="text-[#b7b0bc]">card</span> → tarjeta (opcional)
              </li>
            </ul>
            Si no envías fecha, el servidor usa la fecha actual en America/Bogota.
          </li>
          <li>
            Toca Listo. En tu próximo pago con Wallet, el gasto debe aparecer en Por revisar.
          </li>
        </ol>
      </details> */}

      <Dialog open={confirm != null} onOpenChange={(open) => !open && setConfirm(null)}>
        <DialogContent
          aria-describedby={undefined}
          className="grid-cols-[minmax(0,1fr)] gap-4 rounded-[12px] border border-[#39343b] bg-[#191919] p-[22px] [&>button:last-child]:right-2 [&>button:last-child]:top-2 [&>button:last-child]:flex [&>button:last-child]:h-11 [&>button:last-child]:w-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:rounded-md [&>button:last-child]:text-[#f5f2f6] [&>button:last-child]:opacity-100"
        >
          <DialogHeader className="space-y-0 text-left">
            <DialogTitle className="pr-10 text-left text-xl font-semibold text-[#f5f2f6]">
              {confirm === 'regenerate' ? '¿Regenerar el token?' : '¿Revocar el token?'}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-[#b7b0bc]">
            {confirm === 'regenerate'
              ? 'El token actual dejará de funcionar y tendrás que actualizar el Atajo.'
              : 'El Atajo dejará de enviar movimientos hasta que generes uno nuevo.'}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setConfirm(null)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#242424] px-4 text-[13px] font-semibold text-[#f5f2f6]"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (confirm === 'regenerate') void generate()
                else void revoke()
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-[13px] font-semibold text-[#171309] disabled:opacity-60"
            >
              {confirm === 'regenerate' ? 'Sí, regenerar' : 'Sí, revocar'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  )
}
