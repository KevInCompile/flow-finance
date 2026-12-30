import { describe, expect, it, vi } from 'vitest'
import type { AccountModel } from '@/app/private/accounts/models/account.model'
import { handleDeleteTransaction } from './handleDeleteTransaction'

type Props = Parameters<typeof handleDeleteTransaction>[4]

function setup(result: void | false = undefined) {
  let accounts = [
    { id: 1, name: 'Main', value: '100', type: 'main' },
    { id: 2, name: 'Savings', value: '50', type: 'savings' },
  ] as AccountModel[]
  const store = {
    get: () => accounts.map(({ id, value }) => [id, Number(value)]),
    set: vi.fn((update: React.SetStateAction<AccountModel[]>) => {
      accounts = typeof update === 'function' ? update(accounts) : update
    }),
  }
  const props = {
    accounts,
    setAccounts: store.set,
    deleteIncome: vi.fn(async () => result),
    deleteExpense: vi.fn(async () => result),
  } as unknown as Props
  return { props, store }
}

describe('handleDeleteTransaction', () => {
  it('returns an expense to the account and takes back an income', async () => {
    const { props, store } = setup()
    await handleDeleteTransaction(1, 30, 1, '', props)
    expect(store.get()).toEqual([[1, 130], [2, 50]])
    await handleDeleteTransaction(2, 20, 2, 'income', props)
    expect(store.get()).toEqual([[1, 130], [2, 30]])
  })

  it('keeps balance changes made while the request was in flight', async () => {
    const { props, store } = setup()
    let finish!: () => void
    props.deleteExpense = () => new Promise<void>((resolve) => (finish = resolve))

    const pending = handleDeleteTransaction(1, 30, 1, '', props)
    store.set((accounts) => accounts.map((a) => (a.id === 1 ? { ...a, value: '500' } : a)))
    finish()
    await pending

    expect(store.get()).toEqual([[1, 530], [2, 50]])
  })

  it('returns false and leaves balances alone when the delete fails', async () => {
    const { props, store } = setup(false)
    await expect(handleDeleteTransaction(1, 30, 1, '', props)).resolves.toBe(false)
    expect(store.set).not.toHaveBeenCalled()
  })
})
