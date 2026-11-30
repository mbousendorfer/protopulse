import { expect, test } from 'vitest'
import { reducer } from '../../app/reducer'
import { initialState } from '../../app/state'
import { checkPost } from './checks'
import { duplicateTo } from './slice'
import { passes } from './labels'

const post = (s: ReturnType<typeof initialState>, id: string) => s.publishing.posts.find(p => p.id === id)!

test('bulk Approve schedules only what waits for a yes, settles its card, and Undo puts both back', () => {
  const s0 = initialState()
  let s = reducer(s0, { type: 'publishing/bulk', ids: ['p-sale', 'p-repair', 'p-trend', 'p-d2'], op: 'approve' })
  expect(post(s, 'p-sale').status).toBe('needs')
  expect(post(s, 'p-repair').status).toBe('needs')
  expect(s.handoffs.some(h => h.id === 'h-code') && s.handoffs.some(h => h.id === 'h-visual')).toBe(true)
  expect(post(s, 'p-trend').status).toBe('scheduled')
  expect(post(s, 'p-d2').status).toBe('scheduled')
  expect(s.handoffs.some(h => h.id === 'h-trend')).toBe(false)
  s = reducer(s, { type: 'core/undo', id: s.log[0].id })
  expect(post(s, 'p-trend').status).toBe('needs')
  expect(post(s, 'p-d2').status).toBe('draft')
  expect(s.handoffs.some(h => h.id === 'h-trend')).toBe(true)
})

test('nothing approvable: Approve changes nothing', () => {
  const s0 = initialState()
  expect(reducer(s0, { type: 'publishing/bulk', ids: ['p-sale'], op: 'approve' }).publishing).toBe(s0.publishing)
})

test('a duplicate leaves behind what belonged to the original', () => {
  const p = { ...post(initialState(), 'p-28'), queue: 'q-repair', labels: ['Sunday repair', 'Winter'], format: 'carousel' as const, approval: { state: 'approved' as const, at: 1 }, alone: { why: 'x' }, firstComment: 'Sizes' }
  const c = duplicateTo(p, 'tiktok', 'copy', 1, 'Sunday repair')
  expect(c).toMatchObject({ id: 'copy', network: 'tiktok', status: 'draft', format: 'video', labels: ['Winter'] })
  expect(c.account).toBeUndefined()
  expect(c.queue ?? c.approval ?? c.alone ?? c.firstComment).toBeUndefined()
  // Same network family: Atlas routes repair content to Fernway Repair again, and the carousel stays.
  expect(duplicateTo(p, 'instagram', 'c2', 1).format).toBe('carousel')
})

test('Assign to is kept, filtered on, and undone', () => {
  let s = reducer(initialState(), { type: 'publishing/assign', ids: ['p-18', 'p-19'], to: 'leo' })
  expect(post(s, 'p-18').assignee).toBe('leo')
  expect(passes(post(s, 'p-19'), { assignee: ['leo'] })).toBe(true)
  expect(passes(post(s, 'p-21'), { assignee: ['leo'] })).toBe(false)
  expect(passes(post(s, 'p-21'), { assignee: ['__nobody'] })).toBe(true)
  s = reducer(s, { type: 'core/undo', id: s.log[0].id })
  expect(post(s, 'p-18').assignee).toBeUndefined()
})

test('YouTube takes a video, never a photo', () => {
  const run = (media?: string) => checkPost({ text: 'Short: a strap, one stitch at a time.', network: 'youtube', media, words: [], rules: [] }).filter(c => !c.ok).map(c => c.label)
  expect(run('pack')).toEqual(['YouTube needs a video: a photo can’t go out there'])
  expect(run('clip:clip-repair-unpick')).toEqual([])
  expect(initialState().publishing.posts.filter(p => p.network === 'youtube' && p.status !== 'published' && !p.media?.startsWith('clip:'))).toEqual([])
})
