import { SetStateAction, useState } from 'react'
import SkeletonResume from '@/app/loaders/SkeletonResume'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import Link from 'next/link'
import { AccountModel } from '../../../accounts/models/account.model'
import { formatCurrency } from '../../utils/formatPrice'
import { DataAgruped } from '../../models/ExpensesIncomesModel'
import { ExpenseModel } from '../../hooks/useExpenses'
import ModalExchange from '../Modals/ModalExchange'
import VisualizerSavingGoals from '../../../saving-goals/components/visualizer-resume'
import DialogNewExpense from '../Modals/ModalNewExpense'

interface Props {
  expenses: any
  accounts: AccountModel[]
  loadingAccounts: boolean
  setIncomes: any
  setAccounts: React.Dispatch<SetStateAction<AccountModel[]>>
  setExpenses: React.Dispatch<SetStateAction<ExpenseModel[]>>
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-md border border-[#343034] bg-[#191919] px-3 py-2 text-sm text-[#f5f2f6] shadow-lg">
      <p className="mb-1 text-caption-foreground">Día {label}</p>
      {payload.map((entry: any) => (
        <p key={entry.dataKey} className="tabular-nums" style={{ color: entry.color }}>
          {entry.dataKey === 'valueincome' ? 'Ingresos' : 'Gastos'}: {formatCurrency(Number(entry.value || 0))}
        </p>
      ))}
    </div>
  )
}

export default function BentoInformation(props: Props) {
  const { expenses, accounts, loadingAccounts, setIncomes, setAccounts, setExpenses } = props
  const [accountSelected, setAccountSelected] = useState('')

  const combinedLineData = expenses.reduce((acc: any, expense: DataAgruped) => {
    if (typeof expense.date_register !== 'string') return acc
    const day = parseInt(expense.date_register.split('-')[2])
    const isIncome = expense.type_income
    const key = isIncome ? 'valueincome' : 'value'

    if (!acc[day]) {
      acc[day] = { day }
    }

    acc[day][key] = (acc[day][key] || 0) + Number(expense.value)
    return acc
  }, {})

  const datosLineaArray = Object.values(combinedLineData)

  const incomeTotal = expenses
    .filter((item: DataAgruped) => item.type !== 'expense')
    .reduce((sum: number, item: DataAgruped) => sum + Number(item.value || 0), 0)
  const expenseTotal = expenses
    .filter((item: DataAgruped) => item.type === 'expense')
    .reduce((sum: number, item: DataAgruped) => sum + Number(item.value || 0), 0)

  const selectedAccount =
    accounts.length >= 1 && accountSelected === ''
      ? accounts[0]
      : accounts.find((item) => item.name === accountSelected)

  const baseUrl = window.location.pathname
  const newUrl = (route: string) => baseUrl.replace('profile', route)

  return (
    <div className="flex flex-col gap-6">
      <div className="saldo-total flex flex-col overflow-hidden rounded-[12px] border border-border bg-card">
        {loadingAccounts ? (
          <div className="p-6">
            <SkeletonResume />
          </div>
        ) : (
          <div className="flex flex-col gap-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-muted-foreground">Saldo del mes</h2>
              {accounts.length >= 1 ? (
                <select
                  className="min-h-[44px] rounded-md border border-input bg-transparent px-2 py-1.5 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-[40px]"
                  value={accountSelected || accounts[0]?.name || ''}
                  onChange={(e) => setAccountSelected(e.target.value)}
                  aria-label="Seleccionar cuenta"
                >
                  {accounts.map((account) => (
                    <option key={account.id} value={account.name} className="bg-card text-foreground">
                      {account.name}
                    </option>
                  ))}
                </select>
              ) : null}
            </div>

            <div>
              {accounts.length >= 1 && selectedAccount ? (
                <p className="whitespace-nowrap text-[32px] font-semibold leading-none tabular-nums text-foreground sm:text-[37px] lg:text-[48px]">
                  {formatCurrency(parseFloat(selectedAccount.value))}
                </p>
              ) : (
                <Link
                  href={newUrl('accounts')}
                  className="text-sm font-medium text-primary underline underline-offset-4"
                >
                  Crear cuenta
                </Link>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center rounded-md bg-[#1d2821] px-2.5 py-1 text-xs font-medium tabular-nums text-[#4ade80]">
                Ingresos {formatCurrency(incomeTotal)}
              </span>
              <span className="inline-flex items-center rounded-md bg-[#2b2021] px-2.5 py-1 text-xs font-medium tabular-nums text-[#f87171]">
                Gastos {formatCurrency(expenseTotal)}
              </span>
            </div>

            {accounts.length > 0 && (
              <ul className="space-y-2 border-t border-border-subtle pt-4">
                {accounts.map((account) => (
                  <li key={account.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate text-muted-foreground">{account.name}</span>
                    <span className="shrink-0 tabular-nums text-foreground">
                      {formatCurrency(parseFloat(account.value))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="grid grid-cols-3 border-t border-border">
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
      </div>

      {datosLineaArray.length >= 1 && (
        <div>
          <h3 className="mb-3 text-base font-semibold text-foreground md:text-xl">Gráfico de gastos</h3>
          <div className="grafico rounded-[12px] border border-border bg-card px-3 py-4 md:px-5">
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={datosLineaArray} margin={{ top: 5, right: 16, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#343034" />
                <XAxis dataKey="day" fontSize={12} stroke="#b7b0bc" tickLine={false} />
                <YAxis fontSize={12} stroke="#b7b0bc" tickLine={false} width={48} />
                <Tooltip content={<ChartTooltip />} />
                <Line type="monotone" dataKey="value" stroke="#f87171" activeDot={{ r: 6 }} connectNulls={true} />
                <Line type="monotone" dataKey="valueincome" stroke="#4ade80" connectNulls={true} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <VisualizerSavingGoals />
    </div>
  )
}
