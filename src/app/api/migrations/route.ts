import { NextResponse } from 'next/server'
import { assertCronAuth } from '@/lib/cron-auth'
import { runPendingMigrations } from './run-migrations'

export async function POST(request: Request) {
  const unauthorized = assertCronAuth(request)
  if (unauthorized) return unauthorized

  try {
    const result = await runPendingMigrations()

    return NextResponse.json(
      {
        message: 'Migrations executed',
        applied: result.applied,
        skipped: result.skipped,
        baselined: result.baselined,
        excluded: result.excluded,
      },
      { status: 200 },
    )
  } catch (error: unknown) {
    console.error('[migrations]', error)
    return NextResponse.json({ error: 'Migration failed' }, { status: 500 })
  }
}
