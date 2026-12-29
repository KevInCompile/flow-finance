import { describe, expect, it } from 'vitest'
import {
  BACKGROUND_REFRESH_MIN_INTERVAL_MS,
  shouldApplyBackgroundResult,
  shouldSkipBackgroundRefresh,
} from './notifications-refresh'

describe('shouldSkipBackgroundRefresh', () => {
  it('skips while a foreground refresh is in flight', () => {
    expect(
      shouldSkipBackgroundRefresh({
        foregroundInFlight: true,
        lastBackgroundAt: 0,
        now: 60_000,
      }),
    ).toBe(true)
  })

  it('enforces a minimum interval between background refreshes', () => {
    const lastBackgroundAt = 10_000
    expect(
      shouldSkipBackgroundRefresh({
        foregroundInFlight: false,
        lastBackgroundAt,
        now: lastBackgroundAt + BACKGROUND_REFRESH_MIN_INTERVAL_MS - 1,
      }),
    ).toBe(true)
    expect(
      shouldSkipBackgroundRefresh({
        foregroundInFlight: false,
        lastBackgroundAt,
        now: lastBackgroundAt + BACKGROUND_REFRESH_MIN_INTERVAL_MS,
      }),
    ).toBe(false)
  })
})

describe('shouldApplyBackgroundResult', () => {
  it('keeps an in-flight foreground refresh from being clobbered', () => {
    expect(
      shouldApplyBackgroundResult({
        mounted: true,
        startRequestId: 1,
        currentRequestId: 2,
        foregroundInFlight: false,
      }),
    ).toBe(false)
    expect(
      shouldApplyBackgroundResult({
        mounted: true,
        startRequestId: 1,
        currentRequestId: 1,
        foregroundInFlight: true,
      }),
    ).toBe(false)
  })

  it('applies only when still mounted and no newer foreground started', () => {
    expect(
      shouldApplyBackgroundResult({
        mounted: true,
        startRequestId: 3,
        currentRequestId: 3,
        foregroundInFlight: false,
      }),
    ).toBe(true)
    expect(
      shouldApplyBackgroundResult({
        mounted: false,
        startRequestId: 3,
        currentRequestId: 3,
        foregroundInFlight: false,
      }),
    ).toBe(false)
  })
})
