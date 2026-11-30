import { describe, expect, it } from 'vitest'
import { syncPile } from './parts'

describe('syncPile', () => {
  it('keeps skips, sends an undone id to the front and a new one to the back', () => {
    const seen = new Set(['a', 'b', 'c'])
    // b was skipped (pile b·c·a → c·a·b), then a was sent.
    expect(syncPile(['c', 'a', 'b'], ['b', 'c'], seen)).toEqual(['c', 'b'])
    // a comes back (Undo) and d arrives.
    expect(syncPile(['c', 'b'], ['a', 'b', 'c', 'd'], seen)).toEqual(['a', 'c', 'b', 'd'])
  })
})
