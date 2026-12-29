import { describe, expect, it } from 'vitest'
import {
  categoryCreateSchema,
  categoryUpdateSchema,
  debtCreateSchema,
  expenseCreateSchema,
  fixedExpenseCreateSchema,
  fixedExpenseUpdateSchema,
  incomeCreateSchema,
  isPendingMovementDateInRange,
  paymentCreateSchema,
  parseOrThrow,
  pendingAmountSchema,
  pendingMovementConfirmSchema,
  PENDING_AMOUNT_MAX,
} from './validation'

describe('zod API validation', () => {
  it('accepts valid income payloads and coerces amounts', () => {
    expect(
      parseOrThrow(incomeCreateSchema, {
        typeIncome: 'Salary',
        value: '1200.50',
        accountId: 3,
        date: '2024-01-01',
      }),
    ).toEqual({
      typeIncome: 'Salary',
      value: 1200.5,
      accountId: '3',
      date: '2024-01-01',
    })
  })

  it('rejects non-positive expense amounts', () => {
    expect(() =>
      parseOrThrow(expenseCreateSchema, {
        value: 0,
        accountid: '1',
        categoryid: '2',
        description: 'x',
      }),
    ).toThrow(/Validation failed/)
  })

  it('rejects missing or zero expense category/account ids', () => {
    expect(() =>
      parseOrThrow(expenseCreateSchema, {
        value: 10,
        accountid: '1',
        categoryid: '0',
        description: 'x',
      }),
    ).toThrow(/Validation failed/)

    expect(() =>
      parseOrThrow(expenseCreateSchema, {
        value: 10,
        accountid: 0,
        categoryid: 2,
        description: 'x',
      }),
    ).toThrow(/Validation failed/)
  })

  it('rejects oversized description strings', () => {
    expect(() =>
      parseOrThrow(expenseCreateSchema, {
        value: 10,
        accountid: '1',
        categoryid: '2',
        description: 'x'.repeat(501),
      }),
    ).toThrow(/Validation failed/)
  })

  it('parses payments without requiring client capital/interest breakdown', () => {
    const parsed = parseOrThrow(paymentCreateSchema, {
      debtID: '9',
      paymentType: 'Pago de cuota',
      payValue: 100,
      capitalPaid: 1,
      interestPaid: 99,
    })
    expect(parsed.debtID).toBe(9)
    expect(parsed.payValue).toBe(100)
    // Fields may exist on the object for contract compatibility, but routes must ignore them.
    expect(parsed).toHaveProperty('paymentType', 'Pago de cuota')
  })

  it('treats blank/null/undefined/NaN debt interest as 0', () => {
    const base = {
      description: 'Car loan',
      installments: 12,
      totalamount: 1000,
      startdate: '2024-01-01',
    }

    for (const interest of ['', null, undefined, Number.NaN] as const) {
      expect(parseOrThrow(debtCreateSchema, { ...base, interest })).toMatchObject({
        description: 'Car loan',
        interest: 0,
      })
    }
  })

  it('validates category create/update payloads', () => {
    expect(
      parseOrThrow(categoryCreateSchema, {
        name: '  Alimentación  ',
        color: '#e9b868',
      }),
    ).toEqual({
      name: 'Alimentación',
      color: '#e9b868',
      type: 'expense',
    })

    expect(
      parseOrThrow(categoryUpdateSchema, {
        name: 'Salary',
        color: '#4ade80',
        type: 'income',
      }),
    ).toEqual({
      name: 'Salary',
      color: '#4ade80',
      type: 'income',
    })

    expect(() =>
      parseOrThrow(categoryCreateSchema, {
        name: 'Bad<script>',
        color: '#e9b868',
        type: 'expense',
      }),
    ).toThrow(/Validation failed/)

    expect(() =>
      parseOrThrow(categoryUpdateSchema, {
        name: 'Food',
        color: '#gg0000',
        type: 'expense',
      }),
    ).toThrow(/Validation failed/)

    expect(() =>
      parseOrThrow(categoryUpdateSchema, {
        name: 'Food',
        color: '#e9b868',
        type: 'transfer',
      }),
    ).toThrow(/Validation failed/)
  })

  it('rejects impossible calendar dates and requires anchorMonth for yearly updates', () => {
    expect(() =>
      parseOrThrow(fixedExpenseCreateSchema, {
        name: 'Rent',
        amount: 10,
        anchorDay: 1,
        startDate: '2026-02-31',
        accountId: 1,
        categoryId: 2,
      }),
    ).toThrow(/Validation failed/)

    expect(() =>
      parseOrThrow(fixedExpenseUpdateSchema, {
        frequency: 'yearly',
      }),
    ).toThrow(/anchorMonth/)

    expect(
      parseOrThrow(fixedExpenseUpdateSchema, {
        frequency: 'yearly',
        anchorMonth: 6,
      }),
    ).toMatchObject({ frequency: 'yearly', anchorMonth: 6 })
  })

  it('pendingAmountSchema enforces min 0.01, max 2 decimals, and NUMERIC(15,2) cap', () => {
    expect(parseOrThrow(pendingAmountSchema, 0.01)).toBe(0.01)
    expect(parseOrThrow(pendingAmountSchema, PENDING_AMOUNT_MAX)).toBe(PENDING_AMOUNT_MAX)
    expect(parseOrThrow(pendingAmountSchema, 581061376.93)).toBe(581061376.93)
    expect(() => parseOrThrow(pendingAmountSchema, 0)).toThrow(/invalid amount|Validation failed/)
    expect(() => parseOrThrow(pendingAmountSchema, -18)).toThrow(/invalid amount|Validation failed/)
    expect(() => parseOrThrow(pendingAmountSchema, 1.234)).toThrow(/invalid amount|Validation failed/)
    expect(() => parseOrThrow(pendingAmountSchema, PENDING_AMOUNT_MAX + 1)).toThrow(
      /invalid amount|Validation failed/,
    )
  })

  it('bounds pending movement dates and rejects confirm arrays', () => {
    const now = new Date(Date.UTC(2026, 11, 29))
    expect(isPendingMovementDateInRange('2024-06-10', now)).toBe(true)
    expect(isPendingMovementDateInRange('2019-01-01', now)).toBe(false)
    expect(isPendingMovementDateInRange('2028-12-29', now)).toBe(false)

    expect(() =>
      parseOrThrow(pendingMovementConfirmSchema, { movementDate: '2015-01-01' }),
    ).toThrow(/Invalid date|Validation failed/)

    expect(parseOrThrow(pendingMovementConfirmSchema, { amount: 12.5 })).toEqual({
      amount: 12.5,
    })
  })
})

