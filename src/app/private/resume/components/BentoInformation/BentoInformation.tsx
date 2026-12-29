import { SetStateAction, useEffect, useState } from 'react'
import SkeletonResume from '@/app/loaders/SkeletonResume'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import Link from 'next/link'
import { AccountModel } from '../../../accounts/models/account.model'
import { formatCurrency } from '../../utils/formatPrice'
import { DataAgruped } from '../../models/ExpensesIncomesModel'
import { ExpenseModel } from '../../hooks/useExpenses'
import ModalExchange from '../Modals/ModalExchange'
import DialogNewExpense from '../Modals/ModalNewExpense'
import { formatChartDayLabel } from '@/lib/period'

interface Props {
  expenses: any
  accounts: AccountModel[]
  loadingAccounts: boolean
  setIncomes: any
  setAccounts: React.Dispatch<SetStateAction<AccountModel[]>>
  setExpenses: React.Dispatch<SetStateAction<ExpenseModel[]>>
  periodStartDay?: number
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-md border border-[#343034] bg-[#191919] px-3 py-2 text-sm text-[#f5f2f6] shadow-lg">
      <p className="mb-1 text-[12px] text-[#b7b0bc]">Día {label}</p>
      {payload.map((entry: any) => (
        <p key={entry.dataKey} className="tabular-nums" style={{ color: entry.color }}>
          {entry.dataKey === 'valueincome' ? 'Ingresos' : 'Gastos'}:{' '}
          {formatCurrency(Number(entry.value || 0))}
        </p>
      ))}
    </div>
  )
}

