const BOGOTA_OFFSET_MS = -5 * 60 * 60 * 1000

const MONTHS: Record<string, number> = {
  ene: 1,
  enero: 1,
  feb: 2,
  febrero: 2,
  mar: 3,
  marzo: 3,
  abr: 4,
  abril: 4,
  may: 5,
  mayo: 5,
  jun: 6,
  junio: 6,
  jul: 7,
  julio: 7,
  ago: 8,
  agosto: 8,
  sep: 9,
  sept: 9,
  septiembre: 9,
  oct: 10,
  octubre: 10,
  nov: 11,
  noviembre: 11,
  dic: 12,
  diciembre: 12,
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function stripAccents(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function ymd(year: number, month: number, day: number): string | null {
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null
  }
  return `${year}-${pad(month)}-${pad(day)}`
}

/** Calendar date in America/Bogota for an instant. */
export function bogotaDateFromInstant(instant: Date = new Date()): string {
  const shifted = new Date(instant.getTime() + BOGOTA_OFFSET_MS)
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`
}

/**
 * Extract a YYYY-MM-DD date from Colombian bank email text (Bogota calendar).
 * Falls back to `fallbackInstant` interpreted in America/Bogota.
 */
export function extractBogotaDate(text: string, fallbackInstant: Date = new Date()): string {
  const iso = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/)
  if (iso) {
    const parsed = ymd(Number(iso[1]), Number(iso[2]), Number(iso[3]))
    if (parsed) return parsed
  }

  // Davivienda labeled notices: Fecha: 2026/12/28
  const ymdSlash = text.match(/\b(20\d{2})[\/\-.](\d{1,2})[\/\-.](\d{1,2})\b/)
  if (ymdSlash) {
    const parsed = ymd(Number(ymdSlash[1]), Number(ymdSlash[2]), Number(ymdSlash[3]))
    if (parsed) return parsed
  }

  const dmySlash = text.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](20\d{2})\b/)
  if (dmySlash) {
    const parsed = ymd(Number(dmySlash[3]), Number(dmySlash[2]), Number(dmySlash[1]))
    if (parsed) return parsed
  }

  const dmyMonth = text.match(
    /\b(\d{1,2})\s+de\s+([A-Za-záéíóúñ]+)\s+(?:de\s+)?(20\d{2})\b/i,
  )
  if (dmyMonth) {
    const month = MONTHS[stripAccents(dmyMonth[2])]
    if (month) {
      const parsed = ymd(Number(dmyMonth[3]), month, Number(dmyMonth[1]))
      if (parsed) return parsed
    }
  }

  const shortMonth = text.match(/\b(\d{1,2})\s+([A-Za-záéíóúñ]{3,})\s+(20\d{2})\b/i)
  if (shortMonth) {
    const key = stripAccents(shortMonth[2]).slice(0, 3)
    const month = MONTHS[key] || MONTHS[shortMonth[2].toLowerCase()]
    if (month) {
      const parsed = ymd(Number(shortMonth[3]), month, Number(shortMonth[1]))
      if (parsed) return parsed
    }
  }

  return bogotaDateFromInstant(fallbackInstant)
}
