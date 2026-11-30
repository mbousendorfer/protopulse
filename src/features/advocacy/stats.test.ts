import { expect, test } from 'vitest'
import { reducer } from '../../app/reducer'
import { initialState, type State } from '../../app/state'
import { DAY, MIN } from '../../app/time'
import { addKit, buildKit } from './campaigns'
import { kitStats, toRemind } from './stats'

const kit = (s: State) => s.strategy.kits.find(k => k.campaignId === 'trail-week')!
const later = (s: State, min: number) => reducer({ ...s, clock: { ...s.clock, base: s.clock.base + min * MIN } }, { type: 'core/heartbeat' })
/** The Trail Week kit, approved and sent. */
function sent(level?: 'draft' | 'suggest') {
  let s = initialState()
  if (level) s = reducer(s, { type: 'core/autonomy', agent: 'sage', action: 'sage-remind', level })
  s = addKit(s, buildKit(s, { about: 'Trail Week', campaignId: 'trail-week' }))
  s = reducer(s, { type: 'strategy/adv/start', id: kit(s).id })
  return later(s, 11)
}

test('results come in with time: opens, clicks, shares and visits; they never go down and count in the advocates’ totals', () => {
  let s = sent()
  expect(kitStats(kit(s)).opened).toBe(0)
  const before = s.strategy.advocates.reduce((n, a) => n + a.stats.visits, 0)
  s = later(s, DAY / MIN)
  const day1 = kitStats(kit(s))
  expect(day1.opened).toBeGreaterThan(0)
  expect(day1.shares).toBeGreaterThan(0)
  s = later(s, DAY / MIN)
  const day2 = kitStats(kit(s))
  expect(day2.visits).toBeGreaterThanOrEqual(day1.visits)
  expect(day2.contacted).toBeGreaterThanOrEqual(day2.opened)
  expect(day2.opened).toBeGreaterThanOrEqual(day2.clicked)
  expect(s.strategy.advocates.reduce((n, a) => n + a.stats.visits, 0) - before).toBe(day2.visits)
})

test('at Act, Sage reminds once, two days after the email, those who haven’t shared', () => {
  let s = later(sent(), 2 * DAY / MIN + 1)
  const k = kit(s)
  expect(k.remindedAt).toBeDefined()
  expect(toRemind(k)).toHaveLength(0)
  expect(k.recipients.filter(r => r.reminded).every(r => !r.shared || r.sharedAt! > r.reminded!)).toBe(true)
  const lines = s.log.filter(l => l.text.startsWith('Reminded')).length
  s = later(s, DAY / MIN)
  expect(s.log.filter(l => l.text.startsWith('Reminded')).length).toBe(lines)
})

test('at Draft, the reminder is a Desk card; approving sends it', () => {
  let s = later(sent('draft'), 2 * DAY / MIN + 1)
  const h = s.handoffs.find(x => x.adv?.remind === kit(s).id)!
  expect(h.kind).toBe('approval')
  expect(kit(s).remindedAt).toBeUndefined()
  s = reducer(s, { type: 'core/resolve', id: h.id, decision: { kind: 'approve' } })
  expect(kit(s).remindedAt).toBeDefined()
})

test('Sam takes someone out of the audience: not counted, never reminded; Undo brings them back', () => {
  let s = sent()
  const id = kit(s).recipients[0].id
  const n = kitStats(kit(s)).contacted
  s = reducer(s, { type: 'strategy/adv/removeFromKit', id: kit(s).id, ids: [id] })
  expect(kitStats(kit(s)).contacted).toBe(n - 1)
  expect(toRemind(kit(s)).some(r => r.id === id)).toBe(false)
  s = reducer(s, { type: 'core/undo', id: s.log[0].id })
  expect(kitStats(kit(s)).contacted).toBe(n)
})

test('the moderator jumps the live kit two days ahead: results in, reminder done', () => {
  const s = reducer(initialState(), { type: 'core/fire', eventId: 'ev-adv-results' })
  const k = kit(s)
  expect(k.sent).toBeDefined()
  expect(kitStats(k).opened).toBeGreaterThan(0)
  expect(k.remindedAt).toBeDefined()
})
