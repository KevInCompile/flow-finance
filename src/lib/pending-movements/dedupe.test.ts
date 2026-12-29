import { describe, expect, it } from 'vitest'
import { decideDedupe } from './dedupe'

describe('decideDedupe', () => {
  it('flags exact cross-source merchant matches (never silent-skip)', () => {
    const decision = decideDedupe({
      source: 'gmail',
      merchantKey: 'exito',
      candidates: [
        { id: 1, source: 'shortcut', merchant_key: 'exito', status: 'pending' },
      ],
    })
    expect(decision).toEqual({
      action: 'flag',
      matchId: 1,
      reason: 'exact_cross_source',
    })
  })

  it('flags ambiguous same-day same-amount without matching merchant', () => {
    const decision = decideDedupe({
      source: 'gmail',
      merchantKey: 'rappi',
      candidates: [
        { id: 2, source: 'shortcut', merchant_key: 'exito', status: 'pending' },
      ],
    })
    expect(decision).toEqual({
      action: 'flag',
      matchId: 2,
      reason: 'ambiguous',
    })
  })

  it('flags when merchant is missing on either side', () => {
    const decision = decideDedupe({
      source: 'shortcut',
      merchantKey: null,
      candidates: [
        { id: 3, source: 'gmail', merchant_key: 'exito', status: 'pending' },
      ],
    })
    expect(decision.action).toBe('flag')
  })

  it('creates when there is no cross-source candidate', () => {
    expect(
      decideDedupe({
        source: 'gmail',
        merchantKey: 'exito',
        candidates: [
          { id: 4, source: 'gmail', merchant_key: 'exito', status: 'pending' },
        ],
      }),
    ).toEqual({ action: 'create' })
  })

  it('ignores discarded candidates', () => {
    expect(
      decideDedupe({
        source: 'gmail',
        merchantKey: 'exito',
        candidates: [
          { id: 5, source: 'shortcut', merchant_key: 'exito', status: 'discarded' },
        ],
      }),
    ).toEqual({ action: 'create' })
  })

  it('pairs 1:1 — callers exclude already-claimed match ids from candidates', () => {
    // After one gmail claimed shortcut#1, a second gmail with same key sees empty candidates.
    expect(
      decideDedupe({
        source: 'gmail',
        merchantKey: 'starbucks',
        candidates: [],
      }),
    ).toEqual({ action: 'create' })
  })
})
