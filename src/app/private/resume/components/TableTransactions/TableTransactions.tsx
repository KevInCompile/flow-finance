import DeleteConfirmation from '@/app/components/DeleteConfirmation/DeleteConfirmation'
import { FormatDate } from '@/app/utils/FormatDate'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { formatCurrency } from '../../utils/formatPrice'
import { DataAgruped } from '../../models/ExpensesIncomesModel'
import { Transactions } from './models'
import { handleDeleteTransaction } from '../function/handleDeleteTransaction'
import { transactionRowKey } from './transactionRowKey'

const SHORT_MONTHS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
]

function formatShortDate(date: string) {
  if (typeof date !== 'string') return ''
  const parts = date.split('-').map(Number)
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return date
  const [, month, day] = parts
  return `${day} ${SHORT_MONTHS[month - 1] ?? ''}`
}

function TypeBadge({ type }: { type: string }) {
  if (type === 'expense') {
    return (
      <span className="inline-flex rounded-[6px] bg-[#382527] px-2 py-0.5 text-[11px] font-semibold text-[#f87171]">
        Gasto
      </span>
    )
  }
  return (
    <span className="inline-flex rounded-[6px] bg-[#1d2821] px-2 py-0.5 text-[11px] font-semibold text-[#4ade80]">
      Ingreso
    </span>
  )
}

function signedAmount(type: string, value: number) {
  const formatted = formatCurrency(Math.abs(value))
  return type === 'expense' ? `−${formatted}` : `+${formatted}`
}

