import { SetStateAction, useState } from 'react'
import useCategories from '../../hooks/useCategories'
import { AccountModel } from '../../../accounts/models/account.model'
import { addNewValueHelper } from '../../helpers/addNewValue'
import { handleIncomeHelper } from '../../helpers/newIncome'
import { handleExpenseHelper } from '../../helpers/newExpense'
import { ExpenseModel } from '../../hooks/useExpenses'
import { IncomeModel } from '../../models/IncomeModel'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'

interface Props {
  accounts: AccountModel[]
  setIncomes: React.Dispatch<SetStateAction<IncomeModel[]>>
  typeAction: string
  setAccounts: React.Dispatch<SetStateAction<AccountModel[]>>
  setExpenses: React.Dispatch<SetStateAction<ExpenseModel[]>>
}

const today = () => {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

const emptyForm = () => ({
  description: '',
  categoryid: '',
  accountid: '',
  value: '',
  date: today(),
})

const fieldClass =
  'min-h-[46px] w-full min-w-0 max-w-full rounded-[8px] border border-input bg-[#242424] px-3 text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'
const dateClass =
  'native-date h-[46px] w-full min-w-0 max-w-full rounded-[8px] border border-input bg-[#242424] px-3 text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'
const selectClass =
  'native-select h-[46px] w-full min-w-0 max-w-full rounded-[8px] border border-input bg-[#242424] px-3 pr-10 leading-normal text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'

const dialogContentClass =
  'grid-cols-[minmax(0,1fr)] gap-3 rounded-[12px] border border-[#39343b] bg-[#191919] p-[20px] [&>button:last-child]:right-2 [&>button:last-child]:top-2 [&>button:last-child]:flex [&>button:last-child]:h-11 [&>button:last-child]:w-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:rounded-md [&>button:last-child]:text-[#f5f2f6] [&>button:last-child]:opacity-100'

const actionBtnClass =
  'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[8px] bg-[#242424] px-3 text-[13px] font-medium text-[#f5f2f6] transition-colors hover:bg-[#2e2e2e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50'

export default function DialogNewExpense(props: Props) {
  const { accounts, setIncomes, typeAction, setAccounts, setExpenses } = props
  const [loading, setLoading] = useState(false)
  const { categories } = useCategories()

  const [data, setData] = useState(emptyForm)
  const [open, setOpen] = useState(false)

  const sendMove = async (e: React.ChangeEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (typeAction === 'expense') {
      return handleExpenseHelper(data, data.date, data.value, setLoading, setExpenses, addNewValue)
    } else {
      return handleIncomeHelper(data, data.value, data.date, setLoading, setIncomes, addNewValue)
    }
  }

  const handleChange = (e: any) => {
    const { name, value } = e.target
    setData({
      ...data,
      [name]: value,
    })
  }

  const addNewValue = (type: string) => {
    return addNewValueHelper(type, accounts, data.accountid, data.value, setOpen, setData, setAccounts, emptyForm())
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {typeAction === 'income' && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={actionBtnClass}
          disabled={accounts.length < 1}
        >
          <ArrowDownLeft className="h-4 w-4 text-[#4ade80]" aria-hidden="true" />
          <span>Ingreso</span>
        </button>
      )}
      {typeAction === 'expense' && (
        <button
          type="button"
          className={actionBtnClass}
          disabled={accounts.length < 1}
          onClick={() => setOpen(true)}
        >
          <ArrowUpRight className="h-4 w-4 text-[#f87171]" aria-hidden="true" />
          <span>Gasto</span>
        </button>
      )}

      <DialogContent className={dialogContentClass}>
        <DialogHeader>
          <DialogTitle className="pr-10 text-left text-[20px] font-semibold text-[#f5f2f6]">
            {typeAction === 'expense' ? 'Nuevo gasto' : 'Nuevo ingreso'}
          </DialogTitle>
        </DialogHeader>
        <form id="form" className="space-y-3 py-2 text-[#f5f2f6]" onSubmit={sendMove}>
          <div className="flex flex-col gap-1">
            <label className="text-[13px] font-medium text-[#b7b0bc]">
              Monto <span className="text-[#f87171]">*</span>
            </label>
            <input
              type="number"
              name="value"
              step="0.01"
              value={data.value}
              onChange={handleChange}
              autoComplete="off"
              required
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[13px] font-medium text-[#b7b0bc]">
              Cuenta <span className="text-[#f87171]">*</span>
            </label>
            <select
              className={selectClass}
              name="accountid"
              value={data.accountid}
              onChange={handleChange}
              required
            >
              <option value="" disabled>
                Seleccionar cuenta
              </option>
              {accounts?.map((item) => (
                <option key={item?.id} value={item?.id}>
                  {item?.name}
                </option>
              ))}
            </select>
          </div>
          {typeAction === 'expense' && (
            <div className="flex flex-col gap-1">
              <label className="text-[13px] font-medium text-[#b7b0bc]">
                ¿En qué lo usó? <span className="text-[#f87171]">*</span>
              </label>
              <select
                className={selectClass}
                value={data.categoryid}
                name="categoryid"
                onChange={handleChange}
                required
              >
                <option value="" disabled>
                  Seleccione categoría
                </option>
                {categories?.map((item) => (
                  <option key={item?.id} value={item?.id}>
                    {item?.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="flex min-w-0 flex-col gap-1">
            <label className="text-[13px] font-medium text-[#b7b0bc]">
              Fecha <span className="text-[#f87171]">*</span>
            </label>
            <input
              type="date"
              name="date"
              value={data.date}
              onChange={handleChange}
              required
              className={dateClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[13px] font-medium text-[#b7b0bc]">Descripción</label>
            <textarea
              className="min-h-[46px] w-full rounded-[8px] border border-input bg-[#242424] p-3 text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring"
              name="description"
              rows={2}
              value={data.description}
              placeholder={typeAction === 'expense' ? 'Arepa' : 'Salary, Freelance, etc...'}
              onChange={handleChange}
            />
          </div>
          <div className="flex justify-end pt-2">
            <button
              disabled={loading}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-[14px] font-semibold text-[#191919] transition-colors hover:bg-[#e6b820] disabled:cursor-not-allowed disabled:opacity-70"
            >
              Agregar
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
