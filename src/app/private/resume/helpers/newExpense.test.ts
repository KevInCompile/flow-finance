import { beforeEach, describe, expect, it, vi } from 'vitest'

const createExpenseMock = vi.fn()
const toastError = vi.fn()
const toastSuccess = vi.fn()
const toastWarning = vi.fn()

vi.mock('../actions/expense.actions', () => ({
  default: (...args: unknown[]) => createExpenseMock(...args),
}))

vi.mock('sonner', () => ({
  toast: {
    error: (...args: unknown[]) => toastError(...args),
    success: (...args: unknown[]) => toastSuccess(...args),
    warning: (...args: unknown[]) => toastWarning(...args),
  },
}))

import { handleExpenseHelper } from './newExpense'

describe('handleExpenseHelper', () => {
  const setLoading = vi.fn()
  const setExpenses = vi.fn()
  const addNewValue = vi.fn()

  beforeEach(() => {
    createExpenseMock.mockReset()
    toastError.mockReset()
    toastSuccess.mockReset()
    toastWarning.mockReset()
    setLoading.mockReset()
    setExpenses.mockReset()
    addNewValue.mockReset()
  })

  it('blocks submit without a category and keeps local state intact', async () => {
    await handleExpenseHelper(
      { accountid: 1, categoryid: 0, description: 'Arepa' },
      '2024-01-01',
      '10',
      setLoading,
      setExpenses,
      addNewValue,
    )

    expect(toastError).toHaveBeenCalledWith('Debes seleccionar una categoría')
    expect(createExpenseMock).not.toHaveBeenCalled()
    expect(setLoading).not.toHaveBeenCalled()
    expect(setExpenses).not.toHaveBeenCalled()
    expect(addNewValue).not.toHaveBeenCalled()
  })

  it('handles API failures without updating expenses', async () => {
    createExpenseMock.mockResolvedValueOnce([new Error('Category not found')])

    await handleExpenseHelper(
      { accountid: 1, categoryid: 2, description: 'Arepa' },
      '2024-01-01',
      '10',
      setLoading,
      setExpenses,
      addNewValue,
    )

    expect(setLoading).toHaveBeenCalledWith(true)
    expect(toastError).toHaveBeenCalledWith('Category not found')
    expect(setExpenses).not.toHaveBeenCalled()
    expect(addNewValue).not.toHaveBeenCalled()
    expect(setLoading).toHaveBeenLastCalledWith(false)
  })

  it('appends the expense only when the API returns a result', async () => {
    const result = { id: 9, value: 10, type: 'expense' }
    createExpenseMock.mockResolvedValueOnce([undefined, { result }])

    await handleExpenseHelper(
      { accountid: 1, categoryid: 2, description: 'Arepa' },
      '2024-01-01',
      '10',
      setLoading,
      setExpenses,
      addNewValue,
    )

    expect(setExpenses).toHaveBeenCalledTimes(1)
    const updater = setExpenses.mock.calls[0][0]
    expect(updater([])).toEqual([result])
    expect(addNewValue).toHaveBeenCalledWith('expense')
    expect(toastSuccess).toHaveBeenCalled()
    expect(setLoading).toHaveBeenLastCalledWith(false)
  })
})
