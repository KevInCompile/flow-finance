import { beforeEach, describe, expect, it, vi } from 'vitest'

const { queryMock, withTransactionMock, suggestCategoryMock, rememberMock } = vi.hoisted(() => {
  const queryMock = vi.fn()
  const withTransactionMock = vi.fn(async (run: (query: typeof queryMock) => Promise<unknown>) =>
    run(queryMock),
  )
  const suggestCategoryMock = vi.fn()
  const rememberMock = vi.fn()
  return { queryMock, withTransactionMock, suggestCategoryMock, rememberMock }
})

vi.mock('@/lib/db', () => ({
  sql: queryMock,
  withTransaction: (run: (query: typeof queryMock) => Promise<unknown>) => withTransactionMock(run),
}))

vi.mock('./category', () => ({
  suggestCategory: (...args: unknown[]) => suggestCategoryMock(...args),
  rememberMerchantCategory: (...args: unknown[]) => rememberMock(...args),
  lookupLearnedCategory: vi.fn(),
}))

import {
  confirmPendingMovement,
  discardPendingMovement,
  stagePendingMovement,
  updatePendingMovement,
} from './service'

function result(rows: unknown[] = [], rowCount = rows.length) {
  return { rows, rowCount }
}

function pendingRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 10,
    user_id: 'user-a',
    direction: 'expense',
    amount: 18000,
    description: 'Exito',
    merchant: 'Exito',
    merchant_key: 'exito',
    movement_date: '2024-06-10',
    account_id: 1,
    category_id: 2,
    category_source: 'default',
    source: 'gmail',
    external_id: 'msg-1',
    card_hint: null,
    status: 'pending',
    possible_duplicate_of: null,
    confirmed_expense_id: null,
    confirmed_income_id: null,
    created_at: '2024-06-10T12:00:00Z',
    updated_at: '2024-06-10T12:00:00Z',
    resolved_at: null,
    ...overrides,
  }
}

function mockExternalUnknown() {
  queryMock
    .mockResolvedValueOnce(result([])) // pending
    .mockResolvedValueOnce(result([])) // expenses
    .mockResolvedValueOnce(result([])) // incomes
}

