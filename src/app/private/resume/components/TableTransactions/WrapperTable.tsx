'use client'

import { useEffect, useState } from 'react'
import TableTransactions from './TableTransactions'
import SkeletonTable from '@/app/loaders/SkeletonTable'
import { Search } from 'lucide-react'

interface WrapperTableProps {
  loadingExpenses: boolean
  transactionsFilterForDate: any[]
  setAccounts: any
  accounts: any[]
  deleteExpense: any
  monthCurrent: any
  deleteIncome: any
}

export default function WrapperTable({
  transactionsFilterForDate,
  loadingExpenses,
  monthCurrent,
  deleteIncome,
  deleteExpense,
  setAccounts,
  accounts,
}: WrapperTableProps) {
  const [isDataAgruped, setIsDataAgruped] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  const filteredTransactions = transactionsFilterForDate.filter((transaction) => {
    if (searchTerm === '') return true
    const term = searchTerm.toLowerCase()
    const byDescription =
      transaction?.description?.toLowerCase()?.includes(term) ?? false
    const byCategory =
      transaction?.categoryname?.toLowerCase()?.includes(term) ?? false
    return byDescription || byCategory
  })

  const handleAgruped = (e: any) => {
    const value = e.target.checked
    window.localStorage.setItem('isAgruped', value)
    setIsDataAgruped(value)
  }

  useEffect(() => {
    const local = window.localStorage.getItem('isAgruped') as string
    if (local === 'true') return setIsDataAgruped(true)
    return setIsDataAgruped(false)
  }, [])

  return (
    <div className="flex flex-col gap-[12px] rounded-[12px] border border-[#343034] bg-[#191919] p-[20px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[18px] font-semibold text-[#d3a5ff]">Transacciones</h2>
        <div className="flex shrink-0 items-center gap-2">
          <label className="switch" title="Agrupadas">
            <input
              type="checkbox"
              id="toggle-switch"
              onChange={handleAgruped}
              checked={isDataAgruped}
              aria-label="Agrupadas"
            />
            <span className="slider"></span>
          </label>
          <span className="text-[12px] text-[#b7b0bc]">Agrupadas</span>
        </div>
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-[10px] top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#b7b0bc]"
          aria-hidden="true"
        />
        <input
          type="text"
          placeholder="Buscar nombre o categoría"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          aria-label="Buscar nombre o categoría"
          className="min-h-[44px] w-full rounded-[8px] border border-input bg-[#242424] py-2 pl-[38px] pr-[10px] text-[13px] text-[#f5f2f6] outline-none placeholder:text-[#766d7c] focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {loadingExpenses ? (
        <SkeletonTable />
      ) : (
        <TableTransactions
          data={filteredTransactions}
          monthCurrent={monthCurrent}
          isAgruped={isDataAgruped}
          deleteIncome={deleteIncome}
          setAccounts={setAccounts}
          accounts={accounts}
          deleteExpense={deleteExpense}
        />
      )}
    </div>
  )
}
