export const ACCOUNT_TYPES = ['main', 'savings', 'investment', 'otra'] as const

export type AccountType = (typeof ACCOUNT_TYPES)[number]

export type AccountFormValues = {
  name: string
  value: string
  type: string
}

export function normalizeAccountAmount(raw: string): string {
  const trimmed = raw.trim().replace(/\s/g, '').replace(/\$/g, '')
  if (!trimmed) return ''

  const hasComma = trimmed.includes(',')
  const hasDot = trimmed.includes('.')

  let normalized = trimmed
  if (hasComma && hasDot) {
    if (trimmed.lastIndexOf(',') > trimmed.lastIndexOf('.')) {
      normalized = trimmed.replace(/\./g, '').replace(',', '.')
    } else {
      normalized = trimmed.replace(/,/g, '')
    }
  } else if (hasComma) {
    normalized = trimmed.replace(',', '.')
  }

  return normalized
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

  const normalizedValue = normalizeAccountAmount(values.value)
  if (!normalizedValue) {
    return { ok: false, error: 'El monto es obligatorio' }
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
