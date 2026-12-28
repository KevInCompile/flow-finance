export const ACCOUNT_TYPES = ['main', 'savings', 'investment', 'otra'] as const

export type AccountType = (typeof ACCOUNT_TYPES)[number]

export type AccountFormValues = {
  name: string
  value: string
  type: string
}

const SAFE_AMOUNT = /^\d+(\.\d+)?$/

function stripAmountNoise(raw: string): string {
  return raw.trim().replace(/\s/g, '').replace(/\$/g, '')
}

function isUnsafeAmountToken(value: string): boolean {
  return /[eExX_]/.test(value) || /^0[xX]/.test(value)
}

function isThousandsGrouped(parts: string[]): boolean {
  return parts.length >= 2 && parts.slice(1).every((part) => part.length === 3 && /^\d+$/.test(part))
}

export function normalizeAccountAmount(raw: string): string {
  const trimmed = stripAmountNoise(raw)
  if (!trimmed) return ''
  if (isUnsafeAmountToken(trimmed)) return ''

  const hasComma = trimmed.includes(',')
  const hasDot = trimmed.includes('.')

  if (hasComma && hasDot) {
    if (trimmed.lastIndexOf(',') > trimmed.lastIndexOf('.')) {
      return trimmed.replace(/\./g, '').replace(',', '.')
    }
    return trimmed.replace(/,/g, '')
  }

  if (hasComma) {
    const parts = trimmed.split(',')
    if (!parts.every((part) => /^\d+$/.test(part))) return ''
    if (parts.length === 2 && parts[1].length !== 3) {
      return `${parts[0]}.${parts[1]}`
    }
    if (isThousandsGrouped(parts)) {
      return parts.join('')
    }
    return ''
  }

  if (hasDot) {
    const parts = trimmed.split('.')
    if (!parts.every((part) => /^\d+$/.test(part))) return ''
    if (parts.length === 2 && parts[1].length !== 3) {
      return trimmed
    }
    if (isThousandsGrouped(parts)) {
      return parts.join('')
    }
    return ''
  }

  return /^\d+$/.test(trimmed) ? trimmed : ''
}

export function validateAccountForm(values: AccountFormValues):
  | { ok: true; data: { name: string; value: string; type: AccountType | '' } }
  | { ok: false; error: string } {
  const name = values.name.trim()
  if (!name) {
    return { ok: false, error: 'El nombre de la cuenta es obligatorio' }
  }
  if (name.length > 50) {
    return { ok: false, error: 'El nombre no puede superar 50 caracteres' }
  }

  const cleaned = stripAmountNoise(values.value)
  if (!cleaned) {
    return { ok: false, error: 'El monto es obligatorio' }
  }
  if (isUnsafeAmountToken(cleaned)) {
    return { ok: false, error: 'Ingresa un monto válido' }
  }

  const normalizedValue = normalizeAccountAmount(values.value)
  if (!normalizedValue || !SAFE_AMOUNT.test(normalizedValue)) {
    return { ok: false, error: 'Ingresa un monto válido' }
  }

  const amount = Number(normalizedValue)
  if (!Number.isFinite(amount) || amount < 0) {
    return { ok: false, error: 'Ingresa un monto válido' }
  }

  const type = values.type.trim()
  if (type && !ACCOUNT_TYPES.includes(type as AccountType)) {
    return { ok: false, error: 'Selecciona un tipo de cuenta válido' }
  }

  return {
    ok: true,
    data: {
      name,
      value: String(amount),
      type: (type as AccountType) || '',
    },
  }
}

export function buildAccountFormData(data: {
  name: string
  value: string
  type: string
}): FormData {
  const formData = new FormData()
  formData.set('name', data.name)
  formData.set('value', data.value)
  if (data.type) formData.set('type', data.type)
  return formData
}
