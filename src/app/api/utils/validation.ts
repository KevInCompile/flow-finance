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

function isRealCalendarYmd(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  if (month < 1 || month > 12 || day < 1 || day > 31) return false
  const dt = new Date(Date.UTC(year, month - 1, day))
  return (
    dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day
  )
}

/** Pending movement dates: real calendar day within 5 years past … 1 year future (UTC). */
export function isPendingMovementDateInRange(value: string, now = new Date()): boolean {
  if (!isRealCalendarYmd(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const dateMs = Date.UTC(year, month - 1, day)
  const minMs = Date.UTC(now.getUTCFullYear() - 5, now.getUTCMonth(), now.getUTCDate())
  const maxMs = Date.UTC(now.getUTCFullYear() + 1, now.getUTCMonth(), now.getUTCDate())
  return dateMs >= minMs && dateMs <= maxMs
}

const ymdSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date')
  .refine(isRealCalendarYmd, { message: 'Invalid date' })

const pendingMovementDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date')
  .refine(isPendingMovementDateInRange, { message: 'Invalid date' })

/**
 * Amounts for pending inbox / confirm / ingest after parsing.
 * Aligns with NUMERIC(15,2) on pending_movements / expenses / incomes.
 * Negatives are rejected (min 0.01) — do not use parseColombianAmount's signed return for ingest.
 */
export const PENDING_AMOUNT_MAX = 9_999_999_999_999.99

export const pendingAmountSchema = z
  .number({ invalid_type_error: 'Validation failed' })
  .finite()
  .min(0.01, 'Validation failed: invalid amount')
  .max(PENDING_AMOUNT_MAX, 'Validation failed: invalid amount')
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, {
    message: 'Validation failed: invalid amount',
  })

export const fixedExpenseCreateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .refine((value) => !/[<>]/.test(value), { message: 'Invalid name' }),
    amount: finitePositive,
    amountMode: z.enum(['fixed', 'variable']).default('fixed'),
    frequency: z.enum(['weekly', 'biweekly', 'monthly', 'yearly']).default('monthly'),
    anchorDay: z.coerce.number().int().min(1).max(31),
    anchorMonth: z.coerce.number().int().min(1).max(12).optional().nullable(),
    startDate: ymdSchema,
    endDate: ymdSchema.optional().nullable(),
    autoDebit: z.boolean().default(true),
    remindDaysBefore: z.coerce.number().int().min(0).max(7).optional().default(2),
    accountId: z.coerce.number().int().positive(),
    categoryId: z.coerce.number().int().positive(),
  })
  .superRefine((value, ctx) => {
    if (value.frequency === 'yearly' && (value.anchorMonth == null || value.anchorMonth < 1)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'anchorMonth is required for yearly frequency',
        path: ['anchorMonth'],
      })
    }
    if (value.endDate && value.endDate < value.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'endDate must be on or after startDate',
        path: ['endDate'],
      })
    }
  })

export const fixedExpenseUpdateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .refine((value) => !/[<>]/.test(value), { message: 'Invalid name' })
      .optional(),
    amount: finitePositive.optional(),
    amountMode: z.enum(['fixed', 'variable']).optional(),
    frequency: z.enum(['weekly', 'biweekly', 'monthly', 'yearly']).optional(),
    anchorDay: z.coerce.number().int().min(1).max(31).optional(),
    anchorMonth: z.coerce.number().int().min(1).max(12).nullable().optional(),
    endDate: ymdSchema.nullable().optional(),
    autoDebit: z.boolean().optional(),
    remindDaysBefore: z.coerce.number().int().min(0).max(7).optional(),
    accountId: z.coerce.number().int().positive().optional(),
    categoryId: z.coerce.number().int().positive().optional(),
    status: z.enum(['active', 'paused', 'ended']).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Empty update' })
  .superRefine((value, ctx) => {
    if (value.frequency === 'yearly' && (value.anchorMonth == null || value.anchorMonth < 1)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'anchorMonth is required for yearly frequency',
        path: ['anchorMonth'],
      })
    }
  })

export const fixedExpenseConfirmSchema = z.object({
  amount: finitePositive.optional(),
})

export const pendingMovementUpdateSchema = z
  .object({
    amount: pendingAmountSchema.optional(),
    description: z
      .string()
      .trim()
      .max(100)
      .refine((value) => !/[<>]/.test(value), { message: 'Invalid description' })
      .optional(),
    movementDate: pendingMovementDateSchema.optional(),
    accountId: z.coerce.number().int().positive().nullable().optional(),
    categoryId: z.coerce.number().int().positive().nullable().optional(),
    merchant: z
      .string()
      .trim()
      .max(100)
      .nullable()
      .optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Empty update' })

export const shortcutIngestSchema = z.object({
  // Wallet may send currency symbols, COP, and non-breaking spaces.
  // Parsed amount is validated separately with pendingAmountSchema (negatives → 400).
  amount: z.union([z.string().trim().min(1).max(64), z.number()]),
  merchant: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .refine((value) => !/[<>]/.test(value), { message: 'Invalid merchant' }),
  card: z.string().trim().max(32).optional().nullable(),
  date: pendingMovementDateSchema.optional().nullable(),
})

export const pendingMovementConfirmSchema = z.object({
  amount: pendingAmountSchema.optional(),
  description: z
    .string()
    .trim()
    .max(100)
    .refine((value) => !/[<>]/.test(value), { message: 'Invalid description' })
    .optional(),
  movementDate: pendingMovementDateSchema.optional(),
  accountId: z.coerce.number().int().positive().optional(),
  categoryId: z.coerce.number().int().positive().nullable().optional(),
  merchant: z.string().trim().max(100).nullable().optional(),
  acceptPossibleDuplicate: z.boolean().optional(),
})

export function parseOrThrow<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    const first = result.error.issues[0]
    throw new Error(first?.message ? `Validation failed: ${first.message}` : 'Validation failed')
  }
  return result.data
}
