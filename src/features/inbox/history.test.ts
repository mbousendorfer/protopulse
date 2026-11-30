import { describe, expect, it } from 'vitest'
import { initialState } from '../../app/state'
import { reducer } from '../../app/reducer'
import { now } from '../../app/core'
import { historyOf } from './history'

const conv = (s: ReturnType<typeof initialState>, id: string) => s.inbox.convs.find(c => c.id === id)!

describe('show history', () => {
  it('lists who did what to one conversation, oldest first, with Undo while it lasts', () => {
    let s = reducer(initialState(), { type: 'inbox/bulk', ids: ['c-max'], op: 'label', value: 'Refund' })
    s = reducer(s, { type: 'inbox/bulk', ids: ['c-max', 'c-ana'], op: 'assign', value: 'leo' })
    const h = historyOf(s, conv(s, 'c-max'), now(s))
    expect(h.slice(-2).map(x => [x.by, x.text])).toEqual([['sam', 'Labelled @maxoutside “Refund”'], ['sam', 'Assigned 2 conversations to Léo']])
    expect(h.at(-1)!.undo).toBe(s.log[0].id)
    expect(historyOf(s, conv(s, 'c-thomas'), now(s)).some(x => x.text.includes('Léo'))).toBe(false)
    s = reducer(s, { type: 'core/undo', id: s.log[0].id })
    const after = historyOf(s, conv(s, 'c-max'), now(s)).find(x => x.text === 'Assigned 2 conversations to Léo')!
    expect(after).toMatchObject({ undone: true, undo: undefined })
  })

  it('names a rule and Echo, not Sam', () => {
    let s = reducer(initialState(), { type: 'inbox/ruleAdd', rule: { words: ['parcel'], then: { op: 'label', value: 'Order status' } } })
    s = reducer(s, { type: 'inbox/ingest', mention: { id: 'm1', author: '@kim.t', network: 'x', text: '@fernway where is my parcel?' } })
    expect(historyOf(s, conv(s, 'c-in-m1'), now(s)).map(x => x.by)).toEqual(['echo', 'rule'])
  })
})

describe('show history on a seeded conversation', () => {
  it('shows the Desk card Nova raised on it', () => {
    const s = initialState()
    expect(historyOf(s, conv(s, 'c-max'), now(s))[0]).toMatchObject({ by: 'nova', text: expect.stringMatching(/^Raised it to you/) })
  })
})
