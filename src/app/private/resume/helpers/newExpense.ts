import { toast } from 'sonner'
import createExpense from '../actions/expense.actions'
import { SetStateAction } from 'react'
import { ExpenseModel } from '../hooks/useExpenses'
import { validateExpenseForm } from './validateExpenseForm'

export const handleExpenseHelper = async (
  data: any,
  fecha: string,
  value: string,
  setLoading: (loading: boolean) => void,
  setExpenses: React.Dispatch<SetStateAction<ExpenseModel[]>>,
  addNewValue: (type: string) => void
) => {
  const validationError = validateExpenseForm({ ...data, value })
  if (validationError) {
    toast.error(validationError)
    return
  }

  setLoading(true)
  try {
    const [error, response] = await createExpense({
      accountid: data.accountid,
      categoryid: data.categoryid,
      description: data.description,
      date: fecha,
      value,
    })
    if (error || !response?.result) {
      toast.error(error instanceof Error ? error.message : 'No se pudo crear el gasto')
      return
    }
    setExpenses((prevState) => [...prevState, response.result])
    addNewValue('expense')
    toast.success('New expense add!')
  } catch (error: any) {
    toast.error(error?.message || 'No se pudo crear el gasto')
  } finally {
    setLoading(false)
  }
}
