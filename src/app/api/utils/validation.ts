import { z } from 'zod'

const finitePositive = z.coerce
  .number({ invalid_type_error: 'Validation failed' })
  .finite()
  .positive()

const finiteNonNegative = z.coerce
  .number({ invalid_type_error: 'Validation failed' })
  .finite()
  .nonnegative()

const idSchema = z.coerce
  .string()
  .trim()
  .min(1)
  .max(64)
  .refine((value) => {
    const parsed = Number(value)
    return Number.isInteger(parsed) && parsed > 0
  }, { message: 'Invalid id' })

const optionalDate = z
  .union([z.string().max(32), z.null(), z.undefined()])
  .optional()
  .transform((value): string | undefined => (value == null ? undefined : value))

export const incomeCreateSchema = z.object({
  typeIncome: z.string().trim().min(1).max(200),
  value: finitePositive,
  accountId: idSchema,
  date: optionalDate,
})

export const expenseCreateSchema = z.object({
  value: finitePositive,
  accountid: idSchema,
  categoryid: idSchema,
  description: z.string().trim().max(500).optional().default(''),
  date: optionalDate,
})

export const accountCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  value: finiteNonNegative,
  type: z.string().trim().max(60).optional().nullable(),
})

export const accountUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  value: finiteNonNegative,
})

export const savingGoalCreateSchema = z.object({
  moneySaved: finiteNonNegative,
  goal: finitePositive,
  nameGoal: z.string().trim().min(1).max(200),
})

export const savingGoalUpdateSchema = z.object({
  amount: finitePositive,
  accountId: idSchema,
  savingGoalId: idSchema,
})

export const exchangeSchema = z.object({
  fromAccountId: idSchema,
  toAccountId: idSchema,
  value: finitePositive,
})

export const paymentCreateSchema = z.object({
  debtID: z.coerce.number().int().positive(),
  paymentType: z.string().trim().min(1).max(80),
  payValue: finitePositive,
  // Client-supplied breakdown is ignored; kept optional only for contract compatibility.
  capitalPaid: z.coerce.number().finite().optional(),
  interestPaid: z.coerce.number().finite().optional(),
})

function normalizeDebtInterest(value: unknown): unknown {
  if (value === '' || value == null || (typeof value === 'number' && Number.isNaN(value))) {
    return 0
  }
  return value
}

export const debtCreateSchema = z.object({
  description: z.string().trim().min(1).max(500),
  installments: z.coerce.number().int().positive().max(600),
  totalamount: finitePositive,
  startdate: z.string().trim().min(1).max(32),
  interest: z.any().transform((value, ctx) => {
    const parsed = finiteNonNegative.max(1000).safeParse(normalizeDebtInterest(value))
    if (!parsed.success) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Validation failed' })
      return z.NEVER
    }
    return parsed.data
  }),
  paydate: z.string().trim().max(32).optional().nullable(),
})

export const categoryTypeSchema = z.enum(['expense', 'income'])

export const categoryColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid color')

export const categoryNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .refine((value) => !/[<>]/.test(value), { message: 'Invalid name' })

export const categoryCreateSchema = z.object({
  name: categoryNameSchema,
  color: categoryColorSchema,
  type: categoryTypeSchema.default('expense'),
})

export const categoryUpdateSchema = z.object({
  name: categoryNameSchema,
  color: categoryColorSchema,
  type: categoryTypeSchema,
})

export function parseOrThrow<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    const first = result.error.issues[0]
    throw new Error(first?.message ? `Validation failed: ${first.message}` : 'Validation failed')
  }
  return result.data
}
