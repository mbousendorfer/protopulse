import { expect, test } from 'vitest'
import { reducer } from '../../app/reducer'
import { initialState } from '../../app/state'
import { setAutonomy } from '../../app/core'
import { T } from '../../app/time'
import { SORT_TOPIC, categoryFor, draftState, tickDrafts, unsorted } from './drafts'

const post = (s: ReturnType<typeof initialState>, id: string) => s.publishing.posts.find(p => p.id === id)!

test('Act: Atlas files new drafts by pillar; Undo leaves them uncategorized for good', () => {
  const s0 = initialState()
  expect(unsorted(s0).map(p => p.id)).toEqual(['p-d3'])
  let s = tickDrafts(s0)
  expect(post(s, 'p-d3').category).toBe('Repair & care')
  expect(s.publishing.categories).toContain('Repair & care')
  expect(s.log[0].text).toBe('Filed 1 draft: Repair & care')
  s = reducer(s, { type: 'core/undo', id: s.log[0].id })
  expect(post(s, 'p-d3').category).toBe('')
  expect(unsorted(s)).toEqual([])
  expect(s.publishing.categories).toEqual(['Holiday season'])
})

test('Draft: one card; "Leave them" keeps them out of every category', () => {
  let s = setAutonomy(initialState(), 'atlas', 'atlas-sort', 'draft')
  s = tickDrafts(tickDrafts(s))
  const cards = s.handoffs.filter(h => h.topic === SORT_TOPIC)
  expect(cards.length).toBe(1)
  s = reducer(s, { type: 'core/resolve', id: cards[0].id, decision: { kind: 'option', index: 1, option: 'Leave them uncategorized' } })
  expect(post(s, 'p-d3').category).toBe('')
  expect(tickDrafts(s)).toBe(s)
})

test('a campaign beats the pillar, an existing category is reused', () => {
  const s = initialState()
  expect(categoryFor(s, { ...post(s, 'p-d1'), campaign: 'Trail Week' })).toBe('Trail Week')
  expect(categoryFor(s, { ...post(s, 'p-d1'), campaign: 'holiday season' })).toBe('Holiday season')
})

test('ready, incomplete or past slot', () => {
  const s = initialState()
  expect(draftState(s, post(s, 'p-d2'), T(8, 12)).kind).toBe('ready')
  expect(draftState(s, post(s, 'p-d2'), T(9, 0, 7)).kind).toBe('past')
  expect(draftState(s, { ...post(s, 'p-d1'), media: undefined }, T(8, 12))).toEqual({ kind: 'incomplete', label: 'Needs a visual' })
})

test('move, rename, delete: one Undo each', () => {
  let s = reducer(initialState(), { type: 'publishing/moveDrafts', ids: ['p-d3'], category: 'Hot takes' })
  expect(post(s, 'p-d3').category).toBe('Hot takes')
  s = reducer(s, { type: 'publishing/category', op: 'rename', name: 'Hot takes', to: 'Opinions' })
  expect(post(s, 'p-d3').category).toBe('Opinions')
  s = reducer(s, { type: 'publishing/category', op: 'delete', name: 'Opinions' })
  expect(post(s, 'p-d3').category).toBe('')
  s = reducer(s, { type: 'core/undo', id: s.log[0].id })
  expect(post(s, 'p-d3').category).toBe('Opinions')
  expect(s.publishing.categories).toContain('Opinions')
})
