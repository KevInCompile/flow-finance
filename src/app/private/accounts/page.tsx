'use client'

import Card from './Card'
import ModalNewAccount from './Modal/ModalNewAccount'
import useAccounts from './hooks/useAccounts'
import { formatCurrency } from '@/app/private/resume/utils/formatPrice'

export default function Accounts() {
  const { data, loading, setData } = useAccounts()

  const totalBalance = data.reduce((sum, account) => sum + (parseFloat(account.value) || 0), 0)
  const activeAccounts = data.length

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-foreground md:text-2xl">Cuentas</h1>
          <p className="text-sm text-muted-foreground">Activos y saldos disponibles</p>
        </div>
        <ModalNewAccount setData={setData} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-[12px] border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Saldo total</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground md:text-3xl">
            {loading ? '—' : formatCurrency(totalBalance)}
          </p>
        </div>
        <div className="rounded-[12px] border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Cuentas activas</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground md:text-3xl">
            {loading ? '—' : activeAccounts}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {[1, 2, 3].map((key) => (
            <div
              key={key}
              className="h-32 animate-pulse rounded-[12px] border border-border bg-card"
            />
          ))}
        </div>
      ) : data.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <img src="/mascot/cat-empty.svg" alt="" className="mb-4 h-56 w-56" />
          <h2 className="text-lg font-medium text-foreground">Aún no tienes cuentas</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Registra tu primera cuenta para empezar a llevar el control de tus activos.
          </p>
          <div className="mt-5">
            <ModalNewAccount setData={setData} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card data={data} setData={setData} />
        </div>
      )}
    </section>
  )
}
