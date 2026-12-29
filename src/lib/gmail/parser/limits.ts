export const MAX_RAW_BODY_CHARS = 200_000
export const MAX_PLAIN_BODY_CHARS = 28_000
export const MAX_HEADER_CHARS = 500
export const MAX_FIELD_CHARS = 300

export function collapseSpaces(value: string): string {
  let out = ''
  let prevSpace = false
  for (let i = 0; i < value.length; i++) {
    const ch = value[i]
    const isSpace = ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f'
    if (isSpace) {
      if (!prevSpace) out += ' '
      prevSpace = true
    } else {
      out += ch
      prevSpace = false
    }
  }
  return out.trim()
}

export function clipHeader(value: string): string {
  return collapseSpaces(String(value || '')).slice(0, MAX_HEADER_CHARS)
}

export function clipRawBody(value: string): string {
  return String(value || '').slice(0, MAX_RAW_BODY_CHARS)
}

export function clipPlainBody(value: string): string {
  return String(value || '').slice(0, MAX_PLAIN_BODY_CHARS)
}
