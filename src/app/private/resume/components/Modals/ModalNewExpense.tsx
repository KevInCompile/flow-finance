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
  'h-12 w-full rounded-md border border-input bg-transparent px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]'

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
          onClick={() => setOpen(true)}
          className={`flex min-h-[44px] items-center justify-center gap-1 border-r border-border p-4 text-foreground transition-colors hover:bg-accent ${accounts.length < 1 ? 'cursor-not-allowed opacity-50' : ''}`}
          disabled={accounts.length < 1}
        >
          <ArrowDownLeft className="h-4 w-4 text-[#4ade80]" />
          <span className="text-sm">Ingreso</span>
        </button>
      )}
      {typeAction === 'expense' && (
        <button
          className={`flex min-h-[44px] items-center justify-center gap-1 border-r border-border p-4 text-foreground transition-colors hover:bg-accent ${accounts.length < 1 ? 'cursor-not-allowed opacity-50' : ''}`}
          disabled={accounts.length < 1}
          onClick={() => setOpen(true)}
        >
          <ArrowUpRight className="h-4 w-4 text-[#f87171]" />
          <span className="text-sm">Gasto</span>
        </button>
      )}

      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-foreground">
            {typeAction === 'expense' ? 'Nuevo gasto' : 'Nuevo ingreso'}
          </DialogTitle>
        </DialogHeader>
        <form id="form" className="space-y-3 py-2 text-foreground" onSubmit={sendMove}>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-muted-foreground">
              Monto <span className="text-destructive">*</span>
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
            <label className="text-sm text-muted-foreground">
              Cuenta <span className="text-destructive">*</span>
            </label>
            <select
              className="selectField"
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
              <label className="text-sm text-muted-foreground">
                ¿En qué lo usó? <span className="text-destructive">*</span>
              </label>
              <select
                className="selectField"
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
          <div className="flex flex-col gap-1">
            <label className="text-sm text-muted-foreground">
              Fecha <span className="text-destructive">*</span>
            </label>
            <input
              type="date"
              name="date"
              value={data.date}
              onChange={handleChange}
              required
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-muted-foreground">Descripción</label>
            <textarea
              className="rounded-md border border-input bg-transparent p-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
            >
              Agregar
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
