import { expect, test } from 'vitest'
import { reducer } from '../../app/reducer'
import { initialState } from '../../app/state'
import { passes } from './labels'

const withClaire = () => reducer(initialState(), { type: 'publishing/bulk', ids: ['p-18'], op: 'claire' })
const post = (s: ReturnType<typeof initialState>, id: string) => s.publishing.posts.find(p => p.id === id)!

test('Approve anyway: scheduled, Claire told, her card gone; Undo puts it back with her', () => {
  const s0 = withClaire()
  const card = post(s0, 'p-18').approval!.card!
  let s = reducer(s0, { type: 'publishing/force', id: 'p-18', verdict: 'approve' })
  expect(post(s, 'p-18')).toMatchObject({ status: 'scheduled', approval: { state: 'approved', forced: true } })
  expect(post(s, 'p-18').comments!.at(-1)!.text).toMatch(/without waiting for you, Claire/)
  expect(s.handoffs.some(h => h.id === card)).toBe(false)
  s = reducer(s, { type: 'core/undo', id: s.log[0].id })
  expect(post(s, 'p-18').status).toBe('unapproved')
  expect(s.handoffs.some(h => h.id === card)).toBe(true)
})

test('Reject in her place: back to drafts, found by Filters › Status › Rejected', () => {
  const s = reducer(withClaire(), { type: 'publishing/force', id: 'p-18', verdict: 'reject', reason: 'Off brand' })
  expect(post(s, 'p-18')).toMatchObject({ status: 'draft', note: 'Rejected by you: off brand.' })
  expect(passes(post(s, 'p-18'), { status: ['rejected'] })).toBe(true)
  expect(passes(post(s, 'p-19'), { status: ['rejected'] })).toBe(false)
})

test('only a post with Claire can be forced', () => {
  const s = initialState()
  expect(reducer(s, { type: 'publishing/force', id: 'p-18', verdict: 'approve' }).publishing).toBe(s.publishing)
})
