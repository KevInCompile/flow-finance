'use client'

import { FormEvent, useEffect, useState } from 'react'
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
type CategoryOption = { id: number; name: string }

function formatSyncTime(value?: string | null) {
  if (!value) return 'Nunca'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('es-CO', { timeZone: 'America/Bogota' })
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
      setCategories(rows.map((row) => ({ id: Number(row.id), name: String(row.name) })))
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
      `Importados ${result.imported ?? 0}. Omitidos ${result.skipped ?? 0}. Fallidos ${result.failed ?? 0}.`,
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

  if (loading) return <div className="h-64 animate-pulse rounded-xl bg-[#191919]" />

  return (
    <section className="rounded-xl bg-[#191919] p-6 shadow-lg">
      <h2 className="text-lg font-semibold text-purple-500">Gmail</h2>
      <p className="mt-1 text-sm text-gray-400">
        Conecta tu Gmail para importar automáticamente notificaciones de bancos colombianos
        (Davivienda, Nequi, Bancolombia) como gastos e ingresos. El inicio de sesión normal no pide
        acceso a tu correo.
      </p>

      {!connection.connected ? (
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-gray-500">Sin cuenta de Gmail conectada.</span>
          <a
            href="/api/gmail/connect"
            className="inline-flex items-center justify-center rounded-md bg-palette px-4 py-2 font-medium text-black"
          >
            Conectar Gmail
          </a>
        </div>
      ) : (
        <>
          <div className="mt-5 rounded-md border border-white/20 p-4 text-sm text-gray-300">
            <p>
              Conectado como <span className="text-white">{connection.gmailEmail}</span>
            </p>
            <p className="mt-1 text-gray-400">
              Última sincronización: {formatSyncTime(connection.lastSyncedAt)}
              {connection.lastSyncStatus ? ` · ${connection.lastSyncStatus}` : ''}
            </p>
            {connection.lastSyncError ? (
              <p className="mt-1 text-red-400">{connection.lastSyncError}</p>
            ) : null}
          </div>

          <form onSubmit={saveSettings} className="mt-5 flex flex-col gap-4">
            <label className="flex flex-col gap-1 text-sm text-gray-300">
              Cuenta por defecto
              <select
                className="selectField"
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                required
              >
                <option value="" className="text-black">
                  Elige una cuenta
                </option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id} className="text-black">
                    {account.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-sm text-gray-300">
              Categoría por defecto (gastos)
              <select
                className="selectField"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                required
              >
                <option value="" className="text-black">
                  Elige una categoría
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id} className="text-black">
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-3 text-sm text-gray-300">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(event) => setEnabled(event.target.checked)}
                className="h-4 w-4"
              />
              Sincronización automática activada
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={disconnect}
                disabled={disconnecting}
                className="text-sm text-gray-400 underline disabled:opacity-60"
              >
                {disconnecting ? 'Desconectando…' : 'Desconectar Gmail'}
              </button>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={syncNow}
                  disabled={syncing}
                  className="rounded-md bg-purple-500 px-4 py-2 font-medium text-white disabled:opacity-60"
                >
                  {syncing ? 'Sincronizando…' : 'Sincronizar ahora'}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-md bg-palette px-4 py-2 font-medium text-black disabled:opacity-60"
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
