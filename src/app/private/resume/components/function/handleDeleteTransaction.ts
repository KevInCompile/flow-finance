import { Transactions } from '../TableTransactions/models'

export const handleDeleteTransaction = async (
  id: number,
  value: number,
  accountid: number,
  type: string,
  props: Transactions,
) => {
  const result = await (type ? props.deleteIncome(id) : props.deleteExpense(id))
  if (result === false) return false

  const amount = parseFloat(value.toString())
  const delta = type ? -amount : amount
  props.setAccounts(
    (accounts) =>
      accounts.map((account) =>
        account.id === accountid
          ? { ...account, value: parseFloat(account.value?.toString() || '0') + delta }
          : account,
      ) as any,
  )
}
