import { sql } from '@/lib/db'
import { NextResponse } from 'next/server'
import { authMiddleware } from '../../middleware/auth'
import { completeText, extractJson } from '@/lib/ai/complete'
import { getAiSettings } from '@/lib/ai/settings'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'

export const POST = authMiddleware(async (request, session) => {
  const limited = checkRateLimit({
    key: `ai:${session.user.id}`,
    ...RATE_LIMITS.ai,
  })
  if (limited) return limited

  const userId = session.user.id
  const settings = await getAiSettings(userId)
  if (!settings) {
    return NextResponse.json(
      { error: 'missing_key', message: 'Configura una API key para registrar con IA.' },
      { status: 409 },
    )
  }

  const body = await request.json().catch(() => null)
  const text = String(body?.text ?? '').trim()
  const currency = String(body?.currency ?? 'COP').slice(0, 8)
  if (text.length < 3 || text.length > 280) {
    return NextResponse.json({ error: 'Escribe el movimiento en una frase corta' }, { status: 400 })
  }

  const [categoriesResult, accountsResult] = await Promise.all([
    sql`SELECT id, name FROM categories WHERE user_id = ${userId} ORDER BY name LIMIT 40`,
    sql`SELECT id, name FROM accounts WHERE user_id = ${userId} ORDER BY name LIMIT 20`,
  ])

  const categories = categoriesResult.rows.map((row) => ({ id: Number(row.id), name: String(row.name) }))
  const accounts = accountsResult.rows.map((row) => ({ id: Number(row.id), name: String(row.name) }))

  if (!accounts.length) {
    return NextResponse.json({ error: 'Crea una cuenta antes de registrar movimientos' }, { status: 400 })
  }

  const today = new Date().toISOString().slice(0, 10)
  const prompt = [
    `Hoy es ${today}. Moneda: ${currency}.`,
    `Cuentas: ${JSON.stringify(accounts)}`,
    `Categorías: ${JSON.stringify(categories)}`,
    `Frase: ${text}`,
    'Responde solo JSON con kind ("expense" o "income"), amount (número), description (texto corto), categoryId (número de la lista o null) y accountId (número de la lista o null).',
  ].join('\n')

  try {
    const raw = await completeText({
      provider: settings.provider,
      model: settings.model,
      apiKey: settings.apiKey,
      baseURL: settings.baseUrl,
      json: true,
      system:
        'Conviertes una frase en un movimiento de dinero. No inventes cuentas ni categorías: usa solo los id de las listas. Si hay una sola cuenta y la frase no nombra otra, usa esa. Si no hay un monto claro, amount es 0. description máximo 80 caracteres.',
      prompt,
    })
    const parsed = extractJson(raw)
    const draft = normalizeDraft(parsed, categories, accounts)
    return NextResponse.json({ draft })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo interpretar el movimiento'
    return NextResponse.json({ error: message }, { status: 502 })
  }
})

function normalizeDraft(
  parsed: Record<string, unknown>,
  categories: { id: number; name: string }[],
  accounts: { id: number; name: string }[],
) {
  const kind = parsed.kind === 'income' ? 'income' : 'expense'
  const amount = Number(parsed.amount)
  const categoryId = categories.some((item) => item.id === Number(parsed.categoryId))
    ? Number(parsed.categoryId)
    : null
  let accountId = accounts.some((item) => item.id === Number(parsed.accountId))
    ? Number(parsed.accountId)
    : null
  if (!accountId && accounts.length === 1) accountId = accounts[0].id

  return {
    kind,
    amount: Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) / 100 : 0,
    description: String(parsed.description ?? '').trim().slice(0, 80),
    categoryId,
    accountId,
  }
}
