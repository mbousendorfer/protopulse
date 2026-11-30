import { expect, test } from 'vitest'
import { reducer } from '../../app/reducer'
import { initialState, type State } from '../../app/state'
import { leaderboard, missingFrom, participation } from '../../data/advocacy'
import { toFile } from './slice'

const beat = (s: State) => reducer(s, { type: 'core/heartbeat' })
const list = (s: State, id: string) => s.strategy.lists.find(l => l.id === id)!
const confirmNina = (s: State) => reducer(s, { type: 'strategy/adv/confirm', id: 'adv-nina' })

test('seed: 40 advocates, 25 internal and 15 external; every confirmed one already sits in the lists of their team', () => {
  const s = initialState()
  expect(s.strategy.advocates).toHaveLength(40)
  expect(s.strategy.advocates.filter(a => a.type === 'internal')).toHaveLength(25)
  expect(missingFrom(s.strategy.lists, s.strategy.advocates)).toHaveLength(0)
  expect(toFile(s)).toHaveLength(0)
})

test('at Act, a confirmed advocate is filed in the lists of their team; Undo takes it back and Sage leaves it', () => {
  let s = beat(confirmNina(initialState()))
  expect(list(s, 'l-team').members).toContain('adv-nina')
  const line = s.log.find(l => l.sage?.filed?.length)!
  expect(line.undoUntil).toBeGreaterThan(line.at)
  s = beat(reducer(s, { type: 'core/undo', id: line.id }))
  expect(list(s, 'l-team').members).not.toContain('adv-nina')
})

test('at Draft, Sage asks on the Desk; approving files them', () => {
  let s = reducer(initialState(), { type: 'core/autonomy', agent: 'sage', action: 'sage-lists', level: 'draft' })
  s = beat(confirmNina(s))
  const h = s.handoffs.find(x => x.action === 'sage-lists')!
  expect(h.kind).toBe('approval')
  expect(list(s, 'l-team').members).not.toContain('adv-nina')
  s = beat(reducer(s, { type: 'core/resolve', id: h.id, decision: { kind: 'approve' } }))
  expect(list(s, 'l-team').members).toContain('adv-nina')
  expect(s.handoffs.some(x => x.action === 'sage-lists')).toBe(false)
})

test('someone Sam takes out of a list stays out', () => {
  let s = reducer(initialState(), { type: 'strategy/adv/removeFrom', ids: ['adv-lea'], list: 'l-workshop' })
  s = beat(s)
  expect(list(s, 'l-workshop').members).not.toContain('adv-lea')
  expect(list(s, 'l-workshop').out).toContain('adv-lea')
})

test('Sam’s bulk changes are undoable: transfer, delete, new list', () => {
  const s0 = initialState()
  let s = reducer(s0, { type: 'strategy/adv/edit', ids: ['adv-olivia', 'adv-lina'], kind: 'internal' })
  expect(s.strategy.advocates.find(a => a.id === 'adv-olivia')!.type).toBe('internal')
  s = reducer(s, { type: 'core/undo', id: s.log[0].id })
  expect(s.strategy.advocates.find(a => a.id === 'adv-olivia')!.type).toBe('external')
  s = reducer(s, { type: 'strategy/adv/delete', ids: ['adv-tom'] })
  expect(s.strategy.advocates).toHaveLength(39)
  expect(list(s, 'l-workshop').members).not.toContain('adv-tom')
  s = reducer(s, { type: 'core/undo', id: s.log[0].id })
  expect(list(s, 'l-workshop').members).toContain('adv-tom')
  s = reducer(s, { type: 'strategy/adv/listAdd', name: 'German speakers', ids: ['adv-anna', 'adv-jonas'] })
  expect(s.strategy.lists.at(-1)!.members).toEqual(['adv-anna', 'adv-jonas'])
  expect(reducer(s, { type: 'strategy/adv/listAdd', name: 'german speakers' })).toBe(s)
})

test('leaderboard ranks by share of campaigns shared, then shares', () => {
  const top = leaderboard(initialState().strategy.advocates)
  expect(participation(top[0])).toBe(100)
  expect(top.every(a => a.stats.received > 0)).toBe(true)
  for (let i = 1; i < top.length; i++) expect(participation(top[i - 1])).toBeGreaterThanOrEqual(participation(top[i]))
})