describe('stagePendingMovement', () => {
  beforeEach(() => {
    queryMock.mockReset()
    withTransactionMock.mockClear()
    suggestCategoryMock.mockReset()
    rememberMock.mockReset()
    suggestCategoryMock.mockResolvedValue({ categoryId: 2, source: 'default' })
  })

  it('stages a new pending movement with suggested category outside the write txn', async () => {
    mockExternalUnknown()
    queryMock.mockResolvedValueOnce(result([{ count: 0 }])) // pending count
    mockExternalUnknown() // re-check inside txn
    queryMock
      .mockResolvedValueOnce(result([])) // dedupe
      .mockResolvedValueOnce(result([pendingRow()]))

    const staged = await stagePendingMovement({
      userId: 'user-a',
      direction: 'expense',
      amount: 18000,
      description: 'Exito',
      merchant: 'Exito',
      movementDate: '2024-06-10',
      accountId: 1,
      defaultCategoryId: 2,
      source: 'gmail',
      externalId: 'msg-1',
    })

    expect(staged.kind).toBe('created')
    if (staged.kind === 'created') {
      expect(staged.row.id).toBe(10)
      expect(Number(staged.row.amount)).toBe(18000)
    }
    expect(suggestCategoryMock).toHaveBeenCalled()
    const suggestOrder = suggestCategoryMock.mock.invocationCallOrder[0]
    const txnOrder = withTransactionMock.mock.invocationCallOrder[0]
    expect(suggestOrder).toBeLessThan(txnOrder)
  })

  it('does not call suggestCategory when categoryId is already provided', async () => {
    mockExternalUnknown()
    queryMock.mockResolvedValueOnce(result([{ count: 0 }]))
    mockExternalUnknown()
    queryMock
      .mockResolvedValueOnce(result([]))
      .mockResolvedValueOnce(result([pendingRow({ category_id: 9, category_source: 'learned' })]))

    await stagePendingMovement({
      userId: 'user-a',
      direction: 'expense',
      amount: 18000,
      description: 'Exito',
      merchant: 'Exito',
      movementDate: '2024-06-10',
      accountId: 1,
      categoryId: 9,
      categorySource: 'learned',
      source: 'gmail',
      externalId: 'msg-1',
    })

    expect(suggestCategoryMock).not.toHaveBeenCalled()
  })

  it('does not call suggestCategory (or spend AI) for an already-known external_id', async () => {
    queryMock.mockResolvedValueOnce(result([{ id: 99 }]))

    const staged = await stagePendingMovement({
      userId: 'user-a',
      direction: 'expense',
      amount: 18000,
      description: 'Exito',
      movementDate: '2024-06-10',
      source: 'gmail',
      externalId: 'msg-1',
    })

    expect(staged).toEqual({ kind: 'skipped', reason: 'external_id' })
    expect(suggestCategoryMock).not.toHaveBeenCalled()
    expect(withTransactionMock).not.toHaveBeenCalled()
  })

  it('stages without a default category when nothing is suggested', async () => {
    suggestCategoryMock.mockResolvedValue({ categoryId: null, source: null })
    mockExternalUnknown()
    queryMock.mockResolvedValueOnce(result([{ count: 0 }]))
    mockExternalUnknown()
    queryMock
      .mockResolvedValueOnce(result([]))
      .mockResolvedValueOnce(
        result([pendingRow({ category_id: null, category_source: null, external_id: 'msg-2' })]),
      )

    const staged = await stagePendingMovement({
      userId: 'user-a',
      direction: 'expense',
      amount: 18000,
      description: 'Exito',
      merchant: 'Exito',
      movementDate: '2024-06-10',
      accountId: 1,
      defaultCategoryId: null,
      source: 'gmail',
      externalId: 'msg-2',
    })

    expect(staged.kind).toBe('created')
    if (staged.kind === 'created') {
      expect(staged.row.category_id).toBeNull()
    }
    expect(suggestCategoryMock).toHaveBeenCalledWith(
      queryMock,
      expect.objectContaining({ defaultCategoryId: null }),
    )
  })

  it('skips when external_id already exists for the user', async () => {
    queryMock.mockResolvedValueOnce(result([{ id: 99 }]))

    const staged = await stagePendingMovement({
      userId: 'user-a',
      direction: 'expense',
      amount: 18000,
      description: 'Exito',
      movementDate: '2024-06-10',
      source: 'gmail',
      externalId: 'msg-1',
    })

    expect(staged).toEqual({ kind: 'skipped', reason: 'external_id' })
    expect(withTransactionMock).not.toHaveBeenCalled()
  })

  it('flags exact cross-source matches instead of hiding them', async () => {
    queryMock.mockResolvedValueOnce(result([{ count: 0 }]))
    queryMock
      .mockResolvedValueOnce(
        result([{ id: 7, source: 'shortcut', merchant_key: 'exito', status: 'pending' }]),
      )
      .mockResolvedValueOnce(
        result([pendingRow({ possible_duplicate_of: 7, external_id: null })]),
      )

    const staged = await stagePendingMovement({
      userId: 'user-a',
      direction: 'expense',
      amount: 18000,
      description: 'Exito',
      merchant: 'Exito',
      movementDate: '2024-06-10',
      source: 'gmail',
      externalId: null,
    })

    expect(staged.kind).toBe('duplicate_flagged')
  })

  it('flags ambiguous duplicates instead of hiding them', async () => {
    queryMock.mockResolvedValueOnce(result([{ count: 0 }]))
    queryMock
      .mockResolvedValueOnce(
        result([{ id: 7, source: 'shortcut', merchant_key: 'rappi', status: 'pending' }]),
      )
      .mockResolvedValueOnce(
        result([pendingRow({ possible_duplicate_of: 7, merchant_key: 'exito' })]),
      )

    const staged = await stagePendingMovement({
      userId: 'user-a',
      direction: 'expense',
      amount: 18000,
      description: 'Exito',
      merchant: 'Exito',
      movementDate: '2024-06-10',
      source: 'gmail',
      externalId: null,
    })

    expect(staged.kind).toBe('duplicate_flagged')
  })

  it('does not invent merchant_key from Davivienda class descriptions when merchant is null', async () => {
    for (const description of [
      'Descuento Transferencia a una llave',
      'Descuento Pago Otros Servicios',
    ]) {
      queryMock.mockReset()
      suggestCategoryMock.mockClear()
      suggestCategoryMock.mockResolvedValue({ categoryId: null, source: null })
      queryMock.mockResolvedValueOnce(result([{ count: 0 }]))
      queryMock
        .mockResolvedValueOnce(result([]))
        .mockResolvedValueOnce(
          result([
            pendingRow({
              description,
              merchant: null,
              merchant_key: null,
              external_id: null,
              category_id: null,
              category_source: null,
            }),
          ]),
        )

      const staged = await stagePendingMovement({
        userId: 'user-a',
        direction: 'expense',
        amount: 60000,
        description,
        merchant: null,
        movementDate: '2024-06-10',
        source: 'gmail',
        externalId: null,
      })

      expect(staged.kind).toBe('created')
      expect(suggestCategoryMock).toHaveBeenCalledWith(
        queryMock,
        expect.objectContaining({ merchantKey: null, merchant: null, description }),
      )
      const insertCall = queryMock.mock.calls.find((call) =>
        String(call[0].join('?')).includes('INSERT INTO pending_movements'),
      )
      expect(insertCall).toBeTruthy()
      // userId, direction, amount, description, merchant, merchant_key, ...
      expect(insertCall![4]).toBe(description)
      expect(insertCall![5]).toBeNull()
      expect(insertCall![6]).toBeNull()
    }
  })

  it('skips when the user already has too many pending rows without calling AI', async () => {
    mockExternalUnknown()
    queryMock.mockResolvedValueOnce(result([{ count: 200 }]))

    const staged = await stagePendingMovement({
      userId: 'user-a',
      direction: 'expense',
      amount: 18000,
      description: 'Exito',
      movementDate: '2024-06-10',
      source: 'gmail',
      externalId: 'msg-limit',
    })

    expect(staged).toEqual({ kind: 'skipped', reason: 'pending_limit' })
    expect(suggestCategoryMock).not.toHaveBeenCalled()
    expect(withTransactionMock).not.toHaveBeenCalled()
  })

  it('accepts large two-decimal amounts that fail the old 1e-6 check', async () => {
    const amount = 581061376.93
    mockExternalUnknown()
    queryMock.mockResolvedValueOnce(result([{ count: 0 }]))
    mockExternalUnknown()
    queryMock
      .mockResolvedValueOnce(result([]))
      .mockResolvedValueOnce(result([pendingRow({ amount, external_id: 'big' })]))

    const staged = await stagePendingMovement({
      userId: 'user-a',
      direction: 'expense',
      amount,
      description: 'Big',
      merchant: 'Big',
      movementDate: '2024-06-10',
      source: 'gmail',
      externalId: 'big',
    })

    expect(staged.kind).toBe('created')
  })
})

