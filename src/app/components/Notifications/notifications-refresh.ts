export const BACKGROUND_REFRESH_MIN_INTERVAL_MS = 15_000

export type RefreshOptions = {
  unreadOnly?: boolean
  limit?: number
}

export function shouldSkipBackgroundRefresh(input: {
  foregroundInFlight: boolean
  lastBackgroundAt: number
  now: number
  minIntervalMs?: number
}): boolean {
  if (input.foregroundInFlight) return true
  const min = input.minIntervalMs ?? BACKGROUND_REFRESH_MIN_INTERVAL_MS
  return input.now - input.lastBackgroundAt < min
}

export function shouldApplyBackgroundResult(input: {
  mounted: boolean
  startRequestId: number
  currentRequestId: number
  foregroundInFlight: boolean
}): boolean {
  if (!input.mounted) return false
  if (input.startRequestId !== input.currentRequestId) return false
  if (input.foregroundInFlight) return false
  return true
}
