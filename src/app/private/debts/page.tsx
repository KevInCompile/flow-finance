'use client'

import ModalNewDebt from './Modal/ModalNewDebt'
import useDebts from './hooks/useDebts'
import CardDebt from './components/card/CardDebt'
import { formatCurrency } from '@/app/private/resume/utils/formatPrice'
import { cardClass } from '../accounts/styles'

export default function Debts() {
  const { data, loading, actionDelete, getData } = useDebts()

  const totalDeudas = data.reduce((sum, debt) => sum + (Number(debt.total_amount) || 0), 0)
  const totalInteresAcumulado = data.reduce((sum, debt) => sum + (Number(debt.accumulated_interest) || 0), 0)
  const totalConInteres = data.reduce(
    (sum, debt) => sum + (Number(debt.total_with_interest) || Number(debt.total_amount) || 0),
    0
  )

  const summary = [
    { label: 'Total con interés', value: totalConInteres, tone: 'text-foreground' },
    { label: 'Capital', value: totalDeudas, tone: 'text-foreground' },
    { label: 'Interés acumulado', value: totalInteresAcumulado, tone: 'text-warning' },
  ]

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-semibold text-foreground md:text-2xl">Deudas</h1>
          <p className="text-sm text-muted-foreground">Gestión y seguimiento de obligaciones financieras</p>
        </div>
        <ModalNewDebt onCreated={getData} />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((key) => (
            <div key={key} className={`${cardClass} h-64 animate-pulse`} />
          ))}
        </div>
      ) : data.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <img src="/mascot/cat-empty.svg" alt="" className="mb-4 h-44 w-44" />
          <h2 className="text-lg font-medium text-foreground">No tienes deudas registradas</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Agrega tu primera deuda para llevar el control de tus obligaciones.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {summary.map((item) => (
              <div key={item.label} className={`${cardClass} p-5`}>
                <p className="text-sm text-muted-foreground">{item.label}</p>
                <p className={`mt-2 break-words text-xl font-semibold tabular-nums md:text-2xl ${item.tone}`}>
                  {formatCurrency(item.value)}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {data.map((item) => (
              <CardDebt
                key={item.id}
                deleteDebt={() => actionDelete(item.id)}
                data={item}
                onRefresh={getData}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
