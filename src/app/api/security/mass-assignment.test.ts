import { describe, expect, it } from 'vitest'
import { paymentCreateSchema, parseOrThrow } from '../utils/validation'

/**
 * Guards against request-body spreads that can overwrite ownership fields.
 * These helpers mirror the allowlists used by the account/expense/saving-goal routes.
 */
function pickAccountUpdate(body: Record<string, unknown>, id: string, userId: string) {
  const { name, value } = body
  return { id, user_id: userId, name, value }
}

function pickExpenseInsert(body: Record<string, unknown>, userId: string) {
  const { value, accountid, categoryid, description, date } = body
  return { user_id: userId, value, accountid, categoryid, description, date }
}

function pickSavingGoalInsert(body: Record<string, unknown>, userId: string) {
  const { moneySaved, goal, nameGoal } = body
  return { moneySaved, goal, nameGoal, user_id: userId }
}

function pickPaymentInsert(body: Record<string, unknown>) {
  const parsed = parseOrThrow(paymentCreateSchema, body)
  // Server must compute capital/interest — never trust client breakdown.
  return {
    debtID: parsed.debtID,
    paymentType: parsed.paymentType,
    payValue: parsed.payValue,
  }
}

describe('mass-assignment allowlists', () => {
  it('ignores forged user_id and id on account updates', () => {
    expect(
      pickAccountUpdate(
        { name: 'Main', value: 100, user_id: 'attacker', id: '999', type: 'hacked' },
        '1',
        'owner',
      ),
    ).toEqual({ id: '1', user_id: 'owner', name: 'Main', value: 100 })
  })

  it('ignores forged user_id on expense inserts', () => {
    expect(
      pickExpenseInsert(
        {
          value: 20,
          accountid: '2',
          categoryid: '3',
          description: 'food',
          date: '2024-01-01',
          user_id: 'attacker',
        },
        'owner',
      ),
    ).toEqual({
      user_id: 'owner',
      value: 20,
      accountid: '2',
      categoryid: '3',
      description: 'food',
      date: '2024-01-01',
    })
  })

  it('forces session user_id on saving goal inserts', () => {
    expect(
      pickSavingGoalInsert(
        { moneySaved: '0', goal: '1000', nameGoal: 'Trip', user_id: 'attacker', id: 55 },
        'owner',
      ),
    ).toEqual({
      moneySaved: '0',
      goal: '1000',
      nameGoal: 'Trip',
      user_id: 'owner',
    })
  })

  it('drops client capitalPaid/interestPaid on payment create', () => {
    expect(
      pickPaymentInsert({
        debtID: 4,
        paymentType: 'Abono a capital',
        payValue: 50,
        capitalPaid: 1,
        interestPaid: 49,
        user_id: 'attacker',
      }),
    ).toEqual({
      debtID: 4,
      paymentType: 'Abono a capital',
      payValue: 50,
    })
  })
})
