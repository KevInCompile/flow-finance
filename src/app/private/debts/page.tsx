'use client'

import ModalNewDebt from './Modal/ModalNewDebt'
import useDebts from './hooks/useDebts'
import CardDebt from './components/card/CardDebt'
import { formatCurrency } from '@/app/private/resume/utils/formatPrice'

export default function Debts() {
  const { data, loading, setData, actionDelete, getData } = useDebts()

  const debts = Array.isArray(data) ? data : []
  const totalDeudas = debts.reduce((sum, debt) => sum + (debt.total_amount || 0), 0)
  const totalInteresAcumulado = debts.reduce(
    (sum, debt) => sum + (debt.accumulated_interest || 0),
    0
  )
  const totalConInteres = debts.reduce(
    (sum, debt) => sum + (debt.total_with_interest || debt.total_amount || 0),
    0
  )
  const deudasActivas = debts.length

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-foreground md:text-2xl">Deudas</h1>
          <p className="text-sm text-muted-foreground">
            Gestión y seguimiento de obligaciones financieras
          </p>
        </div>
        <ModalNewDebt onCreated={getData} />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((key) => (
            <div
              key={key}
              className="h-64 animate-pulse rounded-[12px] border border-border bg-card"
            />
          ))}
        </div>
      ) : deudasActivas === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <img src="/mascot/cat-empty.svg" alt="" className="mb-4 h-56 w-56" />
          <h2 className="text-lg font-medium text-foreground">No tienes deudas registradas</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Agrega tu primera deuda para llevar el control de tus obligaciones.
          </p>
          <div className="mt-5">
            <ModalNewDebt onCreated={getData} />
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-[12px] border border-border bg-card p-5">
              <p className="text-sm text-muted-foreground">Total con interés</p>
              <p className="mt-2 text-xl font-semibold tabular-nums text-foreground md:text-2xl">
                {formatCurrency(totalConInteres)}
              </p>
              <p className="mt-1 text-xs text-caption-foreground">
                {deudasActivas} deuda{deudasActivas !== 1 ? 's' : ''}
              </p>
            </div>
            <div className="rounded-[12px] border border-border bg-card p-5">
              <p className="text-sm text-muted-foreground">Capital</p>
              <p className="mt-2 text-xl font-semibold tabular-nums text-foreground md:text-2xl">
                {formatCurrency(totalDeudas)}
              </p>
            </div>
            <div className="rounded-[12px] border border-border bg-card p-5">
              <p className="text-sm text-muted-foreground">Interés acumulado</p>
              <p className="mt-2 text-xl font-semibold tabular-nums text-warning md:text-2xl">
                {formatCurrency(totalInteresAcumulado)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {debts.map((item) => (
              <CardDebt
                key={item.id}
                deleteDebt={() => actionDelete(item.id)}
                fullData={debts}
                data={item}
                setData={setData}
                onRefresh={getData}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
