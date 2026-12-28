'use client'

import ModalNewDebt from './Modal/ModalNewDebt'
import useDebts from './hooks/useDebts'
import CardDebt from './components/card/CardDebt'
import { formatCurrency } from '@/app/private/resume/utils/formatPrice'
import PageHeader from '@/app/components/PrivateLayout/PageHeader'
import SectionBar from '@/app/components/PrivateLayout/SectionBar'

export default function Debts() {
  const { data, loading, actionDelete, getData } = useDebts()

  const totalDeudas = data.reduce((sum, debt) => sum + (Number(debt.total_amount) || 0), 0)
  const totalInteresAcumulado = data.reduce(
    (sum, debt) => sum + (Number(debt.accumulated_interest) || 0),
    0,
  )
  const totalConInteres = data.reduce(
    (sum, debt) => sum + (Number(debt.total_with_interest) || Number(debt.total_amount) || 0),
    0,
  )

  const kpis = [
    {
      label: 'Número de deudas',
      value: loading ? '—' : String(data.length),
      tone: 'text-[#c994ff]',
    },
    {
      label: 'Total con intereses',
      value: loading ? '—' : formatCurrency(totalConInteres),
      tone: 'text-[#dcac0a]',
    },
    {
      label: 'Capital',
      value: loading ? '—' : formatCurrency(totalDeudas),
      tone: 'text-[#f5f2f6]',
    },
    {
      label: 'Interés',
      value: loading ? '—' : formatCurrency(totalInteresAcumulado),
      tone: 'text-[#facc15]',
    },
  ]

  return (
    <section className="flex flex-col gap-[18px] lg:gap-[20px]">
      <PageHeader
        title="Mis Deudas"
        subtitle="Lleva el control de tus cuotas, intereses y próximos pagos."
      />

      <SectionBar title="Deudas activas" action={<ModalNewDebt onCreated={getData} />} />

      {loading ? (
        <div className="grid grid-cols-1 gap-[16px] lg:grid-cols-2">
          {[1, 2].map((key) => (
            <div
              key={key}
              className="h-64 animate-pulse rounded-[12px] border border-[#343034] bg-[#191919]"
            />
          ))}
        </div>
      ) : data.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <img src="/mascot/cat-empty.svg" alt="" className="mb-4 h-44 w-44" />
          <h2 className="text-lg font-medium text-[#f5f2f6]">No tienes deudas registradas</h2>
          <p className="mt-1 max-w-md text-sm text-[#b7b0bc]">
            Agrega tu primera deuda para llevar el control de tus obligaciones.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-[16px] lg:grid-cols-2">
          {data.map((item) => (
            <CardDebt
              key={item.id}
              deleteDebt={() => actionDelete(item.id)}
              data={item}
              onRefresh={getData}
            />
          ))}
        </div>
      )}

      <SectionBar title="Resumen de deudas" />

      <div className="grid grid-cols-1 gap-[8px] lg:grid-cols-4 lg:gap-[16px]">
        {kpis.map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between rounded-[10px] border border-[#343034] bg-[#191919] p-[12px] sm:flex-col sm:items-start sm:gap-[5px] sm:p-[16px]"
          >
            <p className="text-[12px] font-medium text-[#b7b0bc] sm:text-[13px]">{item.label}</p>
            <p
              className={`break-words text-[17px] font-bold leading-[1.12] tracking-[-0.03em] tabular-nums [overflow-wrap:anywhere] sm:text-[24px] ${item.tone}`}
            >
              {item.value}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
