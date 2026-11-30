import { describe, expect, it } from 'vitest'
import { initialState } from '../../app/state'
import { reducer } from '../../app/reducer'
import { parse } from '../../data/command'
import { applyOp, DEFAULT_SECTIONS, enrich, parseEdits, parseManage, parseRecipe, writeStudio } from './studio'
import { calendarIn, calendarRange, fmt, rangeKpis } from './metrics'
import { now } from '../../app/core'
import { roiByNetwork } from './roi'

const ask = (t: string) => ({ ...parseRecipe(t)!, sections: DEFAULT_SECTIONS })

describe('Report Studio, agentic', () => {
  it('reads a request for a report in a sentence, and routes it to Iris in ⌘K and Chat', () => {
    expect(parseRecipe('a monthly report for claire on instagram and tiktok')).toEqual({ days: 30, networks: ['instagram', 'tiktok'], audience: 'claire' })
    expect(parseRecipe('why did the report say tiktok dropped')).toBeUndefined()
    expect(parse('Iris, a monthly report for Claire on Instagram and TikTok').intent.kind).toBe('report')
    expect(parse('Make the report shorter and add the top 3 posts').intent.kind).toBe('reportEdit')
  })

  it('writes the report from the same numbers as Explore', () => {
    const s = initialState()
    const r = writeStudio(s, ask('a monthly report for claire on instagram and tiktok'), 'r1', 0)
    expect(r.sections.map(x => x.kind)).toEqual(DEFAULT_SECTIONS)
    const reach = ['instagram', 'tiktok'].reduce((t, n) => t + rangeKpis({ days: 30, offset: 0 }, n as 'instagram').find(k => k.key === 'reach')!.value, 0)
    expect(r.sections[0].paras[0]).toContainEqual(expect.objectContaining({ n: fmt.k(reach) }))
  })

  it('“make it shorter and add the top 3 posts” becomes edits; Undo puts the report back', () => {
    let s = reducer(initialState(), { type: 'insights/studio', id: 'r1', recipe: { ...ask('a weekly report'), sections: ['summary', 'dips', 'community'] }, via: 'test' })
    const r = s.insights.reports[0]
    const { ops, said } = parseEdits('make it shorter and add the top 3 posts', r)
    expect(said).toEqual(['shortened every section', 'added “Top 3 posts”'])
    s = reducer(s, { type: 'insights/studioEdit', id: 'r1', ops, said: said.join(', ') })
    const after = s.insights.reports[0]
    expect(after.sections.map(x => x.kind)).toEqual(['summary', 'dips', 'community', 'top'])
    expect(after.sections.slice(0, 3).every(x => x.short)).toBe(true)
    s = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect(s.insights.reports[0]).toEqual(r)
  })

  it('moves and removes sections by name', () => {
    const s = initialState()
    const r = writeStudio(s, ask('a weekly report'), 'r1', 0)
    const { ops } = parseEdits('move best times to the top, remove community', r)
    const after = ops.reduce((x, o) => applyOp(s, x, o), r)
    expect(after.sections.map(x => x.kind)).toEqual(['besttime', 'summary', 'top', 'dips'])
  })

  it('a saved template keeps the recipe', () => {
    let s = reducer(initialState(), { type: 'insights/studio', id: 'r1', recipe: ask('a monthly report for claire on instagram'), via: 'test' })
    s = reducer(s, { type: 'insights/template', id: 'r1', name: 'Monthly for Claire' })
    expect(s.insights.templates[0]).toMatchObject({ name: 'Monthly for Claire', recipe: { days: 30, networks: ['instagram'], audience: 'claire' } })
  })

  it('a campaign named in the request brings Sage’s goal and window; a label brings Atlas’s labelled posts', () => {
    const s = initialState()
    const raw = 'a report on trail week for claire'
    expect(parse('Iris, a report on Trail Week for Claire').intent.kind).toBe('report')
    const recipe = enrich(s, raw, ask(raw))
    expect(recipe).toMatchObject({ campaign: 'trail-week', networks: expect.arrayContaining(['tiktok', 'instagram']) })
    const r = writeStudio(s, recipe, 'r1', 0)
    expect(r.title).toMatch(/^Trail Week report/)
    expect(r.sections[0].kind).toBe('campaign')
    expect(r.sections[0].paras[0]).toContainEqual(expect.objectContaining({ n: '154 of 300 challenge sign-ups' }))
    const lab = enrich(s, 'a report on the posts labelled sale', ask('a report on the posts labelled sale'))
    expect(lab.label).toBe('sale')
    expect(writeStudio(s, lab, 'r2', 0).sections[0].paras[0][0]).toMatch(/No published post carries the label “sale”/)
  })

  it('“Instagram only, 30 days” rewrites the whole report; “top posts on TikTok only” rewrites one section; Undo puts it back', () => {
    let s = initialState()
    s = reducer(s, { type: 'insights/studio', id: 'r1', recipe: ask('a weekly report on all networks'), via: 'test' })
    const r = s.insights.reports[0]
    const all = parseEdits('Instagram only, last 30 days', r)
    expect(all.ops).toEqual([{ op: 'scope', kind: undefined, days: 30, networks: ['instagram'] }])
    const whole = applyOp(s, r, all.ops[0])
    expect(whole.recipe).toMatchObject({ days: 30, networks: ['instagram'] })
    expect(whole.title).toMatch(/Monthly report · Instagram/)
    const reach = rangeKpis({ days: 30, offset: 0 }, 'instagram').find(k => k.key === 'reach')!.value
    expect(JSON.stringify(whole.sections[0].paras)).toContain(fmt.k(reach))

    const one = parseEdits('top posts on TikTok only', r)
    expect(one.ops).toEqual([{ op: 'scope', kind: 'top', days: undefined, networks: ['tiktok'] }])
    s = reducer(s, { type: 'insights/studioEdit', id: 'r1', ops: one.ops, said: one.said.join(', ') })
    const top = s.insights.reports[0].sections.find(x => x.kind === 'top')!
    expect(top.scope).toBe('TikTok')
    expect(JSON.stringify(top.paras)).not.toMatch(/on Instagram/)
    expect(s.insights.reports[0].recipe!.days).toBe(7)
    s = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect(s.insights.reports[0].sections.find(x => x.kind === 'top')!.scope).toBeUndefined()

    expect(parseEdits('add the audience', r).ops).toEqual([{ op: 'add', kind: 'audience' }])
    expect(parse('Change the report to LinkedIn only').intent.kind).toBe('reportEdit')
  })

  it('rename, duplicate for LinkedIn and delete a report, each undone', () => {
    let s = reducer(initialState(), { type: 'insights/studio', id: 'r1', recipe: ask('a monthly report on instagram'), via: 'test' })
    expect(parseManage('same report for LinkedIn')).toEqual({ op: 'copy', networks: ['linkedin'] })
    expect(parseManage('Rename it to “Claire’s November”')).toEqual({ op: 'rename', title: 'Claire’s November' })
    expect(parseManage('delete this report')).toEqual({ op: 'delete' })
    expect(parse('Same report for LinkedIn').intent).toMatchObject({ kind: 'reportCopy', networks: ['linkedin'] })

    s = reducer(s, { type: 'insights/reportRename', id: 'r1', title: 'Claire’s November' })
    expect(s.insights.reports[0]).toMatchObject({ title: 'Claire’s November', named: true })
    // A named report keeps its name when Iris rewrites it.
    const one = parseEdits('TikTok only', s.insights.reports[0])
    expect(applyOp(s, s.insights.reports[0], one.ops[0]).title).toBe('Claire’s November')

    s = reducer(s, { type: 'insights/reportCopy', id: 'r1', newId: 'r2', networks: ['linkedin'], via: 'test' })
    const copy = s.insights.reports.find(x => x.id === 'r2')!
    expect(copy.title).toBe('Claire’s November · LinkedIn')
    expect(copy.recipe!.networks).toEqual(['linkedin'])
    s = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect(s.insights.reports.some(x => x.id === 'r2')).toBe(false)

    s = reducer(s, { type: 'insights/reportDelete', id: 'r1' })
    expect(s.insights.reports.some(x => x.id === 'r1')).toBe(false)
    s = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect(s.insights.reports.find(x => x.id === 'r1')!.title).toBe('Claire’s November')
  })

  it('calendar periods: “last month”, “October”, “yesterday”, the same window as Explore', () => {
    const t = new Date(2026, 10, 30, 10).getTime()
    expect(calendarRange(t, 'yesterday')).toEqual({ days: 1, offset: 1, period: 'Yesterday' })
    expect(calendarRange(t, 'previous-month')).toEqual({ days: 31, offset: 30, period: 'October', clipped: false })
    expect(calendarRange(t, 'this-month')).toMatchObject({ days: 30, offset: 0, period: 'November so far' })
    // December is last year's; the 90 days cut it.
    expect(calendarRange(t, 11)).toBeUndefined()
    expect(calendarRange(t, 8)).toMatchObject({ period: 'September', clipped: true })
    expect(calendarIn('a report for October')).toBe(9)
    expect(calendarIn('a report I may share')).toBeUndefined()
    expect(calendarIn('the may report')).toBe(4)

    const s = initialState()
    const recipe = enrich(s, 'a report on instagram for last month', { ...parseRecipe('a report on instagram for last month')!, sections: ['summary', 'roi'] })
    const w = calendarRange(now(s), 'previous-month')!
    expect(recipe).toMatchObject({ days: w.days, offset: w.offset, period: w.period })
    const r = writeStudio(s, recipe, 'r1', now(s))
    expect(r.title).toBe(`${w.period} report · Instagram`)
    const reach = rangeKpis(w, 'instagram').find(k => k.key === 'reach')!.value
    expect(JSON.stringify(r.sections[0].paras)).toContain(fmt.k(reach))
    expect(JSON.stringify(r.sections[1].paras)).toContain(fmt.int(roiByNetwork(w.days, ['instagram'], false, w.offset)[0].sessions))
  })

  it('“Add a note: …” inserts Sam’s words as written, kept when Iris rewrites the rest; Undo removes it', () => {
    let s = reducer(initialState(), { type: 'insights/studio', id: 'r1', recipe: ask('a weekly report'), via: 'test' })
    const text = 'The drop is the Black Friday pause, on purpose, and it ends Monday.'
    const e = parseEdits(`Add a note: ${text}`, s.insights.reports[0])
    expect(e.ops).toEqual([{ op: 'note', text }])
    s = reducer(s, { type: 'insights/studioEdit', id: 'r1', ops: e.ops, said: e.said.join(', ') })
    const note = () => s.insights.reports[0].sections.find(x => x.heading === 'Note from Sam')
    expect(note()!.paras).toEqual([[text]])
    const sh = parseEdits('make it shorter', s.insights.reports[0])
    s = reducer(s, { type: 'insights/studioEdit', id: 'r1', ops: sh.ops, said: 'shorter' })
    s = reducer(s, { type: 'insights/studioEdit', id: 'r1', ops: parseEdits('Instagram only', s.insights.reports[0]).ops, said: 'ig' })
    expect(note()!.paras).toEqual([[text]])
    expect(s.insights.reports[0].recipe!.sections).not.toContain(undefined)
    expect(parse('Iris, add a note to the report: We paused ads on Friday.').intent).toMatchObject({ kind: 'reportEdit', raw: 'add a note to the report: We paused ads on Friday.' })
  })
})
