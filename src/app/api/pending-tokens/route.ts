import { NextResponse } from 'next/server'
import {
  createPersonalApiToken,
  listPersonalApiTokens,
  revokePersonalApiTokens,
} from '@/lib/pending-movements'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'
import { authMiddleware } from '../middleware/auth'
import { handleError } from '../utils/handleError'

const NO_STORE = { 'Cache-Control': 'no-store, private' }

export const GET = authMiddleware(async (_request, session) => {
  const limited = checkRateLimit({
    key: `pending-tokens:${session.user.id}`,
    ...RATE_LIMITS.pendingTokens,
  })
  if (limited) {
    limited.headers.set('Cache-Control', 'no-store, private')
    return limited
  }

  try {
    const tokens = await listPersonalApiTokens(session.user.id)
    return NextResponse.json(
      {
        tokens: tokens.map((token) => ({
          id: token.id,
          name: token.name,
          tokenPrefix: token.tokenPrefix,
          createdAt: token.createdAt,
          lastUsedAt: token.lastUsedAt,
          revokedAt: token.revokedAt,
          active: token.active,
        })),
      },
      { headers: NO_STORE },
    )
  } catch (error) {
    console.error('[pending-tokens] GET failed', error)
    return handleError(error)
  }
})

export const POST = authMiddleware(async (_request, session) => {
  const limited = checkRateLimit({
    key: `pending-tokens:${session.user.id}`,
    ...RATE_LIMITS.pendingTokens,
  })
  if (limited) {
    limited.headers.set('Cache-Control', 'no-store, private')
    return limited
  }

  try {
    const created = await createPersonalApiToken(session.user.id)
    return NextResponse.json(
      {
        token: created.token,
        meta: created.meta,
      },
      { headers: NO_STORE },
    )
  } catch (error) {
    console.error('[pending-tokens] POST failed', error)
    return handleError(error)
  }
})

export const DELETE = authMiddleware(async (_request, session) => {
  const limited = checkRateLimit({
    key: `pending-tokens:${session.user.id}`,
    ...RATE_LIMITS.pendingTokens,
  })
  if (limited) {
    limited.headers.set('Cache-Control', 'no-store, private')
    return limited
  }

  try {
    const revoked = await revokePersonalApiTokens(session.user.id)
    return NextResponse.json({ revoked }, { headers: NO_STORE })
  } catch (error) {
    console.error('[pending-tokens] DELETE failed', error)
    return handleError(error)
  }
})
