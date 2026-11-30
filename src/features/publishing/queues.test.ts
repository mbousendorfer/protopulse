import { expect, test } from 'vitest'
import { reducer } from '../../app/reducer'
import { initialState, type State } from '../../app/state'
import { now, setAutonomy } from '../../app/core'
import { SCRIPT } from './script'
import { reducePublishing } from './slice'
import { occurrences, upcoming } from './queues'
import { intentDef } from '../../app/agents-registry'

const fire = (s: State) => SCRIPT.find(e => e.id === 'ev-queue')!.run!(s, true)
const qPosts = (s: State) => s.publishing.posts.filter(p => p.queue)

test('a queue has its recurring slots over the next two weeks', () => {
  const s = initialState()
  const tips = s.publishing.queues.find(q => q.id === 'q-tips')!
  const at = occurrences(tips, now(s), now(s) + 14 * 86_400_000)
  expect(at.length).toBe(2)
  expect(at.every(t => new Date(t).getDay() === 2 && new Date(t).getHours() === 8)).toBe(true)
})

test('Draft (default): Atlas drafts each empty slot, To review on the Desk; approving schedules it', () => {
  let s = fire(initialState())
  expect(qPosts(s).length).toBe(4)
  expect(qPosts(s).every(p => p.status === 'needs')).toBe(true)
  expect(new Set(qPosts(s).map(p => p.text)).size).toBe(4)
  const card = s.handoffs.find(h => h.topic === 'Queue')!
  s = reducer(s, { type: 'core/resolve', id: card.id, decision: { kind: 'approve' } })
  expect(s.publishing.posts.find(p => p.id === card.ref)!.status).toBe('scheduled')
  expect(qPosts(fire(s)).length).toBe(4)
})

test('Act: scheduled at once, Undo takes them out', () => {
  let s = fire(setAutonomy(initialState(), 'atlas', 'atlas-fill', 'act'))
  expect(qPosts(s).every(p => p.status === 'scheduled')).toBe(true)
  expect(s.handoffs.some(h => h.topic === 'Queue')).toBe(false)
  s = reducer(s, { type: 'core/undo', id: s.log[0].id })
  expect(qPosts(s).length).toBe(0)
})

test('moving a slot changes the next two weeks', () => {
  let s = initialState()
  s = reducePublishing(s, { type: 'publishing/queueSlot', queue: 'q-tips', index: 0, weekday: 3, time: '12:00' })
  const tips = s.publishing.queues.find(q => q.id === 'q-tips')!
  expect(upcoming(s, tips).every(x => new Date(x.at).getDay() === 4 && new Date(x.at).getHours() === 12)).toBe(true)
})

test('“Fill next week’s Tips slots” fills only next week’s Tuesday tip', () => {
  const s = initialState()
  const def = intentDef('fillQueue')!
  const i = def.parse('fill next week’s tips slots', { raw: '' })!
  const next = def.chat(i, { s, chat: {} as never, route: {} as never }).effects[0](s)
  expect(qPosts(next).length).toBe(1)
  expect(qPosts(next)[0].queue).toBe('q-tips')
  expect(new Date(qPosts(next)[0].at).getDate()).toBe(2)
})

test('a new slot: Atlas fills its next two weeks (Draft: on the Desk); one Undo takes back the slot and the cards', async () => {
  const { reducer } = await import('../../app/reducer')
  const s0 = initialState()
  const q0 = s0.publishing.queues.find(q => q.id === 'q-tips')!
  let s = reducer(s0, { type: 'publishing/queueSlotAdd', queue: 'q-tips', weekday: 3, time: '12:00' })
  expect(s.publishing.queues.find(q => q.id === 'q-tips')!.slots.length).toBe(q0.slots.length + 1)
  const made = s.publishing.posts.filter(p => p.queue === 'q-tips' && new Date(p.at).getDay() === 4)
  expect(made.length).toBeGreaterThan(0)
  expect(s.handoffs.filter(h => made.some(p => p.id === h.ref)).length).toBe(made.length)
  s = reducer(s, { type: 'core/undo', id: s.log[0].id })
  expect(s.publishing.queues.find(q => q.id === 'q-tips')!.slots).toEqual(q0.slots)
  expect(s.publishing.posts.some(p => made.some(m => m.id === p.id))).toBe(false)
  expect(s.handoffs.some(h => made.some(p => p.id === h.ref))).toBe(false)
})

test('removing a slot keeps the posts already on it, out of the queue; the reserve is read from the copy left', async () => {
  const { reducer } = await import('../../app/reducer')
  const { reserveReading } = await import('./queues')
  let s = reducer(initialState(), { type: 'publishing/fillQueue', queue: 'q-tips' })
  const planned = s.publishing.posts.filter(p => p.queue === 'q-tips' && p.at > now(s)).map(p => p.id)
  s = reducer(s, { type: 'publishing/queueSlotRemove', queue: 'q-tips', index: 0 })
  expect(s.publishing.queues.find(q => q.id === 'q-tips')!.slots).toEqual([])
  for (const id of planned) expect(s.publishing.posts.find(p => p.id === id)!.queue).toBeUndefined()
  expect(reserveReading(s, s.publishing.queues.find(q => q.id === 'q-tips')!)).toMatch(/^No slot yet/)
})
