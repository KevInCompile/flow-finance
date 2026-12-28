import { Debt } from '../../../models/debts.models'

export interface PropsCardDebt {
  data: Debt
  deleteDebt: () => void
  onRefresh: () => void
}
