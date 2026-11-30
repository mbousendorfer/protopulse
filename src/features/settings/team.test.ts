import { describe, expect, it } from 'vitest'
import { initialState, type State } from '../../app/state'
import { MIN } from '../../app/time'
import { now } from '../../app/core'
import { approverOf, invitationsOf, JOIN_MIN } from './team'
import { accountsOf } from './accounts'
import { reducer } from '../../app/reducer'

const day1 = (patch: Partial<State['setup']>): State => {
  const s = initialState()
  return { ...s, phase: 'day1', setup: { ...s.setup, startedAt: now(s), ...patch } }
}

describe('approver and invitations', () => {
  it('Claire approves on the seeded workspace', () => {
    expect(approverOf(initialState()).status).toBe('active')
    expect(invitationsOf(initialState())).toEqual([])
  })
  it('on Day 1 no approver unless invited, and she joins a few minutes after the start', () => {
    expect(approverOf(day1({})).status).toBe('none')
    const s = day1({ validator: 'claire@fernway.co', invites: ['leo@fernway.co'] })
    expect(approverOf(s).status).toBe('pending')
    expect(invitationsOf(s).map(i => i.status)).toEqual(['Pending', 'Pending'])
    const later = { ...s, setup: { ...s.setup, startedAt: now(s) - (JOIN_MIN + 1) * MIN } }
    expect(approverOf(later).status).toBe('active')
    expect(invitationsOf(later)[0].status).toBe('Joined')
  })
})

describe('connected accounts', () => {
  it('X is connected on the seed and a reconnect survives in state', () => {
    let s = initialState()
    expect(accountsOf(s).find(a => a.id === 'x')!.state).toBe('ok')
    expect(accountsOf(s).find(a => a.id === 'li')!.state).toBe('expiring')
    s = reducer(s, { type: 'admin/account', id: 'li', patch: { state: 'ok', syncedAt: now(s) } })
    expect(accountsOf(s).find(a => a.id === 'li')).toMatchObject({ state: 'ok', note: undefined })
  })
  it('Day 1 lists every page of the Connect grid, connected or not', () => {
    const s = day1({ connected: ['th', 'ig-repair'] })
    const rows = accountsOf(s)
    expect(rows.find(a => a.id === 'th')!.off).toBe(false)
    expect(rows.find(a => a.id === 'bsky')!.off).toBe(true)
    expect(rows.find(a => a.id === 'ig-repair')!.state).toBe('error')
  })
})

describe('asking Claire', () => {
  it('does nothing while there is no active approver', () => {
    const s = day1({})
    const h = initialState().handoffs[0]
    const withCard = { ...s, handoffs: [h] }
    expect(reducer(withCard, { type: 'core/askClaire', id: h.id }).handoffs[0].lane).toBeUndefined()
    expect(reducer(initialState(), { type: 'core/askClaire', id: h.id }).handoffs.find(x => x.id === h.id)!.lane).toBe('claire')
  })
})

describe('removing a profile', () => {
  it('leaves the list, names what agents stop, and Undo puts it back', async () => {
    const { removedNets, removalImpact } = await import('./accounts')
    let s = initialState()
    const x = accountsOf(s).find(a => a.id === 'x')!
    expect(removalImpact(x)).toMatch(/Nova stops replying on X/)
    s = reducer(s, { type: 'core/do', do: { type: 'admin/remove', id: 'x' }, undo: [{ type: 'admin/remove', id: 'x', undo: true }], agent: 'atlas', text: 'You removed X' })
    expect(accountsOf(s).some(a => a.id === 'x')).toBe(false)
    expect(removedNets(s)).toEqual(['x'])
    s = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect(accountsOf(s).some(a => a.id === 'x')).toBe(true)
    expect(removedNets(s)).toEqual([])
  })
  it('on Day 1 it is no longer connected', () => {
    const s = reducer(day1({ connected: ['th', 'ig'] }), { type: 'admin/remove', id: 'th' })
    expect(s.setup.connected).toEqual(['ig'])
    expect(accountsOf(s).find(a => a.id === 'th')!.off).toBe(true)
  })
})
