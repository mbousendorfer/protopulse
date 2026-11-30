import { describe, expect, it } from 'vitest'
import { initialState } from '../../app/state'
import { reducer } from '../../app/reducer'
import { itemsOf, personOf } from './person'

describe('user view', () => {
  it('gathers one person across networks and says who they are', () => {
    let s = reducer(initialState(), { type: 'inbox/private', id: 'c-lea' })
    const c = s.inbox.convs.find(x => x.id === 'c-lea')!
    const items = itemsOf(s, c)
    expect(items.map(x => x.id)).toEqual(expect.arrayContaining(['c-lea', 'c-lea-dm']))
    expect(personOf(s, c)).toMatch(/^Repeat customer, 2 orders \(€175\), 3 items on Instagram, mostly unhappy\. Before this: “/)
    expect(personOf(s, c)).toMatch(/Before this: “/)
    s = initialState()
    const unknown = s.inbox.convs.find(x => x.id === 'c-tag1')!
    expect(personOf(s, unknown)).toBe('No customer record, 1 item on Instagram.')
  })
})
