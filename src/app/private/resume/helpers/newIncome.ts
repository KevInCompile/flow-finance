import { toast } from 'sonner'
import createIncome from '../actions/income.actions'
import { IncomeModel } from '../models/IncomeModel'

export const handleIncomeHelper = async (
  data: any,
  value: string,
  fecha: string,
  setLoading: React.Dispatch<React.SetStateAction<boolean>>,
  setIncomes: React.Dispatch<React.SetStateAction<IncomeModel[]>>,
  addNewValue: (type: string) => void
) => {
  const accountId = Number(data.accountid)
  if (!Number.isInteger(accountId) || accountId <= 0) {
    toast.error('Debes seleccionar una cuenta')
    return
  }

  setLoading(true)
  try {
    const [error, response] = await createIncome({
      accountId: data.accountid,
      value,
      typeIncome: data.description,
      date: fecha,
    })
    if (error || !response?.result) {
      toast.error(error instanceof Error ? error.message : 'No se pudo crear el ingreso')
      return
    }
    setIncomes((prevIncomes) => [...prevIncomes, response.result])
    addNewValue('income')
    toast.success('New income added!')
  } catch (error: any) {
    toast.error(error.message || 'An error occurred')
  } finally {
    setLoading(false)
  }
}
