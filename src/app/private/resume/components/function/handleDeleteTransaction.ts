import { Transactions } from '../TableTransactions/models'

export const handleDeleteTransaction = async (
  id: number,
  value: number,
  accountid: number,
  type: string,
  props: Transactions,
) => {
  const newValue = props.accounts.find((item) => item.id === accountid)
  if (type) {
    const result = await props.deleteIncome(id)
    if (result === false) return false
    const newData = {
      ...newValue,
      value:
        parseFloat(newValue?.value?.toString() || '0') -
        parseFloat(value.toString()),
    }
    const newAccounts = props.accounts.map((account) =>
      account.id === accountid ? newData : account,
    )
    props.setAccounts(newAccounts as any)
    return
  }

  const result = await props.deleteExpense(id)
  if (result === false) return false
  const newData = {
    ...newValue,
    value:
      parseFloat(newValue?.value?.toString() || '0') +
      parseFloat(value.toString()),
  }
  const newAccounts = props.accounts.map((account) =>
    account.id === accountid ? newData : account,
  )
  props.setAccounts(newAccounts as any)
}
