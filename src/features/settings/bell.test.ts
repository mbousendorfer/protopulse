import { describe, expect, it } from 'vitest'
import { initialState } from '../../app/state'
import { reducer } from '../../app/reducer'
import { now, pushLog } from '../../app/core'
import { bellItems, isUnread } from './bell'

describe('the bell', () => {
  it('lists flagged journal lines and urgent cards, never unflagged lines', () => {
    let s = initialState()
    s = pushLog(s, { agent: 'atlas', text: 'LinkedIn access expires in 5 days', status: 'done', bell: 'access' })
    const items = bellItems(s, now(s))
    expect(items[0].text).toMatch(/LinkedIn access/)
    expect(items.some(i => i.kind === 'urgent')).toBe(true)
    expect(items.some(i => i.text.startsWith('Answered @tom.bivouac'))).toBe(false)
  })

  it('Settings › Notifications filters it', () => {
    let s = pushLog(initialState(), { agent: 'atlas', text: 'x', status: 'done', bell: 'access' })
    s = reducer(s, { type: 'admin/bell', kind: 'access', on: false })
    s = reducer(s, { type: 'admin/bell', kind: 'urgent', on: false })
    const items = bellItems(s, now(s))
    expect(items.some(i => i.kind === 'access' || i.kind === 'urgent')).toBe(false)
    expect(bellItems(reducer(s, { type: 'admin/bell', kind: 'competitor', on: true }), now(s)).some(i => i.kind === 'competitor')).toBe(true)
  })

  it('reads one, or all, as read', () => {
    let s = pushLog(initialState(), { agent: 'atlas', text: 'x', status: 'done', bell: 'access' })
    const [first] = bellItems(s, now(s))
    expect(isUnread(s, first)).toBe(true)
    s = reducer(s, { type: 'admin/read', ids: [first.id] })
    expect(isUnread(s, first)).toBe(false)
    s = reducer(s, { type: 'admin/readAll', at: now(s) })
    expect(bellItems(s, now(s)).filter(i => isUnread(s, i))).toEqual([])
  })
})