describe('confirmPendingMovement', () => {
  beforeEach(() => {
    queryMock.mockReset()
    withTransactionMock.mockClear()
    rememberMock.mockReset()
  })

  it('creates expense, updates balance, learns category; second confirm is already_resolved', async () => {
    queryMock
      .mockResolvedValueOnce(result([pendingRow()])) // lock pending
      .mockResolvedValueOnce(result([{ id: 1, value: 100000 }])) // account
      .mockResolvedValueOnce(result([{ id: 2, type: 'expense' }])) // category ownership
      .mockResolvedValueOnce(result([{ id: 55 }])) // insert expense
      .mockResolvedValueOnce(result([{ id: 1 }])) // debit
      .mockResolvedValueOnce(result([pendingRow({ status: 'confirmed', confirmed_expense_id: 55 })]))
      .mockResolvedValueOnce(result([{ name: 'Nequi' }])) // account name
      .mockResolvedValueOnce(result([{ name: 'Mercado' }])) // category name

    const first = await confirmPendingMovement(10, 'user-a')
    expect(first.status).toBe('confirmed')
    expect(rememberMock).toHaveBeenCalledWith(queryMock, 'user-a', 'exito', 2)

    const updateTexts = queryMock.mock.calls
      .map((call) => String(call[0].join('?')))
      .filter((text) => text.includes('UPDATE pending_movements'))
    expect(updateTexts).toHaveLength(1)
    expect(updateTexts[0]).toContain('status')

    const insertText = queryMock.mock.calls
      .map((call) => String(call[0].join('?')))
      .find((text) => text.includes('INSERT INTO expenses'))
    expect(insertText).toContain('ON CONFLICT')

    queryMock.mockReset()
    rememberMock.mockReset()
    queryMock.mockResolvedValueOnce(
      result([pendingRow({ status: 'confirmed', confirmed_expense_id: 55 })]),
    )

    await expect(confirmPendingMovement(10, 'user-a')).rejects.toThrow('already_resolved')
    expect(rememberMock).not.toHaveBeenCalled()
  })

  it('blocks confirm of possible duplicates unless explicitly accepted', async () => {
    queryMock.mockResolvedValueOnce(result([pendingRow({ possible_duplicate_of: 7 })]))
    await expect(confirmPendingMovement(10, 'user-a')).rejects.toThrow(
      'Validation failed: possible_duplicate',
    )
  })

  it('rejects confirm for another user (not found)', async () => {
    queryMock.mockResolvedValueOnce(result([]))
    await expect(confirmPendingMovement(10, 'user-b')).rejects.toThrow('Not found')
  })

  it('requires expense category with matching type before writing', async () => {
    queryMock
      .mockResolvedValueOnce(result([pendingRow({ category_id: null })]))
      .mockResolvedValueOnce(result([{ id: 1, value: 100000 }]))

    await expect(confirmPendingMovement(10, 'user-a')).rejects.toThrow('Category not found')
    const texts = queryMock.mock.calls.map((call) => String(call[0].join('?')))
    expect(texts.some((text) => text.includes('UPDATE pending_movements'))).toBe(false)
  })

  it('rejects a patched income category that is foreign or wrong type', async () => {
    queryMock
      .mockResolvedValueOnce(
        result([
          pendingRow({
            direction: 'income',
            category_id: null,
            external_id: 'inc-1',
          }),
        ]),
      )
      .mockResolvedValueOnce(result([{ id: 1, value: 100000 }]))
      .mockResolvedValueOnce(result([])) // category not owned

    await expect(
      confirmPendingMovement(10, 'user-a', { categoryId: 999 }),
    ).rejects.toThrow('Category not found')
  })

  it('clears an invalid stored income category instead of remembering it', async () => {
    queryMock
      .mockResolvedValueOnce(
        result([
          pendingRow({
            direction: 'income',
            category_id: 55,
            external_id: 'inc-2',
            description: 'Pago',
          }),
        ]),
      )
      .mockResolvedValueOnce(result([{ id: 1, value: 100000 }]))
      .mockResolvedValueOnce(result([{ id: 55, type: 'expense' }])) // wrong type on row
      .mockResolvedValueOnce(result([{ id: 77 }])) // insert income
      .mockResolvedValueOnce(result([{ id: 1 }])) // credit
      .mockResolvedValueOnce(
        result([
          pendingRow({
            direction: 'income',
            status: 'confirmed',
            category_id: null,
            category_source: null,
            confirmed_income_id: 77,
          }),
        ]),
      )
      .mockResolvedValueOnce(result([{ name: 'Nequi' }]))

    const confirmed = await confirmPendingMovement(10, 'user-a')
    expect(confirmed.status).toBe('confirmed')
    expect(rememberMock).not.toHaveBeenCalled()

    const updateText = queryMock.mock.calls
      .map((call) => String(call[0].join('?')))
      .find((text) => text.includes('UPDATE pending_movements'))
    expect(updateText).toBeTruthy()
  })
})

