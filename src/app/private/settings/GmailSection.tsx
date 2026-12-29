'use client'

import { FormEvent, useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'

type Connection = {
  connected: boolean
  gmailEmail?: string
  enabled?: boolean
  defaultAccountId?: number | null
  defaultCategoryId?: number | null
  lastSyncedAt?: string | null
  lastSyncStatus?: string | null
  lastSyncError?: string | null
}

type AccountOption = { id: number; name: string }
type CategoryOption = { id: number; name: string; type?: string }

function formatSyncTime(value?: string | null) {
  if (!value) return 'Nunca'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('es-CO', { timeZone: 'America/Bogota' })
}

function StatusBadge({
  tone,
  children,
}: {
  tone: 'success' | 'warning' | 'muted' | 'destructive'
  children: ReactNode
}) {
  const tones = {
    success: 'bg-success-foreground text-success',
    warning: 'bg-warning-foreground text-warning',
    muted: 'bg-secondary text-muted-foreground',
    destructive: 'bg-destructive-foreground text-destructive',
  }
  return (
    <span className={`inline-flex rounded-md px-2 py-1 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  )
}

export default function GmailSection() {
  const [connection, setConnection] = useState<Connection>({ connected: false })
  const [accounts, setAccounts] = useState<AccountOption[]>([])
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [accountId, setAccountId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [enabled, setEnabled] = useState(true)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)

  const load = async () => {
    const [connectionResponse, accountsResponse, categoriesResponse] = await Promise.all([
      fetch('/api/gmail/connection'),
      fetch('/api/account'),
      fetch('/api/categories'),
    ])
    const connectionData = await connectionResponse.json()
    const accountsData = await accountsResponse.json()
    const categoriesData = await categoriesResponse.json()

    if (connectionResponse.ok) {
      setConnection(connectionData)
      setAccountId(
        connectionData.defaultAccountId != null ? String(connectionData.defaultAccountId) : '',
      )
      setCategoryId(
        connectionData.defaultCategoryId != null ? String(connectionData.defaultCategoryId) : '',
      )
      setEnabled(connectionData.enabled !== false)
    }

    if (accountsResponse.ok) {
      const rows = (accountsData.result || []) as AccountOption[]
      setAccounts(rows.map((row) => ({ id: Number(row.id), name: String(row.name) })))
    }

    if (categoriesResponse.ok) {
      const rows = (categoriesData.rows || categoriesData.result || []) as CategoryOption[]
      setCategories(
        rows
          .filter((row) => (row.type ?? 'expense') === 'expense')
          .map((row) => ({ id: Number(row.id), name: String(row.name), type: 'expense' })),
      )
    }

    setLoading(false)
  }

  useEffect(() => {
    load()

    const params = new URLSearchParams(window.location.search)
    const gmail = params.get('gmail')
    if (gmail === 'connected') {
      toast.success('Gmail conectado')
      params.delete('gmail')
      params.delete('reason')
      const next = `${window.location.pathname}${params.toString() ? `?${params}` : ''}`
      window.history.replaceState({}, '', next)
    } else if (gmail === 'error') {
      toast.error(params.get('reason') || 'No se pudo conectar Gmail')
      params.delete('gmail')
      params.delete('reason')
      const next = `${window.location.pathname}${params.toString() ? `?${params}` : ''}`
      window.history.replaceState({}, '', next)
    }
  }, [])

  const saveSettings = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    const response = await fetch('/api/gmail/connection', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        defaultAccountId: accountId ? Number(accountId) : null,
        defaultCategoryId: categoryId ? Number(categoryId) : null,
        enabled,
      }),
    })
    const data = await response.json()
    setSaving(false)
    if (!response.ok) return toast.error(data.error || 'No se pudo guardar')
    setConnection(data)
    toast.success('Preferencias de Gmail guardadas')
  }

  const syncNow = async () => {
    setSyncing(true)
    const response = await fetch('/api/gmail/sync', { method: 'POST' })
    const data = await response.json()
    setSyncing(false)
    if (!response.ok) return toast.error(data.error || 'No se pudo sincronizar')
    const result = data.result || {}
    toast.success(
      `Enviados a Por revisar: ${result.imported ?? 0}. Omitidos: ${result.skipped ?? 0}. Fallidos: ${result.failed ?? 0}.`,
    )
    await load()
  }

  const disconnect = async () => {
    setDisconnecting(true)
    const response = await fetch('/api/gmail/connection', { method: 'DELETE' })
    setDisconnecting(false)
    if (!response.ok) return toast.error('No se pudo desconectar')
    setConnection({ connected: false })
    setAccountId('')
    setCategoryId('')
    setEnabled(true)
    toast.success('Gmail desconectado')
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-[12px] border border-border bg-card" />
  }

  return (
    <section className="rounded-[12px] border border-border bg-card p-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-[18px] font-semibold text-[#c994ff]">Gmail</h2>
        {connection.connected ? (
          <StatusBadge tone="success">Conectado</StatusBadge>
        ) : (
          <StatusBadge tone="muted">Desconectado</StatusBadge>
        )}
        {connection.connected && connection.enabled === false ? (
          <StatusBadge tone="warning">Sync pausada</StatusBadge>
        ) : null}
      </div>
      <p className="mt-1 text-sm text-[#b7b0bc]">
        Conecta tu Gmail para detectar notificaciones de bancos colombianos (Davivienda, Nequi,
        Bancolombia). Los movimientos llegan a Por revisar y solo se registran cuando los confirmas.
        El inicio de sesión normal no pide acceso a tu correo.{' '}
        <Link
          href="/private/review"
          className="inline-flex min-h-[44px] items-center font-medium text-[#d9b2ff] underline-offset-4 hover:underline"
        >
          Ver Por revisar
        </Link>
      </p>

      {!connection.connected ? (
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-caption-foreground">Sin cuenta de Gmail conectada.</span>
          <a
            href="/api/gmail/connect"
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Conectar Gmail
          </a>
        </div>
      ) : (
        <>
          <div className="mt-5 rounded-md border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
            <p>
              Conectado como{' '}
              <span className="font-medium text-foreground">{connection.gmailEmail}</span>
            </p>
            <p className="mt-1">
              Última sincronización: {formatSyncTime(connection.lastSyncedAt)}
              {connection.lastSyncStatus ? (
                <>
                  {' · '}
                  <StatusBadge
                    tone={
                      connection.lastSyncStatus === 'error'
                        ? 'destructive'
                        : connection.lastSyncStatus === 'ok' ||
                            connection.lastSyncStatus === 'success'
                          ? 'success'
                          : 'muted'
                    }
                  >
                    {connection.lastSyncStatus}
                  </StatusBadge>
                </>
              ) : null}
            </p>
            {connection.lastSyncError ? (
              <p className="mt-2 text-destructive">{connection.lastSyncError}</p>
            ) : null}
          </div>

          <form onSubmit={saveSettings} className="mt-5 flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm text-muted-foreground">
              Cuenta por defecto
              <select
                className="selectField h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                required
              >
                <option value="" className="bg-card text-foreground">
                  Elige una cuenta
                </option>
                {accounts.map((account) => (
                  <option
                    key={account.id}
                    value={account.id}
                    className="bg-card text-foreground"
                  >
                    {account.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-sm text-muted-foreground">
              Categoría de respaldo (gastos, opcional)
              <select
                className="selectField h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
              >
                <option value="" className="bg-card text-foreground">
                  Sin respaldo — elegir al revisar
                </option>
                {categories.map((category) => (
                  <option
                    key={category.id}
                    value={category.id}
                    className="bg-card text-foreground"
                  >
                    {category.name}
                  </option>
                ))}
              </select>
              <span className="text-[12px] text-[#a9a4ae]">
                Solo se usa si no hay categoría aprendida para ese comercio ni sugerencia de IA. Con
                la misma cuenta puedes pagar cosas distintas: déjalo vacío y elige en Por revisar.
              </span>
            </label>

            <label className="flex min-h-[44px] items-center gap-3 text-sm text-foreground">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(event) => setEnabled(event.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              Sincronización automática activada
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={disconnect}
                disabled={disconnecting}
                className="min-h-[44px] text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground disabled:opacity-60"
              >
                {disconnecting ? 'Desconectando…' : 'Desconectar Gmail'}
              </button>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={syncNow}
                  disabled={syncing}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-border bg-secondary px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                >
                  {syncing ? 'Sincronizando…' : 'Sincronizar ahora'}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                >
                  {saving ? 'Guardando…' : 'Guardar'}
                </button>
              </div>
            </div>
          </form>
        </>
      )}
    </section>
  )
}
