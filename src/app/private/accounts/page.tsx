'use client'

import Card from './Card'
import ModalNewAccount from './Modal/ModalNewAccount'
import useAccounts from './hooks/useAccounts'
import { formatCurrency } from '@/app/private/resume/utils/formatPrice'
import PageHeader from '@/app/components/PrivateLayout/PageHeader'
import SectionBar from '@/app/components/PrivateLayout/SectionBar'

export default function Accounts() {
  const { data, loading, setData } = useAccounts()

  const totalBalance = data.reduce((sum, account) => sum + (parseFloat(account.value) || 0), 0)

  return (
    <section className="flex flex-col gap-[18px] lg:gap-[20px]">
      <PageHeader
        title="Cuentas"
        subtitle="Consulta tus saldos y organiza dónde guardas tu dinero."
      />

      <div className="grid grid-cols-1 gap-[8px] sm:grid-cols-2 sm:gap-[16px]">
        <div className="flex items-center justify-between rounded-[10px] border border-[#343034] bg-[#191919] p-[12px] sm:flex-col sm:items-start sm:gap-[5px] sm:p-[16px]">
          <p className="text-[12px] font-medium text-[#b7b0bc] sm:text-[13px]">
            Saldo total en cuentas
          </p>
          <p className="text-[17px] font-bold leading-[1.12] tracking-[-0.03em] tabular-nums text-[#dcac0a] sm:text-[24px]">
            {loading ? '—' : formatCurrency(totalBalance)}
          </p>
        </div>
        <div className="flex items-center justify-between rounded-[10px] border border-[#343034] bg-[#191919] p-[12px] sm:flex-col sm:items-start sm:gap-[5px] sm:p-[16px]">
          <p className="text-[12px] font-medium text-[#b7b0bc] sm:text-[13px]">Cuentas activas</p>
          <p className="text-[17px] font-bold leading-[1.12] tracking-[-0.03em] tabular-nums text-[#c994ff] sm:text-[24px]">
            {loading ? '—' : data.length}
          </p>
        </div>
      </div>

      <SectionBar title="Tus cuentas" action={<ModalNewAccount setData={setData} />} />

      {loading ? (
        <div className="grid grid-cols-1 gap-[16px] lg:grid-cols-3">
          {[1, 2, 3].map((key) => (
            <div
              key={key}
              className="h-40 animate-pulse rounded-[12px] border border-[#343034] bg-[#191919]"
            />
          ))}
        </div>
      ) : data.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <img src="/mascot/cat-empty.svg" alt="" className="mb-4 h-44 w-44" />
          <h2 className="text-lg font-medium text-[#f5f2f6]">Aún no tienes cuentas</h2>
          <p className="mt-1 max-w-md text-sm text-[#b7b0bc]">
            Registra tu primera cuenta para empezar a llevar el control de tus activos.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-[16px] lg:grid-cols-3">
          <Card data={data} setData={setData} />
        </div>
      )}
    </section>
  )
}
