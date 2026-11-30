import { describe, expect, it } from 'vitest'
import { initialState } from '../../app/state'
import { reducer } from '../../app/reducer'
import { mergeSaved } from '../../app/store'

describe('admin slice', () => {
  it('keeps you, the bell and accounts in state', () => {
    let s = reducer(initialState(), { type: 'admin/me', patch: { tz: 'est' } })
    s = reducer(s, { type: 'admin/bell', kind: 'competitor', on: true })
    s = reducer(s, { type: 'admin/account', id: 'x', patch: { state: 'error' } })
    s = reducer(s, { type: 'admin/read', ids: ['l-1', 'l-1'] })
    expect(s.admin.me).toMatchObject({ name: 'Sam Rivera', tz: 'est' })
    expect(s.admin.bell.competitor).toBe(true)
    expect(s.admin.accounts.x.state).toBe('error')
    expect(s.admin.read).toEqual(['l-1'])
    s = reducer(s, { type: 'admin/readAll', at: 42 })
    expect(s.admin).toMatchObject({ read: [], readUntil: 42 })
  })

  it('an older save without the slice gets its defaults', () => {
    const fresh = initialState()
    const { admin: _, ...old } = fresh
    expect(mergeSaved(JSON.stringify(old), initialState()).admin.bell.urgent).toBe(true)
  })
})
