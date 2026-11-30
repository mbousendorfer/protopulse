import { expect, test } from 'vitest'
import { reducer } from '../../app/reducer'
import { initialState, type State } from '../../app/state'
import { now } from '../../app/core'
import { MIN } from '../../app/time'
import { checkMessage } from '../../data/playbook'
import { addKit, audienceOf, buildKit, kitOf } from './campaigns'
import { strategyNeeds } from '../strategy/slice'

const ready = (s: State = initialState()) => addKit(s, buildKit(s, { about: 'Trail Week', campaignId: 'trail-week' }))
const kit = (s: State) => s.strategy.kits.find(k => k.campaignId === 'trail-week')!
const card = (s: State) => s.handoffs.find(h => h.adv?.kit === kit(s).id)
const later = (s: State, min: number) => reducer({ ...s, clock: { ...s.clock, base: s.clock.base + min * MIN } }, { type: 'core/heartbeat' })

test('Sage prepares the Trail Week kit: guides and customers, copies that pass the Playbook, a Desk card at Draft', () => {
  const s = ready()
  const k = kit(s)
  expect(k.status).toBe('draft')
  expect(k.topic).toBe('Trail stories')
  expect(k.lists).toEqual(['l-guides', 'l-fans'])
  expect(k.copies.length).toBeGreaterThan(1)
  for (const c of k.copies) expect(checkMessage(c.text, s.playbook.banned, s.playbook.preferred, c.network)).toEqual([])
  expect(card(s)?.kind).toBe('approval')
  expect(strategyNeeds(s).kits.map(x => x.id)).toContain(k.id)
})

test('approved on the Desk, the emails leave 10 minutes later; Undo before that takes it back to draft', () => {
  let s = ready()
  s = reducer(s, { type: 'core/resolve', id: card(s)!.id, decision: { kind: 'approve' } })
  expect(kit(s).status).toBe('active')
  expect(kit(s).sent).toBeUndefined()
  const undone = reducer(s, { type: 'core/undo', id: s.log[0].id })
  expect(kit(undone).status).toBe('draft')
  s = later(s, 11)
  const k = kit(s)
  expect(k.sent).toBeDefined()
  expect(k.recipients.length).toBeGreaterThan(5)
  expect(s.strategy.advocates.find(x => x.id === k.recipients[0].id)!.lastContacted).toBe(k.sent)
})

test('guardrail: one advocacy email per advocate a week; pending invitations are left out', () => {
  const s0 = ready()
  const s = later(reducer(s0, { type: 'strategy/adv/start', id: kit(s0).id }), 11)
  const first = kit(s)
  const again = audienceOf(s, { lists: first.lists })
  expect(again.to).toHaveLength(0)
  expect(again.busy.length).toBe(first.recipients.length)
  // A pending advocate Sam put in a list by hand is left out too.
  const withPending = reducer(s, { type: 'strategy/adv/addTo', ids: ['adv-alice'], list: 'l-fans' })
  expect(audienceOf(withPending, { lists: ['l-fans'] }).pending).toEqual(['adv-alice'])
})

test('refusing the card deletes the draft, with an Undo', () => {
  let s = ready()
  const id = kit(s).id
  s = reducer(s, { type: 'core/resolve', id: card(s)!.id, decision: { kind: 'reject' } })
  expect(kitOf(s, id)).toBeUndefined()
  s = reducer(s, { type: 'core/undo', id: s.log.find(l => l.text.startsWith('Deleted the draft'))!.id })
  expect(kitOf(s, id)?.status).toBe('draft')
})

test('at Act, Sage starts the kit itself; an active kit is archived after its end date', () => {
  let s = reducer(initialState(), { type: 'core/autonomy', agent: 'sage', action: 'sage-advocacy', level: 'act' })
  s = ready(s)
  expect(kit(s).status).toBe('active')
  expect(card(s)).toBeUndefined()
  s = later(s, (kit(s).end - now(s)) / MIN + 5)
  expect(kit(s).status).toBe('archived')
})

test('the seeded past kits have results', () => {
  const ks = initialState().strategy.kits
  expect(ks.every(k => k.status === 'archived' && k.recipients.length > 0)).toBe(true)
  expect(ks.some(k => k.recipients.some(r => r.shared?.length && r.visits > 0))).toBe(true)
})