const deleteBtnClass =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border border-[#343034] bg-[#242424] text-[#f87171] transition-colors hover:bg-[#2e2e2e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

const dialogContentClass =
  'grid-cols-[minmax(0,1fr)] gap-3 rounded-[12px] border border-[#39343b] bg-[#191919] p-[20px] [&>button:last-child]:right-2 [&>button:last-child]:top-2 [&>button:last-child]:flex [&>button:last-child]:h-11 [&>button:last-child]:w-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:rounded-md [&>button:last-child]:text-[#f5f2f6] [&>button:last-child]:opacity-100'

export default function TableTransactions(props: Transactions) {
  const gastosAgrupados = props.data
    .reduce((acc: DataAgruped[], gasto: any) => {
      const gastoExistente = acc.find((g) => g.categoryname === gasto.categoryname)
      if (gastoExistente) {
        gastoExistente.value =
          parseFloat(gastoExistente.value.toString()) + parseFloat(gasto.value)
        gastoExistente.details?.push(gasto)
      } else {
        acc.push({ ...gasto, value: parseFloat(gasto.value), details: [gasto] })
      }
      return acc
    }, [])
    .sort((a: any, b: any) => b.value - a.value)

  const totalMoney = (type: string) => {
    return props.data
      .filter((item: any) =>
        type === 'expense' ? item.type === 'expense' : item.type !== 'expense',
      )
      .reduce((acc: any, item: any) => acc + parseFloat(item.value), 0)
  }

  const monthRows = (items: DataAgruped[]) =>
    items.filter((item) => {
      if (typeof item.date_register !== 'string') return false
      const [year, month, day] = item.date_register.split('-').map(Number)
      const dateExpense = new Date(year, month - 1, day)
      return props.monthCurrent === dateExpense.getMonth()
    })

  const groupedRows = monthRows(gastosAgrupados)
  const flatRows = monthRows([...props.data].sort((a, b) => b.value - a.value))

  return (
    <>
      <header className="hidden rounded-[8px] bg-[#232123] p-[8px] text-[11px] font-semibold text-[#b7b0bc] md:grid md:grid-cols-4">
        {props.isAgruped ? (
          <>
            <span>Categoría</span>
            <span>Movimientos</span>
            <span>Tipo</span>
            <span className="text-right">Monto</span>
          </>
        ) : (
          <>
            <span>Categoría / nombre</span>
            <span>Tipo</span>
            <span>Fecha</span>
            <span className="text-right">Monto</span>
          </>
        )}
      </header>

      <div className="movimientos max-w-full overflow-x-hidden overflow-y-auto">
        {props.isAgruped
          ? groupedRows.map((item: DataAgruped) => {
              const isExpense = item?.type === 'expense'
              const name = isExpense ? item?.categoryname : 'Ingresos'
              const movements = item?.details?.length ?? 1
              return (
                <div className="listTable border-b border-[#343034] last:border-b-0" key={transactionRowKey(item)}>
                  <Dialog>
                    <DialogTrigger asChild>
                      <button
                        type="button"
                        className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-left hover:bg-[#1f1d1f] md:grid-cols-4 md:gap-3"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <div
                            className="h-[7px] w-[7px] shrink-0 rounded-full"
                            style={{ background: item?.color ?? '#b7b0bc' }}
                          />
                          <div className="min-w-0">
                            <p className="break-words text-[13px] font-semibold text-[#f5f2f6] [overflow-wrap:anywhere]">
                              {name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#b7b0bc] md:hidden">
                              {movements} mov. · {isExpense ? 'Gasto' : 'Ingreso'}
                            </p>
                          </div>
                        </div>
                        <span className="hidden text-[12px] tabular-nums text-[#b7b0bc] md:block">
                          {movements}
                        </span>
                        <div className="hidden md:block">
                          <TypeBadge type={isExpense ? 'expense' : 'income'} />
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span
                            className={`text-[13px] font-semibold tabular-nums ${
                              isExpense ? 'text-[#f87171]' : 'text-[#4ade80]'
                            }`}
                          >
                            {signedAmount(isExpense ? 'expense' : 'income', Number(item?.value))}
                          </span>
                          <span className="md:hidden">
                            <TypeBadge type={isExpense ? 'expense' : 'income'} />
                          </span>
                        </div>
                      </button>
                    </DialogTrigger>
                    <DialogContent
                      aria-describedby={undefined}
                      className={dialogContentClass}
                    >
                      <DialogHeader className="min-w-0 space-y-1.5 text-left">
                        <DialogTitle className="min-w-0 break-words pr-10 text-left text-[20px] font-semibold text-[#f5f2f6] [overflow-wrap:anywhere]">
                          Detalles de {item.categoryname ?? 'Ingresos'}
                        </DialogTitle>
                        <DialogDescription className="text-[13px] text-[#b7b0bc]">
                          Total: {formatCurrency(item?.value)}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-3">
                        {item?.details?.map((detalle) => {
                          const itemName =
                            detalle.description ?? detalle.type_income ?? 'Movimiento'
                          return (
                            <div
                              key={transactionRowKey(detalle)}
                              className="flex items-center justify-between gap-3 border-b border-[#343034] pb-2 last:border-0"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1 font-medium text-[#f5f2f6]">
                                  <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                                    {itemName}
                                  </span>
                                  <DeleteConfirmation
                                    label={`Eliminar ${itemName}`}
                                    deleteItem={() =>
                                      handleDeleteTransaction(
                                        detalle?.id,
                                        detalle.value,
                                        detalle.account_id,
                                        detalle?.type_income!,
                                        props,
                                      )
                                    }
                                    message={`¿Deseas eliminar ${itemName}?`}
                                    title="¿Eliminar movimiento?"
                                    itemCategory="MOVIMIENTO"
                                    itemName={itemName}
                                    confirmLabel="Eliminar movimiento"
                                    className={deleteBtnClass}
                                  />
                                </div>
                                <div className="text-[12px] text-[#b7b0bc]">
                                  {FormatDate(detalle.date_register)}
                                </div>
                              </div>
                              <div
                                className={`shrink-0 text-[13px] font-semibold tabular-nums ${
                                  detalle.type === 'expense' || !detalle.type_income
                                    ? 'text-[#f87171]'
                                    : 'text-[#4ade80]'
                                }`}
                              >
                                {signedAmount(
                                  detalle.type === 'expense' || !detalle.type_income
                                    ? 'expense'
                                    : 'income',
                                  Number(detalle?.value),
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              )
            })
          : flatRows.map((item: DataAgruped) => {
              const isExpense = item?.type === 'expense'
              const name = isExpense
                ? item?.description || item?.categoryname
                : item?.description || item?.type_income
              const category = isExpense
                ? item?.categoryname
                : item?.type_income || 'Ingreso'
              const shortDate = formatShortDate(item?.date_register)

              return (
                <div
                  className="border-b border-[#343034] last:border-b-0"
                  key={transactionRowKey(item)}
                >
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 md:grid-cols-4 md:gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <div
                        className="h-[7px] w-[7px] shrink-0 rounded-full"
                        style={{ background: item?.color ?? '#b7b0bc' }}
                      />
                      <div className="min-w-0">
                        <p className="break-words text-[13px] font-semibold text-[#f5f2f6] [overflow-wrap:anywhere]">
                          {name}
                        </p>
                        <p className="mt-0.5 break-words text-[11px] text-[#b7b0bc] [overflow-wrap:anywhere] md:hidden">
                          {category}
                          {shortDate ? ` · ${shortDate}` : ''}
                        </p>
                        <p className="mt-0.5 hidden break-words text-[11px] text-[#b7b0bc] [overflow-wrap:anywhere] md:block">
                          {category}
                        </p>
                      </div>
                    </div>
                    <div className="hidden md:block">
                      <TypeBadge type={isExpense ? 'expense' : 'income'} />
                    </div>
                    <span className="hidden text-[12px] text-[#b7b0bc] md:block">
                      {shortDate}
                    </span>
                    <div className="flex flex-col items-end gap-1">
                      <span
                        className={`text-[13px] font-semibold tabular-nums ${
                          isExpense ? 'text-[#f87171]' : 'text-[#4ade80]'
                        }`}
                      >
                        {signedAmount(isExpense ? 'expense' : 'income', Number(item?.value))}
                      </span>
                      <span className="md:hidden">
                        <TypeBadge type={isExpense ? 'expense' : 'income'} />
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}

        <div className="flex items-center justify-between gap-3 border-t border-[#343034] pt-3 text-[13px]">
          <p>
            <span className="text-[#b7b0bc]">Ingresos: </span>
            <span className="font-semibold tabular-nums text-[#4ade80]">
              {formatCurrency(totalMoney('incomes'))}
            </span>
          </p>
          <p className="text-right">
            <span className="text-[#b7b0bc]">Gastos: </span>
            <span className="font-semibold tabular-nums text-[#f87171]">
              {formatCurrency(totalMoney('expense'))}
            </span>
          </p>
        </div>
      </div>
    </>
  )
}
