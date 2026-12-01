import { expect, test, vi } from 'vitest'
import { reducer } from '../../app/reducer'
import { initialState, type State } from '../../app/state'
import { MIN } from '../../app/time'
import { now } from '../../app/core'
import { parse } from '../../data/command'
import { intentDef } from '../../app/agents-registry'

const later = (s: State, min: number) => reducer({ ...s, clock: { ...s.clock, base: s.clock.base + min * MIN } }, { type: 'core/heartbeat' })
const kitOfPost = (s: State, id: string) => s.strategy.kits.find(k => k.postId === id)

test('Share with advocates on a scheduled post: the kit is approved now, the emails leave when the post is published', () => {
  const s0 = initialState()
  const p = s0.publishing.posts.filter(x => x.status === 'scheduled' && x.at > now(s0) + 60 * MIN).sort((a, b) => a.at - b.at)[0]
  let s = reducer(s0, { type: 'strategy/adv/fromPost', postId: p.id })
  const k = kitOfPost(s, p.id)!
  expect(k.status).toBe('draft')
  expect(reducer(s, { type: 'strategy/adv/fromPost', postId: p.id }).strategy.kits.length).toBe(s.strategy.kits.length)
  s = reducer(s, { type: 'strategy/adv/start', id: k.id })
  expect(kitOfPost(s, p.id)!.sendAt).toBe(p.at)
  s = later(s, 11)
  expect(kitOfPost(s, p.id)!.sent).toBeUndefined()
  s = later(s, (p.at - now(s)) / MIN + 1)
  expect(kitOfPost(s, p.id)!.sent).toBeDefined()
})

test('a published post: the usual 10 minutes', () => {
  vi.spyOn(Date, 'now').mockReturnValue(Date.now()) // the reducer reads the real clock: freeze it so CI's slower run can't cross a millisecond
  const s0 = initialState()
  const p = s0.publishing.posts.find(x => x.status === 'published')!
  let s = reducer(s0, { type: 'strategy/adv/fromPost', postId: p.id })
  s = reducer(s, { type: 'strategy/adv/start', id: kitOfPost(s, p.id)!.id })
  expect(kitOfPost(s, p.id)!.sendAt).toBe(now(s) + 10 * MIN)
  vi.restoreAllMocks()
})

test('“Share the Lac Blanc reel with advocates” finds Atlas’s post', () => {
  const s = initialState()
  const i = parse('Share the Lac Blanc reel with our advocates').intent
  expect(i.kind).toBe('kit')
  const a = intentDef('kit')!.chat(i as never, { s } as never)
  const after = a.effects.reduce((x, f) => f(x), s)
  expect(after.strategy.kits.some(k => k.postId)).toBe(true)
})

test('the kit is named after the post, without handles', () => {
  const s = reducer(initialState(), { type: 'strategy/adv/fromPost', postId: 'p-25' })
  expect(kitOfPost(s, 'p-25')!.name).toBe('Sunrise at Lac Blanc kit')
})