describe('update and discard', () => {
  beforeEach(() => {
    queryMock.mockReset()
    withTransactionMock.mockClear()
    rememberMock.mockReset()
  })

  it('learns category when user corrects it on edit', async () => {
    queryMock
      .mockResolvedValueOnce(result([pendingRow({ category_id: 2 })]))
      .mockResolvedValueOnce(result([{ id: 1 }])) // account ownership
      .mockResolvedValueOnce(result([{ id: 9, type: 'expense' }])) // category ownership
      .mockResolvedValueOnce(result([pendingRow({ category_id: 9, category_source: 'learned' })]))
      .mockResolvedValueOnce(result([{ name: 'Nequi' }]))
      .mockResolvedValueOnce(result([{ name: 'Mercado' }]))

    const updated = await updatePendingMovement(10, 'user-a', { categoryId: 9 })
    expect(updated.categoryId).toBe(9)
    expect(rememberMock).toHaveBeenCalledWith(queryMock, 'user-a', 'exito', 9)
  })

  it('clears category_source when category becomes null', async () => {
    queryMock
      .mockResolvedValueOnce(result([pendingRow({ category_id: 2, category_source: 'learned' })]))
      .mockResolvedValueOnce(result([{ id: 1 }]))
      .mockResolvedValueOnce(
        result([pendingRow({ category_id: null, category_source: null })]),
      )
      .mockResolvedValueOnce(result([{ name: 'Nequi' }]))

    const updated = await updatePendingMovement(10, 'user-a', { categoryId: null })
    expect(updated.categoryId).toBeNull()
    expect(updated.categorySource).toBeNull()
  })

  it('discards without touching balances', async () => {
    queryMock
      .mockResolvedValueOnce(result([pendingRow()]))
      .mockResolvedValueOnce(result([pendingRow({ status: 'discarded' })]))
      .mockResolvedValueOnce(result([{ name: 'Nequi' }]))
      .mockResolvedValueOnce(result([{ name: 'Mercado' }]))

    const discarded = await discardPendingMovement(10, 'user-a')
    expect(discarded.status).toBe('discarded')
    const texts = queryMock.mock.calls.map((call) => String(call[0].join('?')))
    expect(texts.some((text) => text.includes('UPDATE accounts'))).toBe(false)
  })
})
