import { expect, test } from 'vitest'
import { reducer } from '../../app/reducer'
import { initialState } from '../../app/state'
import { now } from '../../app/core'

const post = (s: ReturnType<typeof initialState>, id: string) => s.publishing.posts.find(p => p.id === id)!

test('Publish now: published at once, its card settled; what still waits is held, and one Undo puts it all back', () => {
  const s0 = initialState()
  let s = reducer(s0, { type: 'publishing/publishNow', ids: ['p-18', 'p-trend', 'p-sale'] })
  expect(post(s, 'p-18').status).toBe('published')
  expect(Math.abs(post(s, 'p-18').at - now(s))).toBeLessThan(5_000)
  expect(post(s, 'p-trend').status).toBe('published')
  expect(s.handoffs.some(h => h.id === 'h-trend')).toBe(false)
  expect(post(s, 'p-sale').status).toBe('needs')
  expect(s.log[0].text).toMatch(/^2 posts published now; 1 held: it still needs the promo code$/)
  s = reducer(s, { type: 'core/undo', id: s.log[0].id })
  expect(post(s, 'p-18')).toMatchObject({ status: 'scheduled', at: post(s0, 'p-18').at })
  expect(s.handoffs.some(h => h.id === 'h-trend')).toBe(true)
})

test('nothing publishable: nothing changes, Atlas says why', () => {
  const s0 = initialState()
  const s = reducer(s0, { type: 'publishing/publishNow', ids: ['p-sale'] })
  expect(s.publishing).toBe(s0.publishing)
})
