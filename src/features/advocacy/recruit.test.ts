import { expect, test } from 'vitest'
import { reducer } from '../../app/reducer'
import { initialState, type State } from '../../app/state'
import { DAY, MIN } from '../../app/time'
import { candidatesOf, parseEmails, toResend } from './recruit'

const later = (s: State, min: number) => reducer({ ...s, clock: { ...s.clock, base: s.clock.base + min * MIN } }, { type: 'core/heartbeat' })
const fire = (s: State) => reducer(s, { type: 'core/fire', eventId: 'ev-adv-candidates' })
const card = (s: State) => s.handoffs.find(h => h.adv?.candidates)

test('candidates come from Nova’s thanked fans, Echo’s creators and new team members, never someone already an advocate', () => {
  const s = initialState()
  const cs = candidatesOf(s)
  expect(cs.length).toBeGreaterThan(1)
  expect(cs.some(c => c.from === 'team')).toBe(true)
  expect(cs.some(c => c.from === 'nova' || c.from === 'echo')).toBe(true)
  const known = new Set(s.strategy.advocates.map(a => a.name.toLowerCase()))
  expect(cs.every(c => !known.has(c.name.toLowerCase()))).toBe(true)
})

test('Sage proposes them on a card (inviting is locked to Sam); Invite adds them as pending advocates', () => {
  let s = fire(initialState())
  const h = card(s)!
  expect(h.kind).toBe('decision')
  const n = s.strategy.advocates.length
  s = reducer(s, { type: 'core/resolve', id: h.id, decision: { kind: 'option', index: 0, option: h.options![0].label } })
  const added = s.strategy.advocates.slice(n)
  expect(added.length).toBe(h.adv!.candidates!.length)
  expect(added.every(a => a.invite === 'pending')).toBe(true)
  expect(candidatesOf(s).some(c => h.adv!.candidates!.includes(c.key))).toBe(false)
})

test('“Not now”: Sage doesn’t propose them again', () => {
  let s = fire(initialState())
  const h = card(s)!
  s = reducer(s, { type: 'core/resolve', id: h.id, decision: { kind: 'option', index: 1, option: 'Not now' } })
  expect(candidatesOf(s).some(c => h.adv!.candidates!.includes(c.key))).toBe(false)
  expect(card(fire(s))?.adv?.candidates?.some(k => h.adv!.candidates!.includes(k))).toBeFalsy()
})

test('emails in bulk: @fernway.co are internal; known ones and duplicates are skipped', () => {
  expect(parseEmails('a.b@fernway.co, x@gmail.com x@gmail.com; nope')).toEqual([
    { email: 'a.b@fernway.co', name: 'A B', team: 'office' },
    { email: 'x@gmail.com', name: 'X', team: 'customer' },
  ])
  const s = reducer(initialState(), { type: 'strategy/adv/inviteEmails', text: 'lea@fernway.co, new.person@gmail.com' })
  expect(s.strategy.advocates.filter(a => a.email === 'new.person@gmail.com')).toHaveLength(1)
  expect(s.strategy.advocates.filter(a => a.email === 'lea@fernway.co')).toHaveLength(1)
})

test('at Act, Sage resends an unanswered invitation once, three days later', () => {
  let s = reducer(initialState(), { type: 'strategy/adv/inviteEmails', text: 'new.person@gmail.com' })
  s = later(s, 1)
  const id = s.strategy.advocates.find(a => a.email === 'new.person@gmail.com')!.id
  expect(s.strategy.advocates.find(a => a.id === id)!.resentAt).toBeUndefined()
  s = later(s, 3 * DAY / MIN)
  const at = s.strategy.advocates.find(a => a.id === id)!.resentAt
  expect(at).toBeGreaterThan(0)
  s = later(s, 4 * DAY / MIN)
  expect(s.strategy.advocates.find(a => a.id === id)!.resentAt).toBe(at)
  expect(toResend(s, s.clock.base)).toHaveLength(0)
})
