import { describe, expect, it } from 'vitest'
import { initialState, type State } from '../../app/state'
import { reducer } from '../../app/reducer'
import { parse } from '../../data/command'
import { T } from '../../app/time'
import { DEFAULT_SECTIONS } from './studio'
import { nextRun } from './reports'
import { reportCsv } from './studio'

const recipe = { days: 30, networks: ['instagram' as const], audience: 'claire' as const, sections: DEFAULT_SECTIONS }
const plan = (s: State, extra: Partial<{ to: 'claire' | 'sam' }> = {}) => reducer(s, { type: 'insights/schedule', name: 'Monthly for Claire', recipe, every: 'week', to: 'claire', via: 'test', ...extra })
const toMonday = (s: State) => { for (let i = 0; i < 6; i++) s = reducer(reducer(s, { type: 'core/skipDay' }), { type: 'core/heartbeat' }); return s }
const level = (s: State, lvl: 'suggest' | 'draft' | 'act') => reducer(s, { type: 'core/autonomy', agent: 'iris', action: 'iris-report', level: lvl })
const sent = (s: State) => s.insights.reports.find(r => r.title === 'Monthly for Claire')

describe('Scheduled reports', () => {
  it('“Send it to Claire every Monday” is a schedule, and the next run is Monday 08:00', () => {
    expect(parse('Send it to Claire every Monday').intent).toMatchObject({ kind: 'schedule', every: 'week', to: 'claire' })
    const s = plan(initialState())
    expect(nextRun(s.insights.schedules[0], s.clock.base)).toBe(T(8, 0, 6))
  })

  it('on Draft, Monday’s report waits on the Desk, then goes to Claire', () => {
    let s = toMonday(plan(initialState()))
    const r = sent(s)!
    const card = s.handoffs.find(h => h.ref === r.id && !h.lane)!
    expect(card.title).toMatch(/ready to send to Claire/)
    s = reducer(s, { type: 'core/resolve', id: card.id, decision: { kind: 'approve' } })
    expect(s.handoffs.some(h => h.id === `h-share-${r.id}` && h.lane === 'claire')).toBe(true)
  })

  it('on Act, Iris sends it herself; Undo takes it back', () => {
    let s = toMonday(plan(level(initialState(), 'act')))
    const r = sent(s)!
    expect(s.insights.shared[r.id]).toBeDefined()
    const line = s.log.find(l => l.unshare === r.id)!
    s = reducer(s, { type: 'core/undo', id: line.id })
    expect(s.insights.shared[r.id]).toBeUndefined()
    expect(s.handoffs.some(h => h.id === `h-share-${r.id}`)).toBe(false)
  })

  it('a paused schedule writes nothing, and runs once a day only', () => {
    let s = plan(initialState())
    s = reducer(s, { type: 'insights/schedulePause', id: s.insights.schedules[0].id })
    expect(sent(toMonday(s))).toBeUndefined()
    const on = toMonday(plan(initialState()))
    expect(on.insights.reports.filter(r => r.title === 'Monthly for Claire')).toHaveLength(1)
    expect(reducer(on, { type: 'core/heartbeat' }).insights.reports.filter(r => r.title === 'Monthly for Claire')).toHaveLength(1)
  })

  it('deleting a schedule, an alert rule or a template is undone from the dock', () => {
    let s = plan(initialState())
    const sc = s.insights.schedules[0]
    s = reducer(s, { type: 'insights/scheduleDelete', id: sc.id })
    expect(s.insights.schedules).toHaveLength(0)
    expect(s.notice?.undo).toBe(s.log[0].id)
    s = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect(s.insights.schedules).toEqual([sc])
    const n = s.insights.alerts.length
    s = reducer(s, { type: 'insights/alertDelete', id: 'ia1' })
    expect(s.insights.alerts).toHaveLength(n - 1)
    s = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect(s.insights.alerts.some(a => a.id === 'ia1')).toBe(true)
  })

  it('on Act, Monday’s weekly report goes to Claire with an Undo that takes it back', () => {
    let s = initialState()
    s = reducer(s, { type: 'core/autonomy', agent: 'iris', action: 'iris-report', level: 'act' })
    for (let i = 0; i < 6; i++) s = reducer(reducer(s, { type: 'core/skipDay' }), { type: 'core/heartbeat' })
    const line = s.log.find(l => /Shared the weekly report/.test(l.text))!
    expect(line.undoUntil).toBeDefined()
    expect(s.insights.shared[line.unshare!]).toBeDefined()
    s = reducer(s, { type: 'core/undo', id: line.id })
    expect(s.insights.shared[line.unshare!]).toBeUndefined()
  })

  it('“make it monthly, to me, as a CSV” edits a schedule; Undo puts it back as it was', () => {
    let s = plan(initialState())
    const before = s.insights.schedules[0]
    expect(parse('Make the weekly report monthly and send it to me instead, as a CSV').intent.kind).toBe('scheduleEdit')
    expect(parse('Send it to Claire every Monday').intent.kind).toBe('schedule')
    s = reducer(s, { type: 'insights/scheduleEdit', id: before.id, edit: { every: 'month', to: 'sam', format: 'csv' }, via: 'test' })
    expect(s.insights.schedules[0]).toMatchObject({ every: 'month', to: 'sam', format: 'csv' })
    expect(s.log[0].text).toBe('“Monthly for Claire”: every month, to you, as a CSV')
    s = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect(s.insights.schedules[0]).toEqual(before)
  })

  it('a report’s data as CSV: every cited number with its section and source', () => {
    const s = reducer(initialState(), { type: 'insights/studio', id: 'r1', recipe, via: 'test' })
    const rows = reportCsv(s.insights.reports[0])
    expect(rows[0]).toEqual(['Section', 'Number', 'Source'])
    expect(rows.length).toBeGreaterThan(4)
    expect(rows.every(r => r.length === 3 && r[1] && r[2])).toBe(true)
  })
})
