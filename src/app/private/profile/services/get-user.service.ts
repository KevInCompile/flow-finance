import { normalizePeriodStartDay } from '@/lib/period'

export type UserPreferences = {
  currency: string | null
  periodStartDay: number
}

export async function getUser(): Promise<
  [Error | string | undefined, UserPreferences | undefined]
> {
  try {
    const fetching = await fetch(`/api/get-user`, {
      headers: {
        'Content-Type': 'application/json',
      },
    })
    const response = await fetching.json()
    if (!fetching.ok) return [new Error('Server error'), undefined]
    return [
      undefined,
      {
        currency: response.result ?? null,
        periodStartDay: normalizePeriodStartDay(response.period_start_day),
      },
    ]
  } catch (error) {
    if (error) return [error as Error | string, undefined]
  }
  return ['Unknown error', undefined]
}
