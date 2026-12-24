import { NextResponse } from 'next/server'
import { isAuthFailure, requireIngestAuth } from './auth'
import { getIntegrationMetadata } from './services/transactions'
import { handleError } from '../utils/handleError'

/**
 * GET /api/integrations
 * Metadata for bank/email automation: accounts, categories, and recent transactions.
 * Auth: Authorization: Bearer <INGEST_TOKEN>
 */
export async function GET(request: Request) {
  try {
    const auth = await requireIngestAuth(request)
    if (isAuthFailure(auth)) return auth.response

    const { searchParams } = new URL(request.url)
    const recentLimit = searchParams.get('recentLimit')
    const metadata = await getIntegrationMetadata(auth.userId, recentLimit ? Number(recentLimit) : 20)

    return NextResponse.json(metadata, { status: 200 })
  } catch (error) {
    return handleError(error)
  }
}
