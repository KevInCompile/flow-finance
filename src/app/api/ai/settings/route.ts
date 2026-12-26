import { NextResponse } from 'next/server'
import { authMiddleware } from '../../middleware/auth'
import { findProvider } from '@/lib/ai/providers'
import { assertPublicHttps, deleteAiSettings, getAiSettingsPublic, saveAiSettings } from '@/lib/ai/settings'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'

function aiRateLimit(userId: string) {
  return checkRateLimit({
    key: `ai:${userId}`,
    ...RATE_LIMITS.ai,
  })
}

export const GET = authMiddleware(async (_request, session) => {
  const limited = aiRateLimit(session.user.id)
  if (limited) return limited

  try {
    const settings = await getAiSettingsPublic(session.user.id)
    return NextResponse.json(settings)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo leer la configuración'
    return NextResponse.json({ error: message }, { status: 500 })
  }
})

export const PUT = authMiddleware(async (request, session) => {
  const limited = aiRateLimit(session.user.id)
  if (limited) return limited

  const body = await request.json().catch(() => null)
  const provider = findProvider(String(body?.provider ?? ''))
  const model = String(body?.model ?? '').trim()
  const apiKey = typeof body?.apiKey === 'string' ? body.apiKey.trim() : ''

  if (!provider) return NextResponse.json({ error: 'Elige un proveedor' }, { status: 400 })
  if (!model || model.length > 120) {
    return NextResponse.json({ error: 'Escribe el nombre del modelo' }, { status: 400 })
  }
  if (apiKey && (apiKey.length < 8 || apiKey.length > 500)) {
    return NextResponse.json({ error: 'La API key no parece válida' }, { status: 400 })
  }

  let baseUrl: string | null = provider.baseURL || null
  if (provider.id === 'compatible') {
    try {
      baseUrl = await assertPublicHttps(String(body?.baseUrl ?? ''))
    } catch (error) {
      const message = error instanceof Error ? error.message : 'URL inválida'
      return NextResponse.json({ error: message }, { status: 400 })
    }
  }

  try {
    await saveAiSettings({
      userId: session.user.id,
      provider: provider.id,
      model,
      baseUrl,
      apiKey,
    })
    const settings = await getAiSettingsPublic(session.user.id)
    return NextResponse.json(settings)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo guardar'
    return NextResponse.json({ error: message }, { status: 400 })
  }
})

export const DELETE = authMiddleware(async (_request, session) => {
  const limited = aiRateLimit(session.user.id)
  if (limited) return limited

  try {
    await deleteAiSettings(session.user.id)
    return NextResponse.json({ configured: false })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo borrar'
    return NextResponse.json({ error: message }, { status: 500 })
  }
})
