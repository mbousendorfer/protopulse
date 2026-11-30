import { describe, expect, it } from 'vitest'
import { initialState } from '../../app/state'
import { reducer } from '../../app/reducer'
import { accountsOf } from './accounts'
import { bellItems } from './bell'
import { now } from '../../app/core'
import { RECONNECT, TOKEN_EVENT } from './token'

const fired = () => reducer(initialState(), { type: 'core/fire', eventId: TOKEN_EVENT })
const card = (s: ReturnType<typeof fired>) => s.handoffs.find(h => h.ref === 'token:li')

describe('token expiry', () => {
  it('Atlas raises one card and one bell line', () => {
    const s = fired()
    expect(card(s)!.title).toMatch(/LinkedIn access expires/)
    expect(bellItems(s, now(s)).some(i => i.kind === 'access')).toBe(true)
    expect(reducer(s, { type: 'core/fire', eventId: TOKEN_EVENT }).handoffs.filter(h => h.ref === 'token:li')).toHaveLength(1)
  })
  it('Reconnect from the Desk renews the account', () => {
    let s = fired()
    s = reducer(s, { type: 'core/resolve', id: card(s)!.id, decision: { kind: 'option', option: RECONNECT, index: 0 } })
    expect(accountsOf(s).find(a => a.id === 'li')!.state).toBe('ok')
    expect(s.log[0].text).toMatch(/Reconnect LinkedIn/)
    expect(s.handoffs.some(h => h.ref === 'token:li')).toBe(false)
    s = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect(accountsOf(s).find(a => a.id === 'li')!.state).toBe('expiring')
    expect(s.handoffs.some(h => h.ref === 'token:li')).toBe(true)
  })
  it('Reconnect from Settings settles the card', () => {
    let s = fired()
    s = reducer(s, { type: 'admin/account', id: 'li', patch: { state: 'ok', syncedAt: now(s) } })
    expect(card(s)).toBeUndefined()
  })
})
