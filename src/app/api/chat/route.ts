import { NextResponse } from 'next/server'
import { authMiddleware } from '../middleware/auth'
import { completeText } from '@/lib/ai/complete'
import { getAiSettings } from '@/lib/ai/settings'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'

type CategoryTotal = { name: string; total: number }
type LargeExpense = { description: string; category: string; value: number }

export const POST = authMiddleware(async (request, session) => {
  const limited = checkRateLimit({
    key: `ai:${session.user.id}`,
    ...RATE_LIMITS.ai,
  })
  if (limited) return limited

  const settings = await getAiSettings(session.user.id)
  if (!settings) {
    return NextResponse.json(
      { error: 'missing_key', message: 'Configura una API key para pedir el consejo.' },
      { status: 409 },
    )
  }

  const body = await request.json().catch(() => null)
  const currency = String(body?.currency ?? 'COP').slice(0, 8)
  const month = String(body?.month ?? '').slice(0, 40)
  const isCustomPeriod = Boolean(body?.isCustomPeriod)
  const incomeTotal = Number(body?.incomeTotal)
  const expenseTotal = Number(body?.expenseTotal)
  const byCategory = sanitizeCategories(body?.byCategory)
  const largest = sanitizeLargest(body?.largest)

  if (!Number.isFinite(incomeTotal) || !Number.isFinite(expenseTotal)) {
    return NextResponse.json(
      { error: isCustomPeriod ? 'Faltan los totales del periodo' : 'Faltan los totales del mes' },
      { status: 400 },
    )
  }
  if (incomeTotal === 0 && expenseTotal === 0) {
    return NextResponse.json(
      {
        error: isCustomPeriod
          ? 'Este periodo todavía no tiene movimientos'
          : 'No hay movimientos este mes',
      },
      { status: 400 },
    )
  }

  const scope = isCustomPeriod ? 'periodo' : 'mes'
  const prompt = [
    isCustomPeriod ? `Periodo: ${month}` : `Mes: ${month}`,
    `Moneda: ${currency}`,
    `Ingresos del ${scope}: ${incomeTotal}`,
    `Gastos del ${scope}: ${expenseTotal}`,
    `Saldo del ${scope} (ingresos menos gastos): ${incomeTotal - expenseTotal}`,
    `Gastos por categoría: ${JSON.stringify(byCategory)}`,
    `Gastos más grandes: ${JSON.stringify(largest)}`,
  ].join('\n')

  try {
    const text = await completeText({
      provider: settings.provider,
      model: settings.model,
      apiKey: settings.apiKey,
      baseURL: settings.baseUrl,
      system:
        'Eres un asesor financiero directo y breve. Respondes en español, en Markdown, sin saludos largos. Usas solo los números que te pasan. Estructura la respuesta en tres partes: qué está pasando, qué gasto se ve fuera de lugar, y una acción concreta para esta semana. No inventes cifras ni productos financieros.',
      prompt,
    })
    return NextResponse.json({ message: text })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo generar el consejo'
    return NextResponse.json({ error: message }, { status: 502 })
  }
})

function sanitizeCategories(value: unknown): CategoryTotal[] {
  if (!Array.isArray(value)) return []
  return value.slice(0, 20).flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const name = String((item as CategoryTotal).name ?? '').slice(0, 60)
    const total = Number((item as CategoryTotal).total)
    if (!name || !Number.isFinite(total)) return []
    return [{ name, total }]
  })
}

function sanitizeLargest(value: unknown): LargeExpense[] {
  if (!Array.isArray(value)) return []
  return value.slice(0, 8).flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const row = item as LargeExpense
    const valueNumber = Number(row.value)
    if (!Number.isFinite(valueNumber)) return []
    return [{
      description: String(row.description ?? '').slice(0, 80),
      category: String(row.category ?? '').slice(0, 60),
      value: valueNumber,
    }]
  })
}
