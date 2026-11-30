import { describe, expect, it } from 'vitest'
import { initialState } from '../../app/state'
import { reducer } from '../../app/reducer'
import { fires, ruleTip, signals, tickRuleTip } from './engine'

describe('Alert rules per network, and the rule Iris proposes', () => {
  it('a rule narrowed to a network only fires there', () => {
    const s = initialState()
    const tiktok = signals(s).find(x => x.key === 'views:tiktok')!
    const rule = { id: 'r', subject: 'views', condition: 'drops by more than', threshold: 20, unit: '% over 3 posts', to: 'desk' as const, on: true }
    expect(fires(rule, tiktok)).toBe(true)
    expect(fires({ ...rule, network: 'tiktok' }, tiktok)).toBe(true)
    expect(fires({ ...rule, network: 'youtube' }, tiktok)).toBe(false)
  })

  it('two views dips handled: Iris proposes a rule on the Desk; adding it creates the rule, Undo takes it back', () => {
    let s = initialState()
    expect(ruleTip(s)).toBeUndefined()
    s = reducer(s, { type: 'insights/anomalies', ids: ['an-tiktok', 'an-yt'], op: 'handle' })
    const tip = ruleTip(s)!
    expect(tip.subject).toBe('views')
    s = tickRuleTip(s)
    const card = s.handoffs.find(h => h.ref === `rule:${tip.key}`)!
    expect(card.title).toMatch(/own rule/)
    expect(ruleTip(s)).toBeUndefined()
    s = reducer(s, { type: 'core/resolve', id: card.id, decision: { kind: 'option', index: 0, option: 'Add the rule' } })
    const added = s.insights.alerts.find(a => a.network === tip.network && a.subject === 'views')!
    expect(added.threshold).toBe(20)
    const line = s.log.find(l => l.restore?.some(h => h.id === card.id))!
    s = reducer(s, { type: 'core/undo', id: line.id })
    expect(s.insights.alerts.some(a => a.id === added.id)).toBe(false)
  })
})
