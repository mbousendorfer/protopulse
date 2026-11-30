import { describe, expect, it } from 'vitest'
import { initialState } from '../../app/state'
import { reducer } from '../../app/reducer'
import { pushLog } from '../../app/core'
import { teamRows } from './team'
import { DEFAULT_SECTIONS, enrich, parseEdits, writeStudio } from './studio'

describe('Team performance', () => {
  it('counts posts, replies, things done alone and Sam’s decisions from the state, Sam first', () => {
    const s0 = initialState()
    const rows = teamRows(s0, { days: 30, networks: [] })
    expect(rows[0].who).toBe('sam')
    expect(rows.find(r => r.who === 'atlas')!.posts).toBeGreaterThan(0)
    expect(rows.find(r => r.who === 'nova')!.replies).toBeGreaterThan(0)
    // An agent acting alone adds to its row; Sam's call adds to Sam's decisions.
    const nova = rows.find(r => r.who === 'nova')!.alone, sam = rows[0].decisions
    let s = pushLog(s0, { agent: 'nova', text: 'Hid a spam comment', status: 'done' })
    s = pushLog(s, { agent: 'iris', text: 'Shared it', status: 'approved', reason: 'Your call from Insights' })
    const after = teamRows(s, { days: 30, networks: [] })
    expect(after.find(r => r.who === 'nova')!.alone).toBe(nova + 1)
    expect(after[0].decisions).toBe(sam + 1)
  })

  it('“a team report” and “add the team” give a Team section, written with the same numbers as its table', () => {
    const s = initialState()
    const recipe = enrich(s, 'a monthly team report', { days: 30, networks: [], audience: 'sam', sections: DEFAULT_SECTIONS })
    expect(recipe.sections[0]).toBe('team')
    const r = writeStudio(s, recipe, 'r1', 0)
    const sam = teamRows(s, recipe)[0]
    expect(JSON.stringify(r.sections[0].paras)).toContain(`${sam.decisions} decisions`)
    expect(r.sections[0].chart).toBe('team')
    const plain = reducer(s, { type: 'insights/studio', id: 'r2', recipe: { days: 7, networks: [], audience: 'sam', sections: DEFAULT_SECTIONS }, via: 'test' }).insights.reports[0]
    expect(parseEdits('add the team', plain).ops).toEqual([{ op: 'add', kind: 'team' }])
  })
})
