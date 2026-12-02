import { describe, expect, it } from 'vitest'
import { initialState, type State } from '../../app/state'
import { reducer } from '../../app/reducer'
import { anomalyList } from '../insights/slice'
import { boostBudget, wasting } from './slice'
import { mergeSaved } from '../../app/store'

const g1 = (s: State) => s.agents.find(a => a.id === 'vega')!.guardrails.find(g => g.id === 'g1')!.value
const storm = (s: State) => anomalyList(s).find(a => a.id === 'an-storm')!
const boostCard = (s: State) => reducer(s, { type: 'core/resolve', id: 'h-boost', decision: { kind: 'option', option: 'Boost €150 for 5 days', index: 0 } })

describe('Vega boost budget', () => {
  it('reads the cap from the guardrail and the spend from the boosts', () => {
    expect(boostBudget(initialState())).toEqual({ cap: 1500, used: 580, left: 920 })
  })

  it('a boost decided on the Desk is spent, shown, and given back by Undo', () => {
    const s = boostCard(initialState())
    expect(boostBudget(s).used).toBe(730)
    expect(g1(s)).toBe('€730 of €1,500 used')
    expect(storm(s).open).toBe(false)
    const back = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect(boostBudget(back).used).toBe(580)
    expect(g1(back)).toBe('€580 of €1,500 used')
  })

  it('refuses a boost over the cap and brings the card back with the reason', () => {
    const tight = reducer(initialState(), { type: 'core/guardrail', agent: 'vega', id: 'g1', value: '€600' })
    const s = boostCard(tight)
    expect(boostBudget(s).used).toBe(580)
    expect(s.handoffs.find(h => h.id === 'h-boost')!.why).toMatch(/^Not boosted: €150 would take this month to €730, over the €600 cap/)
    expect(storm(s).open).toBe(true)
  })

  it('a boost from Insights can be undone too', () => {
    const s = reducer(initialState(), { type: 'insights/anomaly', id: 'an-storm', title: storm(initialState()).title, action: 'Boost €150 for 5 days' })
    expect(boostBudget(s).used).toBe(730)
    const back = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect(boostBudget(back).used).toBe(580)
    expect(storm(back).open).toBe(true)
  })
})

describe('Vega ads', () => {
  const ad = (s: State, id: string) => s.ads.ads.find(a => a.id === id)!

  it('finds the ad over the cost cap, proposes the pause, and Undo resumes it', () => {
    const s0 = initialState()
    expect(wasting(s0).map(a => a.id)).toEqual(['ad-summit'])
    let s = reducer(s0, { type: 'core/fire', eventId: 'ev-ad-waste' })
    const card = s.handoffs.find(h => h.action === 'vega-pause')!
    s = reducer(s, { type: 'core/resolve', id: card.id, decision: { kind: 'approve' } })
    expect(ad(s, 'ad-summit').status).toBe('paused')
    expect(wasting(s)).toEqual([])
    s = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect(ad(s, 'ad-summit').status).toBe('live')
  })

  it('a variant approved runs next to its ad; Undo removes it', () => {
    let s = reducer(initialState(), { type: 'core/fire', eventId: 'ev-ad-variant' })
    const card = s.handoffs.find(h => h.action === 'vega-variant')!
    s = reducer(s, { type: 'core/resolve', id: card.id, decision: { kind: 'approve' } })
    expect(s.ads.ads.some(a => a.id === 'ad-reel-b')).toBe(true)
    s = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect(s.ads.ads.some(a => a.id === 'ad-reel-b')).toBe(false)
  })

  it('a boost asked in ⌘K is spent and refunded by Undo', () => {
    let s = reducer(initialState(), { type: 'ads/boost', post: 'Trail Week reel', amount: 200, days: 3, via: 'test' })
    expect(boostBudget(s).used).toBe(780)
    s = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect(boostBudget(s).used).toBe(580)
  })

  it('a session saved before Vega gets her, and Iris loses the boost action', () => {
    const fresh = initialState()
    const old = { ...fresh, agents: fresh.agents.filter(a => a.id !== 'vega').map(a => a.id !== 'iris' ? a : { ...a, actions: [...a.actions, { ...a.actions[0], id: 'iris-boost' }] }) }
    const s = mergeSaved(JSON.stringify(old), initialState())
    expect(s.agents.map(a => a.id)).toContain('vega')
    expect(s.agents.find(a => a.id === 'iris')!.actions.some(x => x.id === 'iris-boost')).toBe(false)
  })

  it('a budget move shifts both ads and Undo puts both back', () => {
    let s = reducer(initialState(), { type: 'core/fire', eventId: 'ev-ad-realloc' })
    const card = s.handoffs.find(h => h.action === 'vega-realloc')!
    s = reducer(s, { type: 'core/resolve', id: card.id, decision: { kind: 'option', option: 'Move €10 a day', index: 0 } })
    expect([ad(s, 'ad-summit').daily, ad(s, 'ad-tiktok').daily]).toEqual([10, 25])
    s = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect([ad(s, 'ad-summit').daily, ad(s, 'ad-tiktok').daily]).toEqual([20, 15])
  })

  it('spam under an ad: a Vega card on Draft, hidden by Vega on Act', () => {
    let s = reducer(initialState(), { type: 'core/autonomy', agent: 'vega', action: 'vega-moderate', level: 'draft' })
    s = reducer(s, { type: 'core/fire', eventId: 'ev-ad-bots' })
    const card = s.handoffs.find(h => h.action === 'vega-moderate')!
    expect(card.agent).toBe('vega')
    s = reducer(s, { type: 'core/resolve', id: card.id, decision: { kind: 'approve' } })
    expect(s.inbox.convs.filter(c => card.inboxSpam!.includes(c.id)).every(c => c.spam)).toBe(true)
    let a = reducer(initialState(), { type: 'core/autonomy', agent: 'vega', action: 'vega-moderate', level: 'act' })
    a = reducer(a, { type: 'core/fire', eventId: 'ev-ad-bots' })
    expect(a.handoffs.some(h => h.action === 'vega-moderate')).toBe(false)
    expect(a.log[0].agent).toBe('vega')
    expect(a.inbox.convs.filter(c => c.type === 'ad' && c.hiddenBy === 'vega').length).toBe(2)
  })
})
