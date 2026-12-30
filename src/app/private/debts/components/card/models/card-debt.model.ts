import { Debt } from '../../../models/debts.models'

export interface PropsCardDebt {
  data: Debt
  deleteDebt: () => void | Promise<void | boolean>
  onRefresh: () => void
}