export default function BentoInformation(props: Props) {
  const {
    expenses,
    accounts,
    loadingAccounts,
    setIncomes,
    setAccounts,
    setExpenses,
    periodStartDay = 1,
  } = props
  const [accountSelected, setAccountSelected] = useState('all')
  const [currency, setCurrency] = useState('COP')
  const isCustomPeriod = periodStartDay !== 1

  useEffect(() => {
    const readCurrency = () => {
      try {
        setCurrency(window.localStorage.getItem('userCurrency') || 'COP')
      } catch {
        setCurrency('COP')
      }
    }
    readCurrency()
    window.addEventListener('currency-changed', readCurrency)
    return () => window.removeEventListener('currency-changed', readCurrency)
  }, [])

  const combinedLineData = expenses.reduce((acc: any, expense: DataAgruped) => {
    if (typeof expense.date_register !== 'string') return acc
    const ymd = expense.date_register.slice(0, 10)
    const isIncome = expense.type_income
    const key = isIncome ? 'valueincome' : 'value'

    if (isCustomPeriod) {
      const label = formatChartDayLabel(ymd)
      if (!acc[ymd]) {
        acc[ymd] = { day: label, sortKey: ymd }
      }
      acc[ymd][key] = (acc[ymd][key] || 0) + Number(expense.value)
      return acc
    }

    const day = parseInt(ymd.split('-')[2], 10)
    if (!acc[day]) {
      acc[day] = { day }
    }
    acc[day][key] = (acc[day][key] || 0) + Number(expense.value)
    return acc
  }, {})

  const datosLineaArray = isCustomPeriod
    ? (Object.values(combinedLineData) as { day: string; sortKey: string }[]).sort((a, b) =>
        a.sortKey.localeCompare(b.sortKey),
      )
    : Object.values(combinedLineData)

  const incomeTotal = expenses
    .filter((item: DataAgruped) => item.type !== 'expense')
    .reduce((sum: number, item: DataAgruped) => sum + Number(item.value || 0), 0)
  const expenseTotal = expenses
    .filter((item: DataAgruped) => item.type === 'expense')
    .reduce((sum: number, item: DataAgruped) => sum + Number(item.value || 0), 0)

  const totalAccounts = accounts.reduce(
    (sum, account) => sum + (parseFloat(account.value) || 0),
    0,
  )
  const selectedAccount = accounts.find((item) => item.name === accountSelected)
  const balanceValue =
    accountSelected === 'all'
      ? totalAccounts
      : selectedAccount
        ? parseFloat(selectedAccount.value) || 0
        : 0

  const baseUrl = window.location.pathname
  const newUrl = (route: string) => baseUrl.replace('profile', route)

  return (
    <div className="saldo-total flex flex-col gap-[14px] rounded-[12px] border border-[#343034] bg-[#191919] p-[20px] lg:p-[22px]">
      {loadingAccounts ? (
        <SkeletonResume />
      ) : (
        <>
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <h2 className="shrink-0 text-[14px] font-semibold text-[#d3a5ff]">
              {isCustomPeriod ? 'Saldo del periodo' : 'Saldo del mes'}
            </h2>
            {accounts.length >= 1 ? (
              <select
                className="native-select h-[44px] w-full min-w-0 max-w-full rounded-[8px] border border-input bg-[#242424] px-3 pr-10 text-[13px] font-semibold leading-normal text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-auto sm:max-w-[260px] lg:h-[36px]"
                value={accountSelected}
                onChange={(e) => setAccountSelected(e.target.value)}
                aria-label="Seleccionar cuenta"
              >
                <option value="all" className="bg-[#191919] text-[#f5f2f6]">
                  Todas las cuentas
                </option>
                {accounts.map((account) => (
                  <option
                    key={account.id}
                    value={account.name}
                    className="bg-[#191919] text-[#f5f2f6]"
                  >
                    {account.name}
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          <div>
            {accounts.length >= 1 ? (
              <div className="flex flex-wrap items-end gap-2">
                <p className="text-[36px] font-bold leading-[1.12] tracking-[-0.03em] tabular-nums text-[#dcac0a] sm:text-[42px] lg:text-[48px]">
                  {formatCurrency(balanceValue)}
                </p>
                <span className="pb-1 text-[11px] font-semibold text-[#b7b0bc]">{currency}</span>
              </div>
            ) : (
              <Link
                href={newUrl('accounts')}
                className="text-sm font-medium text-[#d3a5ff] underline underline-offset-4"
              >
                Crear cuenta
              </Link>
            )}
          </div>

          <div className="grid grid-cols-2 gap-[12px]">
            <div className="rounded-[8px] bg-[#1d2821] p-[10px]">
              <p className="text-[12px] font-medium text-[#4ade80]">Ingresos</p>
              <p className="text-[15px] font-bold tabular-nums text-[#f5f2f6] lg:text-[18px]">
                {formatCurrency(incomeTotal)}
              </p>
            </div>
            <div className="rounded-[8px] bg-[#2b2021] p-[10px]">
              <p className="text-[12px] font-medium text-[#f87171]">Gastos</p>
              <p className="text-[15px] font-bold tabular-nums text-[#f5f2f6] lg:text-[18px]">
                {formatCurrency(expenseTotal)}
              </p>
            </div>
          </div>

          {accounts.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <DialogNewExpense
                accounts={accounts}
                setIncomes={setIncomes}
                typeAction="expense"
                setAccounts={setAccounts}
                setExpenses={setExpenses}
              />
              <DialogNewExpense
                accounts={accounts}
                setIncomes={setIncomes}
                typeAction="income"
                setAccounts={setAccounts}
                setExpenses={setExpenses}
              />
              <ModalExchange accounts={accounts} setAccounts={setAccounts} />
            </div>
          )}
        </>
      )}

      <div className="grafico flex flex-col gap-3 border-t border-[#343034] pt-[14px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[14px] font-semibold text-[#f5f2f6]">
            {isCustomPeriod ? (
              'Actividad del periodo'
            ) : (
              <>
                <span className="sm:hidden">Actividad</span>
                <span className="hidden sm:inline">Actividad del mes</span>
              </>
            )}
          </h3>
          <div className="flex items-center gap-3 text-[11px] text-[#b7b0bc]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-[6px] w-[6px] rounded-full bg-[#4ade80]" aria-hidden="true" />
              Ingresos
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-[6px] w-[6px] rounded-full bg-[#f87171]" aria-hidden="true" />
              Gastos
            </span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={datosLineaArray} margin={{ top: 5, right: 8, left: 0, bottom: 5 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#2d2a2e"
              vertical={false}
            />
            <XAxis
              dataKey="day"
              fontSize={10}
              stroke="#b7b0bc"
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              fontSize={10}
              stroke="#b7b0bc"
              tickLine={false}
              axisLine={false}
              width={40}
            />
            <Tooltip content={<ChartTooltip />} />
            <Line
              type="monotone"
              dataKey="value"
              stroke="#f87171"
              strokeWidth={2}
              activeDot={{ r: 5 }}
              connectNulls={true}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="valueincome"
              stroke="#4ade80"
              strokeWidth={2}
              connectNulls={true}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
