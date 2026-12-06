import { describe, expect, it } from 'vitest'
import { initialState, type State } from '../../app/state'
import { reducer } from '../../app/reducer'
import { intentDef } from '../../app/agents-registry'
import { MIN } from '../../app/time'
import { sentimentOf, allMentions, brandWeek, listeningNeeds, listeningNeedsCount, moodCount, recent, shareOfVoice, sovTrend, strongestEvent, visibleMentions, WEEK } from './model'

const s0 = () => initialState()
const fire = (s: State) => reducer(s, { type: 'core/fire', eventId: 'ev-spike' })
const spikeCard = (s: State) => s.handoffs.find(h => h.ref === 'ev-spike')
const atlas = (s: State) => s.agents.find(a => a.id === 'atlas')!
const level = (s: State, l: 'suggest' | 'draft' | 'act') => reducer(s, { type: 'core/autonomy', agent: 'echo', action: 'echo-spike', level: l })
const at = (s: State, t: number): State => ({ ...s, clock: { base: t, realAt: Date.now() } })

describe('Echo · negative spike', () => {
  it('puts the 27 mentions in the feed and raises a card whose numbers come from them', () => {
    const s = fire(level(s0(), 'draft'))
    expect(s.listening.live.filter(m => m.id.startsWith('spike-'))).toHaveLength(27)
    const h = spikeCard(s)!
    expect(h.title).toMatch(/^27 negative mentions/)
    expect(h.preview?.type === 'metric' && Number(h.preview.value)).toBeGreaterThanOrEqual(27)
    expect(fire(s).handoffs.filter(x => x.ref === 'ev-spike')).toHaveLength(1)
  })

  it('pausing Atlas really pauses it, asks Claire, and Undo puts everything back', () => {
    let s = fire(level(s0(), 'draft'))
    const h = spikeCard(s)!
    s = reducer(s, { type: 'core/resolve', id: h.id, decision: { kind: 'option', option: h.options![0].label, index: 0 } })
    expect(atlas(s).status).toBe('paused')
    const statement = s.handoffs.find(x => x.ref === `statement:${h.id}`)!
    expect(statement.lane).toBe('claire')
    s = reducer(s, { type: 'core/undo', id: s.log.find(l => l.restore?.some(r => r.id === h.id))!.id })
    expect(atlas(s).status).toBe('on')
    expect(s.handoffs.some(x => x.ref === `statement:${h.id}`)).toBe(false)
    expect(spikeCard(s)).toBeTruthy()
  })

  it('approving the statement brings Atlas back', () => {
    let s = fire(level(s0(), 'draft'))
    const h = spikeCard(s)!
    s = reducer(s, { type: 'core/resolve', id: h.id, decision: { kind: 'option', option: h.options![0].label, index: 0 } })
    const st = s.handoffs.find(x => x.ref === `statement:${h.id}`)!
    s = reducer(s, { type: 'core/resolve', id: st.id, decision: { kind: 'approve' } })
    expect(atlas(s).status).toBe('on')
  })

  it('Nova’s replies mark the spike mentions as replied once approved', () => {
    let s = fire(level(s0(), 'draft'))
    const h = spikeCard(s)!
    s = reducer(s, { type: 'core/resolve', id: h.id, decision: { kind: 'option', option: h.options![1].label, index: 1 } })
    const r = s.handoffs.find(x => x.ref === 'spike-replies')!
    expect(r.agent).toBe('nova')
    s = reducer(s, { type: 'core/resolve', id: r.id, decision: { kind: 'approve' } })
    expect(s.listening.mentions['spike-1']).toBe('replied')
  })

  it('Monitor reports two hours later', () => {
    let s = fire(level(s0(), 'draft'))
    const h = spikeCard(s)!
    s = reducer(s, { type: 'core/resolve', id: h.id, decision: { kind: 'option', option: h.options![2].label, index: 2 } })
    s = reducer(at(s, s.listening.watchSpike!.until + MIN), { type: 'core/heartbeat' })
    expect(s.handoffs.some(x => /calmed down/.test(x.title))).toBe(true)
  })

  it('the level changes what Echo does: Suggest notes it, Act pauses Atlas herself with an Undo', () => {
    const sug = fire(level(s0(), 'suggest'))
    expect(spikeCard(sug)).toBeUndefined()
    expect(sug.log[0].text).toMatch(/digest/)
    const act = fire(level(s0(), 'act'))
    expect(spikeCard(act)).toBeUndefined()
    expect(atlas(act).status).toBe('paused')
    expect(act.log.find(l => /Handled on her own/.test(l.text))?.undoUntil).toBeTruthy()
  })
})

describe('Echo · counts come from the state', () => {
  it('⌘K cites the feed’s own numbers', () => {
    const s = fire(level(s0(), 'draft'))
    const c = moodCount(s, recent(s, WEEK))
    const text = intentDef('mentions')!.bar({ kind: 'mentions' } as never, { s, d: () => {}, go: () => {}, query: '', ask: () => {} }).text
    expect(text).toContain(`${c.negative} negative mentions out of ${c.total}`)
  })

  it('Chat only cites negative mentions', () => {
    const s = fire(level(s0(), 'draft'))
    const r = intentDef('mentions')!.chat({ kind: 'mentions' } as never, { s, chat: s.chats.list[0], route: {} as never }).replies[0]
    expect(r.text).not.toMatch(/hugo/)
    expect(r.card?.type === 'list' && r.card.items.every(i => !/hugo\.rando/.test(i.title))).toBe(true)
  })

  it('hidden mentions leave the count', () => {
    let s = s0()
    const n = visibleMentions(s).length
    s = reducer(s, { type: 'listening/mentions', ids: [allMentions(s)[0].id], op: 'hide' })
    expect(visibleMentions(s).length).toBe(n - 1)
  })
})

describe('Echo · competitor moves', () => {
  const sales = (s: State) => reducer(s, { type: 'listening/move', event: 'e-norro-repair', index: 2 })
  const salesLevel = (s: State, l: 'suggest' | 'draft' | 'act') => reducer(s, { type: 'core/autonomy', agent: 'echo', action: 'echo-sales', level: l })

  it('Tell sales on Draft puts the email on the Desk; approving sends it', () => {
    let s = sales(s0())
    const h = s.handoffs.find(x => x.ref === 'sales:e-norro-repair')!
    expect(h.preview?.type).toBe('text')
    expect(s.log.some(l => /Emailed the sales team \(sales@/.test(l.text))).toBe(false)
    s = reducer(s, { type: 'core/resolve', id: h.id, decision: { kind: 'approve' } })
    expect(s.log.some(l => /Emailed the sales team \(sales@/.test(l.text))).toBe(true)
    expect(s.listening.events['e-norro-repair'].status).toBe('done')
  })

  it('Tell sales on Act sends at once, on Suggest sends nothing', () => {
    expect(sales(salesLevel(s0(), 'act')).log[0].text).toMatch(/Emailed the sales team \(sales@/)
    const sug = sales(salesLevel(s0(), 'suggest'))
    expect(sug.log.some(l => /Emailed the sales team \(sales@/.test(l.text))).toBe(false)
    expect(sug.handoffs.some(x => x.ref === 'sales:e-norro-repair')).toBe(false)
  })

  it('acting on an event in Listening settles its Desk card, whatever the competitor', () => {
    let s = reducer(s0(), { type: 'core/fire', eventId: 'ev-trailkind' })
    expect(s.handoffs.some(h => /Trailkind/.test(h.title))).toBe(true)
    s = reducer(s, { type: 'listening/move', event: 'e-trail-viral', index: 2 })
    expect(s.handoffs.some(h => h.topic === 'Competitor' && /Trailkind/.test(h.title))).toBe(false)
  })
})

describe('Echo · searches, alert rules and guardrails', () => {
  const echo = (s: State) => s.agents.find(a => a.id === 'echo')!
  const g = (s: State, id: string) => echo(s).guardrails.find(x => x.id === id)!.value

  it('a new search collects for 10 minutes, then shows its volume', async () => {
    const { searchVolume } = await import('./model')
    const s = reducer(s0(), { type: 'listening/searchSave', search: { id: '', name: 'Seams', keywords: 'storm jacket seams', exclude: '', volume: 0 } })
    const x = s.listening.searches[0]
    expect(searchVolume(x, x.startedAt!).collecting).toBe(true)
    const done = searchVolume(x, x.startedAt! + 11 * MIN)
    expect(done.collecting).toBe(false)
    expect(done.volume).toBeGreaterThan(0)
  })

  it('the search cap shown in the guardrail is the one applied', () => {
    let s = s0()
    expect(g(s, 'g3')).toBe('11 of 15')
    s = reducer(s, { type: 'core/guardrail', agent: 'echo', id: 'g3', value: '11 of 11' })
    const before = s.listening.searches.length
    s = reducer(s, { type: 'listening/searchSave', search: { id: '', name: 'X', keywords: 'x', exclude: '', volume: 0 } })
    expect(s.listening.searches.length).toBe(before)
    expect(s.notice?.text).toMatch(/search slots/)
    s = reducer(s, { type: 'listening/searchToggle', id: 's1' })
    expect(g(s, 'g3')).toBe('10 of 11')
  })

  it('a rule that matches raises a card once, and Nova can reply to what it found', () => {
    let s = reducer(s0(), { type: 'listening/alertSave', alert: { id: '', subject: 's3', condition: 'gets more than', threshold: 5, unit: ' mentions in 1 h', to: 'desk', on: true } })
    s = fire(level(s, 'draft'))
    const h = s.handoffs.find(x => x.ref?.startsWith('alert:'))!
    expect(h.title).toMatch(/Storm Jacket/)
    s = reducer(at(s, s.clock.base + 2 * MIN), { type: 'core/heartbeat' })
    expect(s.handoffs.filter(x => x.ref === h.ref)).toHaveLength(1)
    s = reducer(s, { type: 'core/resolve', id: h.id, decision: { kind: 'option', option: h.options![0].label, index: 0 } })
    expect(s.handoffs.filter(x => x.agent === 'nova' && x.topic === 'Mention reply').length).toBeGreaterThan(5)
  })

  it('the brand negative rule joins the spike instead of a second card, and copies Claire', () => {
    const s = fire(level(s0(), 'draft'))
    expect(s.handoffs.some(x => x.ref === 'alert:la1')).toBe(false)
    expect(s.log.some(l => /Copied Claire|Claire is copied/.test(l.text))).toBe(true)
  })

  it('raising the spike threshold in the guardrail keeps the spike off the Desk', () => {
    const s = fire(reducer(level(s0(), 'draft'), { type: 'core/guardrail', agent: 'echo', id: 'g1', value: '5× usual negative volume in 1 h' }))
    expect(spikeCard(s)).toBeUndefined()
  })

  it('a rule on a search Sam created fires on the mentions that search catches', () => {
    let s = reducer(s0(), { type: 'listening/searchSave', search: { id: '', name: 'Seams', keywords: 'seams', exclude: '', volume: 0 } })
    const id = s.listening.searches[0].id
    s = reducer(s, { type: 'listening/alertSave', alert: { id: '', subject: id, condition: 'gets more than', threshold: 5, unit: ' mentions in 1 h', to: 'desk', on: true } })
    s = fire(level(s, 'draft'))
    expect(s.handoffs.some(x => x.ref?.startsWith('alert:') && /Seams/.test(x.title))).toBe(true)
  })

  it('“grows faster than” counts the increase on the hour before, not the volume', async () => {
    const { alertValue } = await import('./model')
    const s = fire(level(s0(), 'draft'))
    const rule = { id: 'x', subject: 's3', threshold: 5, unit: ' mentions in 1 h', to: 'desk' as const, on: true }
    const more = alertValue(s, { ...rule, condition: 'gets more than' }).value
    const grows = alertValue(s, { ...rule, condition: 'grows faster than' }).value
    expect(more).toBeGreaterThan(5)
    expect(grows).toBeLessThanOrEqual(more)
    const quiet = alertValue(s0(), { ...rule, condition: 'grows faster than' }).value
    expect(quiet).toBeLessThan(5)
  })

  it('nothing fires on a fresh workspace', () => {
    const s = reducer(s0(), { type: 'core/heartbeat' })
    expect(s.handoffs.some(x => x.ref?.startsWith('alert:'))).toBe(false)
  })
})

describe('Echo · a competitor you add', () => {
  it('gets benchmark numbers after the backfill, then a first event on the Desk', async () => {
    const { competitorsOf, shareOfVoice, BACKFILL_MS, FIRST_EVENT_MS } = await import('./model')
    let s = reducer(s0(), { type: 'listening/watchSave', w: { id: 'c-wild', name: 'Wildroot', website: 'wildroot.eu', accounts: [{ network: 'tiktok', handle: '@wildroot' }], tracking: true, since: 0, custom: true } })
    const since = s.listening.watch.find(w => w.id === 'c-wild')!.since
    expect(competitorsOf(s).some(c => c.id === 'c-wild')).toBe(false)
    s = at(s, since + BACKFILL_MS + MIN)
    const c = competitorsOf(s).find(x => x.id === 'c-wild')!
    expect(c.followers).toBeGreaterThan(0)
    const sov = shareOfVoice(s)
    expect(Object.values(sov).reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(99)
    s = reducer(at(s, since + FIRST_EVENT_MS + MIN), { type: 'core/heartbeat' })
    const h = s.handoffs.find(x => x.ref === 'e-c-wild')!
    expect(h.title).toMatch(/Wildroot/)
    s = reducer(s, { type: 'listening/move', event: 'e-c-wild', index: 0 })
    expect(s.handoffs.some(x => x.ref === 'e-c-wild')).toBe(false)
    expect(s.listening.events['e-c-wild'].status).toBe('done')
  })

  it('removing a rival is undone from the dock: back in its place, same date, no new backfill', () => {
    let s = s0()
    const before = s.listening.watch
    const at = 1
    const w = before[at]
    s = reducer(s, { type: 'core/do', agent: 'echo', do: { type: 'listening/watchDelete', id: w.id }, undo: [{ type: 'listening/watchSave', w, at }], text: `Stopped watching ${w.name}.` })
    expect(s.listening.watch.some(x => x.id === w.id)).toBe(false)
    s = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect(s.listening.watch).toEqual(before)
  })

  it('the competitor cap refuses a seventh one', () => {
    let s = s0()
    for (const n of ['A', 'B', 'C']) s = reducer(s, { type: 'listening/watchSave', w: { id: `c-${n}`, name: n, website: '', accounts: [{ network: 'x', handle: n }], tracking: true, since: 0, custom: true } })
    expect(s.listening.watch).toHaveLength(6)
    expect(s.notice?.text).toMatch(/your cap/)
  })
})

describe('Echo · search view', () => {
  it('a new search on the seams catches the spike, and Echo reads it', async () => {
    const { searchMentions, searchRead } = await import('./model')
    let s = fire(level(s0(), 'draft'))
    s = reducer(s, { type: 'listening/searchSave', search: { id: '', name: 'Seams', keywords: 'storm jacket seams', exclude: '', volume: 0 } })
    const x = s.listening.searches[0]
    expect(searchMentions(s, x).filter(m => m.id.startsWith('spike-')).length).toBeGreaterThan(20)
    expect(searchRead(s, x)).toMatch(/negative mentions in the last 24 hours, \d+ about the Storm Jacket/)
  })

  it('the search table and the search page give the same volume', async () => {
    const { searchLive, searchVolume } = await import('./model')
    const s = fire(level(s0(), 'draft'))
    const x = s.listening.searches.find(y => y.id === 's3')!
    expect(searchVolume(x, 0, searchLive(s, x)).volume).toBe(310 + 27)
  })
})

it('a share reads as counts under 10, a percentage from 10', async () => {
  const { share } = await import('./model')
  expect(share(2, 3)).toBe('2 of 3')
  expect(share(5, 10)).toBe('50%')
})

describe('Echo · creators', () => {
  it('lists creators from the feed and flags the fits', async () => {
    const { creatorsOf } = await import('./model')
    const list = creatorsOf(s0())
    expect(list.find(c => c.handle === '@camille.outdoors')?.fit).toBe(true)
    expect(list.find(c => c.handle === '@theo.wild')?.fit).toBe(false)
  })

  it('a collab DM is a Nova card; approving marks the creator contacted', () => {
    let s = reducer(s0(), { type: 'listening/creator', handle: '@camille.outdoors', op: 'propose' })
    const h = s.handoffs.find(x => x.ref === 'collab:@camille.outdoors')!
    expect(h.agent).toBe('nova')
    expect(s.listening.creators['@camille.outdoors']).toBe('proposed')
    s = reducer(s, { type: 'core/resolve', id: h.id, decision: { kind: 'approve' } })
    expect(s.listening.creators['@camille.outdoors']).toBe('contacted')
  })

  it('the creator event follows the level, and Act can be undone', () => {
    const lv = (l: 'suggest' | 'draft' | 'act') => reducer(s0(), { type: 'core/autonomy', agent: 'echo', action: 'echo-creators', level: l })
    const ev = (s: State) => reducer(s, { type: 'core/fire', eventId: 'ev-creator-fit' })
    expect(ev(lv('draft')).handoffs.some(h => h.ref === 'ev-creator-fit')).toBe(true)
    expect(ev(lv('suggest')).listening.creators['@jeanne.paris']).toBeUndefined()
    let s = ev(lv('act'))
    expect(s.listening.creators['@jeanne.paris']).toBe('listed')
    s = reducer(s, { type: 'core/undo', id: s.log[0].id })
    expect(s.listening.creators['@jeanne.paris']).toBeUndefined()
  })

  it('⌘K answers who talks about Peakline from the same list', () => {
    const s = s0()
    const text = intentDef('creators')!.bar({ kind: 'creators', rival: 'peakline' } as never, { s, d: () => {}, go: () => {}, query: '', ask: () => {} }).text
    expect(text).toMatch(/@theo\.wild \(120k, signed with Peakline\)/)
  })
})

describe('Echo · benchmark per network', () => {
  it('ranks Fernway and the rivals on TikTok and reads it the same in ⌘K', async () => {
    const { networkRows, benchNetworks } = await import('./model')
    const s = s0()
    expect(benchNetworks(s)).toContain('tiktok')
    const rows = networkRows(s, 'tiktok')
    expect(rows[0].name).toBe('Trailkind')
    expect(rows.some(r => r.us)).toBe(true)
    const def = intentDef('benchmark')!
    const i = def.parse('how do we compare with trailkind on tiktok', { raw: '' })!
    const text = def.bar(i as never, { s, d: () => {}, go: () => {}, query: '', ask: () => {} }).text
    expect(text).toContain(`${rows[0].er}% engagement`)
  })

  it('“Atlas tests their format” drafts one locked post card', () => {
    let s = reducer(s0(), { type: 'listening/testFormat', network: 'tiktok', competitor: 'trailkind' })
    s = reducer(s, { type: 'listening/testFormat', network: 'tiktok', competitor: 'trailkind' })
    const cards = s.handoffs.filter(h => h.ref === 'format:tiktok:trailkind')
    expect(cards).toHaveLength(1)
    expect(cards[0].agent).toBe('atlas')
  })
})

describe('Echo · tags', () => {
  const lvl = (l: 'suggest' | 'draft' | 'act') => reducer(s0(), { type: 'core/autonomy', agent: 'echo', action: 'echo-file', level: l })
  const tick = (s: State) => reducer(at(s, s.clock.base + 2 * MIN), { type: 'core/heartbeat' })

  it('the seeded feed comes tagged by the seeded rules', () => {
    const s = s0()
    expect(s.listening.tags.m4).toContain('Press')
    expect(s.listening.tags.m1).toEqual(expect.arrayContaining(['Product feedback', 'Creator']))
  })

  it('on Act, Echo tags new mentions herself and Undo takes the tags off', () => {
    let s = tick(fire(level(lvl('act'), 'draft')))
    expect(s.listening.tags['spike-1']).toContain('Product feedback')
    const line = s.log.find(l => /^Tagged \d+ new mentions/.test(l.text))!
    s = reducer(s, { type: 'core/undo', id: line.id })
    expect(s.listening.tags['spike-1']).toBeUndefined()
  })

  it('on Draft, the tags wait on a Desk card; on Suggest, only on Mentions', () => {
    let s = tick(fire(level(lvl('draft'), 'draft')))
    const card = s.handoffs.find(h => h.ref === 'tag-batch')!
    expect(s.listening.tags['spike-1']).toBeUndefined()
    s = reducer(s, { type: 'core/resolve', id: card.id, decision: { kind: 'approve' } })
    expect(s.listening.tags['spike-1']).toContain('Product feedback')
    s = reducer(s, { type: 'core/undo', id: s.log.find(l => l.restore?.some(h => h.id === card.id))!.id })
    expect(s.listening.tags['spike-1']).toBeUndefined()
    const sug = tick(fire(level(lvl('suggest'), 'draft')))
    expect(sug.handoffs.some(h => h.ref === 'tag-batch')).toBe(false)
    expect(sug.listening.pendingTags['spike-1']).toContain('Product feedback')
  })

  it('a new rule tags matching mentions at once; deleting a tag can be undone', () => {
    let s = reducer(s0(), { type: 'listening/tagSave', def: { id: '', name: 'Repair', rule: { kind: 'word', value: 'repair' } } })
    expect(Object.values(s.listening.tags).filter(t => t.includes('Repair')).length).toBeGreaterThan(1)
    const id = s.listening.tagDefs.find(t => t.name === 'Repair')!.id
    s = reducer(s, { type: 'listening/tagDelete', id })
    expect(Object.values(s.listening.tags).some(t => t.includes('Repair'))).toBe(false)
    s = reducer(s, { type: 'core/undo', id: s.notice!.undo! })
    expect(s.listening.tagDefs.some(t => t.name === 'Repair')).toBe(true)
    expect(Object.values(s.listening.tags).some(t => t.includes('Repair'))).toBe(true)
  })

  it('renaming a tag renames it on every mention', () => {
    const s = reducer(s0(), { type: 'listening/tagSave', def: { id: 'tg-press', name: 'Media', rule: { kind: 'press' } } })
    expect(s.listening.tags.m4).toContain('Media')
    expect(s.listening.tags.m4).not.toContain('Press')
  })
})

describe('Echo · seen and unseen', () => {
  it('only overnight mentions that need you are unseen; the spike adds its own; opening marks seen', async () => {
    const { unseenNeeds, visibleMentions } = await import('./model')
    let s = s0()
    const before = unseenNeeds(s)
    expect(before.length).toBeGreaterThan(0)
    expect(before.length).toBeLessThan(visibleMentions(s).length / 3)
    expect(before.every(m => m.sentiment === 'negative' || m.risk || m.text.includes('?'))).toBe(true)
    s = fire(level(s, 'draft'))
    expect(unseenNeeds(s).length).toBe(before.length + 27)
    s = reducer(s, { type: 'listening/seen', ids: ['spike-1'] })
    expect(unseenNeeds(s).length).toBe(before.length + 26)
    s = reducer(s, { type: 'listening/mentions', ids: ['spike-2'], op: 'nova' })
    expect(unseenNeeds(s).length).toBe(before.length + 25)
  })
})

describe('Echo · competitor answer', () => {
  it('⌘K reads open events from the feed and stops citing one once it is handled', () => {
    const ask = (s: State) => intentDef('competitor')!.bar({ kind: 'competitor', name: 'peakline' } as never, { s, d: () => {}, go: () => {}, query: '', ask: () => {} }).text
    let s = s0()
    expect(ask(s)).toMatch(/Aero 30/)
    s = reducer(s, { type: 'listening/move', event: 'e-peak-price', index: 3 })
    expect(ask(s)).toMatch(/Nothing open from Peakline/)
  })
})

describe('Echo · Needs you', () => {
  it('counts what waits for Sam; a move or a dismissal takes the event out, and Undo brings a dismissal back', () => {
    let s = s0()
    const n = listeningNeedsCount(s)
    const [e] = listeningNeeds(s).events
    s = reducer(s, { type: 'listening/move', event: e.id, index: 0 })
    expect(listeningNeedsCount(s)).toBe(n - 1)
    expect(s.notice).toBeDefined()
    const [f] = listeningNeeds(s).events
    s = reducer(s, { type: 'listening/dismiss', event: f.id })
    expect(listeningNeeds(s).events.some(x => x.id === f.id)).toBe(false)
    s = reducer(s, { type: 'listening/reopen', kind: 'events', id: f.id })
    expect(listeningNeedsCount(s)).toBe(n - 1)
  })

  it('handing all high-fit trends to Atlas clears the group in one go', () => {
    let s = s0()
    const ids = listeningNeeds(s).trends.map(t => t.id)
    const cards = (x: State) => x.handoffs.filter(h => h.topic === 'Trend post').length
    const before = cards(s)
    s = reducer(s, { type: 'listening/trends', ids })
    expect(listeningNeeds(s).trends).toHaveLength(0)
    expect(cards(s)).toBe(before + ids.length)
  })
})

describe('Listening overview (matrix §15)', () => {
  it('counts the week the Brand search counts, plus what arrived during the session', () => {
    const s = s0()
    expect(brandWeek(s).total).toBe(s.listening.searches.find(x => x.id === 's1')!.volume)
    const after = fire(s)
    expect(brandWeek(after).total - brandWeek(s).total).toBe(after.listening.live.length)
  })
  it('ends the share-of-voice trend on the share shown everywhere else', () => {
    const s = s0()
    const t = sovTrend(s), now = shareOfVoice(s)
    for (const id of Object.keys(now)) expect(t[id][t[id].length - 1]).toBe(now[id])
  })
  it('sets apart the highest-impact open move', () => {
    expect(strongestEvent(s0())?.impact).toBe('High')
  })
})

describe('Echo · trends follow her level on “Hand a trend to Atlas”', () => {
  const trend = (s: State, l: 'suggest' | 'draft' | 'act') => reducer(s, { type: 'core/autonomy', agent: 'echo', action: 'echo-trend', level: l })
  const fireTrend = (s: State) => reducer(s, { type: 'core/fire', eventId: 'ev-trend-repair' })
  const atlasCard = (s: State, id: string) => s.handoffs.find(h => h.ref === `trend:${id}`)

  it('Suggest notes it, Draft asks, Act hands it to Atlas', () => {
    let s = fireTrend(trend(s0(), 'suggest'))
    expect(s.handoffs.some(h => h.ref === 'ev-trend-repair' || h.ref === 'trend:t3')).toBe(false)
    expect(s.log[0].text).toMatch(/digest/)
    s = fireTrend(trend(s0(), 'draft'))
    const card = s.handoffs.find(h => h.ref === 'ev-trend-repair')!
    s = reducer(s, { type: 'core/resolve', id: card.id, decision: { kind: 'approve' } })
    expect(atlasCard(s, 't3')?.agent).toBe('atlas')
    s = fireTrend(trend(s0(), 'act'))
    expect(atlasCard(s, 't3')).toBeTruthy()
    expect(s.listening.trends.t3).toBe('handed')
  })

  it('on Act the heartbeat hands the next high-fit trend, and Undo withdraws Atlas’s draft', () => {
    let s = reducer(trend(s0(), 'act'), { type: 'core/heartbeat' })
    const id = Object.keys(s.listening.trends)[0]
    expect(atlasCard(s, id)).toBeTruthy()
    expect(id).not.toBe('t1') // already with Atlas on the Desk (h-trend)
    s = reducer(s, { type: 'core/undo', id: s.log.find(l => l.trend === id)!.id })
    expect(atlasCard(s, id)).toBeUndefined()
    expect(s.listening.trends[id]).toBeUndefined()
    expect(reducer(trend(s0(), 'draft'), { type: 'core/heartbeat' }).listening.trends).toEqual({})
  })
})

describe('Echo · fixes', () => {
  it('⌘K and Chat count the same open competitor moves, and Atlas’s draft is the Desk’s', async () => {
    const { openEvents } = await import('./model')
    const { counterDraft } = await import('./slice')
    const s = s0()
    const def = intentDef('competitor')!
    const ctx = { s, go: () => {} } as never
    const chat = def.chat!({ kind: 'competitor', name: 'competitors' } as never, ctx) as { replies: { from: string; text: string; card?: { items?: unknown[]; text?: string } }[] }
    const n = openEvents(s).length
    expect(chat.replies[0].card?.items).toHaveLength(n)
    expect((def.bar!({ kind: 'competitor', name: 'competitors' } as never, ctx) as { text: string }).text).toMatch(new RegExp(`^${n} competitor move`))
    const atlas = chat.replies.find(r => r.from === 'atlas')
    const { strongestEvent } = await import('./model')
    expect(atlas?.card?.text).toBe(counterDraft(strongestEvent(s)!).text)
  })

  it('Nova’s reply is never offered where she can’t answer (Web, Reddit)', async () => {
    const { canReply } = await import('./slice')
    expect(canReply({ network: 'Reddit' } as never)).toBe(false)
    expect(canReply({ network: 'Web' } as never)).toBe(false)
    expect(canReply({ network: 'Instagram' } as never)).toBe(true)
    // The overnight press alert (la3, Web only) carries no Nova option.
    let s = reducer(s0(), { type: 'listening/alertSave', alert: { id: 'la3', subject: 's9', condition: 'gets more than', threshold: 1, unit: ' mention from press', to: 'desk', on: true } })
    s = reducer({ ...s, listening: { ...s.listening, fired: {} } }, { type: 'core/heartbeat' })
    const h = s.handoffs.find(x => x.ref === 'alert:la3')!
    expect(h.options).toBeUndefined()
    expect(h.cta?.to).toBe('/listening/mentions?search=s9')
  })
})

describe('Echo · learns from your sentiment corrections', () => {
  const lv = (s: State, l: 'suggest' | 'draft' | 'act') => reducer(s, { type: 'core/autonomy', agent: 'echo', action: 'echo-learn', level: l })
  const correct = (s: State, ids: string[]) => ids.reduce((x, id) => reducer(x, { type: 'listening/mentions', ids: [id], op: 'sentiment', sentiment: 'positive' }), s)
  const three = ['m-slang-1', 'm-slang-2', 'm-slang-3']

  it('three corrections of “sick” make a candidate; product words never do', async () => {
    const { learnCandidate } = await import('./model')
    const s = correct(lv(s0(), 'suggest'), three)
    const c = learnCandidate(s)!
    expect(c.word).toBe('sick')
    expect(c.sentiment).toBe('positive')
    expect(s.handoffs.some(h => h.ref === 'learn:sick')).toBe(false)
    expect(learnCandidate(correct(s0(), ['m-slang-1', 'm-slang-2']))).toBeUndefined()
  })

  it('Draft asks on the Desk; approving adds a rule that re-reads the 4th mention', async () => {
    const { mentionOf } = await import('./model')
    let s = correct(lv(s0(), 'draft'), three)
    const h = s.handoffs.find(x => x.ref === 'learn:sick')!
    expect(sentimentOf(s, mentionOf(s, 'm-slang-4')!)).toBe('negative')
    s = reducer(s, { type: 'core/resolve', id: h.id, decision: { kind: 'approve' } })
    expect(s.playbook.rules[0].text).toMatch(/“sick” reads as positive/)
    expect(sentimentOf(s, mentionOf(s, 'm-slang-4')!)).toBe('positive')
    // Pausing the rule in the Playbook really stops it.
    const paused = { ...s, playbook: { ...s.playbook, rules: s.playbook.rules.map((r, i) => (i === 0 ? { ...r, paused: true } : r)) } }
    expect(sentimentOf(paused, mentionOf(s, 'm-slang-4')!)).toBe('negative')
  })

  it('Act adds it herself, and Undo takes the rule out', async () => {
    const { mentionOf } = await import('./model')
    const before = s0().playbook.rules.length
    let s = correct(lv(s0(), 'act'), three)
    expect(s.playbook.rules.length).toBe(before + 1)
    expect(sentimentOf(s, mentionOf(s, 'm-slang-4')!)).toBe('positive')
    s = reducer(s, { type: 'core/undo', id: s.log.find(l => l.learned === 'sick')!.id })
    expect(s.playbook.rules.length).toBe(before)
    expect(sentimentOf(s, mentionOf(s, 'm-slang-4')!)).toBe('negative')
  })

  it('“Not now” stops the proposal; Chat adds the same rule', () => {
    let s = correct(lv(s0(), 'draft'), three)
    s = reducer(s, { type: 'listening/learnSkip', word: 'sick' })
    expect(s.handoffs.some(h => h.ref === 'learn:sick')).toBe(false)
    const def = intentDef('sentimentWord')!
    const i = def.parse('read “sick” as positive', {} as never)!
    const ans = def.chat(i, { s: s0() } as never)
    const after = ans.effects.reduce((x, f) => f(x), s0())
    expect(after.listening.learned?.[0].word).toBe('sick')
  })
})

describe('Echo · suggested competitors', () => {
  it('suggests the brands compared with Fernway; watching one takes a slot and ends the suggestion', async () => {
    const { suggestedCompetitors, watchedCount } = await import('./model')
    let s = s0()
    const [first] = suggestedCompetitors(s)
    expect(first.name).toBe('Wildroot')
    expect(first.why).toMatch(/^5 mentions compare Wildroot/)
    s = reducer(s, { type: 'listening/watchSave', w: { id: first.id, name: first.name, website: first.website, accounts: first.accounts, tracking: true, since: 0, custom: true } })
    expect(watchedCount(s)).toBe(5)
    expect(suggestedCompetitors(s).some(c => c.id === first.id)).toBe(false)
    // At the cap (6), Start watching is refused by the same guardrail.
    const alpen = suggestedCompetitors(s)[0]
    s = reducer(s, { type: 'core/guardrail', agent: 'echo', id: 'g2', value: '5 of 5' })
    s = reducer(s, { type: 'listening/watchSave', w: { id: alpen.id, name: alpen.name, website: alpen.website, accounts: alpen.accounts, tracking: true, since: 0, custom: true } })
    expect(watchedCount(s)).toBe(5)
  })

  it('Dismiss hides one, and ⌘K reads the same list', async () => {
    const { suggestedCompetitors } = await import('./model')
    const s = reducer(s0(), { type: 'listening/suggestSkip', id: 'c-wildroot' })
    expect(suggestedCompetitors(s).map(c => c.id)).toEqual(['c-alpenfox'])
    const def = intentDef('suggestCompetitors')!
    expect(def.parse('which competitors should we watch', {} as never)).toBeTruthy()
    expect((def.bar({ kind: 'suggestCompetitors' } as never, { s: s0(), go: () => {} } as never)).text).toMatch(/Wildroot \(5 mentions\)/)
  })
})

describe('Echo · Topic Feed born from searches', () => {
  const trendLv = (s: State, l: 'suggest' | 'draft' | 'act') => reducer(s, { type: 'core/autonomy', agent: 'echo', action: 'echo-trend', level: l })
  const fireTopic = (s: State) => reducer(s, { type: 'core/fire', eventId: 'ev-topic-layer' })

  it('topics are counted in the searches, and the contract says To review / Used / Ignored', async () => {
    const { searchTopics, topicsOf, topicMentions } = await import('./model')
    const s = s0()
    const ids = searchTopics(s).map(t => t.id)
    expect(ids).toContain('tp-moss')
    expect(ids).not.toContain('tp-layer')
    const moss = searchTopics(s).find(t => t.id === 'tp-moss')!
    expect(moss.growth).toBe(`${topicMentions(s, 'tp-moss').length} mentions in 7 days`)
    expect(topicsOf(s).find(t => t.id === 'tp-moss')!.status).toBe('review')
    const used = reducer(s, { type: 'listening/trend', id: 'tp-moss', hand: true })
    expect(topicsOf(used).find(t => t.id === 'tp-moss')!.status).toBe('used')
    expect(used.handoffs.find(h => h.ref === 'trend:tp-moss')?.agent).toBe('atlas')
    const ignored = reducer(s, { type: 'listening/trend', id: 'tp-moss', hand: false })
    expect(topicsOf(ignored).find(t => t.id === 'tp-moss')!.status).toBe('ignored')
  })

  it('pausing the search kills its topics', async () => {
    const { searchTopics } = await import('./model')
    const s = reducer(s0(), { type: 'listening/searchToggle', id: 's2' })
    expect(searchTopics(s).some(t => t.id === 'tp-moss')).toBe(false)
  })

  it('a new topic: Suggest notes it, Draft asks, Act hands it to Atlas', async () => {
    const { topicsOf } = await import('./model')
    let s = fireTopic(trendLv(s0(), 'suggest'))
    expect(topicsOf(s).find(t => t.id === 'tp-layer')?.status).toBe('review')
    expect(s.log[0].text).toMatch(/Layering the Ember Fleece/)
    s = fireTopic(trendLv(s0(), 'draft'))
    const card = s.handoffs.find(h => h.ref === 'topic:tp-layer')!
    s = reducer(s, { type: 'core/resolve', id: card.id, decision: { kind: 'approve' } })
    expect(s.handoffs.some(h => h.ref === 'trend:tp-layer' && h.agent === 'atlas')).toBe(true)
    s = fireTopic(trendLv(s0(), 'act'))
    expect(topicsOf(s).find(t => t.id === 'tp-layer')?.status).toBe('used')
  })
})

describe('Echo · your searches', () => {
  it('the spike moves the Brand search to the top with a named read; ⌘K says the same', async () => {
    const { yourSearches, searchStats, sentimentScore } = await import('./model')
    expect(sentimentScore({ positive: 1, neutral: 2, negative: 1, undefined: 5, total: 9 })).toBe(50)
    let s = s0()
    expect(yourSearches(s).every(r => r.st.delta === undefined)).toBe(true)
    s = fire(level(s, 'draft'))
    const [top] = yourSearches(s)
    expect(top.x.id).toBe('s1')
    expect(top.st.delta).toBeLessThan(0)
    expect(top.st.read).toMatch(/seams/)
    expect(searchStats(s, top.x).volume).toBeGreaterThan(1840)
    const bar = intentDef('searches')!.bar({ kind: 'searches' } as never, { s, go: () => {} } as never)
    expect(bar.text).toMatch(/^1 of your \d+ searches moves: Brand/)
  })
})

describe('Echo · conversation trends', () => {
  it('names the 3 topics a search talks about most, with the mentions behind each', async () => {
    const { conversationTrends, searchMentions } = await import('./model')
    const s = s0()
    const brand = s.listening.searches.find(x => x.id === 's1')!
    const ts = conversationTrends(s, brand)
    expect(ts.length).toBeGreaterThan(0)
    expect(ts.length).toBeLessThanOrEqual(3)
    expect(ts.map(t => t.ids.length)).toEqual([...ts.map(t => t.ids.length)].sort((a, b) => b - a))
    const inBrand = new Set(searchMentions(s, brand).map(m => m.id))
    expect(ts.every(t => t.ids.every(id => inBrand.has(id)))).toBe(true)
    expect(conversationTrends(s, s.listening.searches.find(x => x.id === 's9')!)).toEqual([])
  })
})

describe('Echo · Listening report (Export search)', () => {
  it('writes the screen’s numbers, sends to Claire, and Undo withdraws it', async () => {
    const { listeningReport, searchStats } = await import('./model')
    let s = s0()
    const x = s.listening.searches.find(y => y.id === 's1')!
    const r = listeningReport(s, x, ['volume', 'sentiment'])
    expect(r.text).toContain(`${searchStats(s, x).volume.toLocaleString('en-GB')} mentions`)
    expect(r.text).toContain(`Sentiment score ${searchStats(s, x).score} / 100`)
    expect(r.text).not.toContain('Conversation trends')
    s = reducer(s, { type: 'listening/reportClaire', search: 's1', sections: ['volume'] })
    const h = s.handoffs.find(y => y.ref === 'report:s1')!
    expect(h.lane).toBe('claire')
    s = reducer(s, { type: 'core/undo', id: s.log.find(l => l.reportCard === h.id)!.id })
    expect(s.handoffs.some(y => y.ref === 'report:s1')).toBe(false)
  })

  it('⌘K finds the search named in the query', () => {
    const def = intentDef('listeningReport')!
    const i = def.parse('listening report on storm jacket', {} as never)!
    const bar = def.bar(i, { s: s0(), d: () => {}, go: () => {} } as never)
    expect(bar.text).toMatch(/^Listening report · Storm Jacket/)
  })
})

describe('Echo · alert sensitivity', () => {
  it('turns small / medium / large into thresholds from her usual volume; picking one is the rule that fires', async () => {
    const { sensitivityThresholds, sensitivityOf, alertValue } = await import('./model')
    let s = s0()
    const la1 = s.listening.alerts.find(a => a.id === 'la1')!
    expect(sensitivityThresholds(s, la1)).toEqual({ small: 12, medium: 16, large: 24 })
    expect(sensitivityOf(s, la1)).toBe('large')
    expect(sensitivityThresholds(s, s.listening.alerts.find(a => a.id === 'la3')!)).toBeUndefined()
    const grow = { ...la1, condition: 'grows faster than' }
    expect(sensitivityThresholds(s, grow)!.large).toBe(16)
    // A positive-mentions rule counts only positive mentions.
    s = fire(level(s, 'draft'))
    const pos = { ...la1, id: 'p', unit: ' positive mentions in 1 h', threshold: 1 }
    expect(alertValue(s, pos).ms.every(m => sentimentOf(s, m) === 'positive')).toBe(true)
  })
})

describe('Echo · likes and reposts on X', () => {
  const lv = (s: State, l: 'suggest' | 'draft' | 'act') => reducer(s, { type: 'core/autonomy', agent: 'echo', action: 'echo-like', level: l })
  const beat = (s: State) => reducer(s, { type: 'core/heartbeat' })

  it('Act likes the positive X mentions with an Undo; Draft asks once; Suggest leaves them', async () => {
    const { likeable } = await import('./slice')
    const n = likeable(s0()).length
    expect(n).toBeGreaterThan(0)
    let s = beat(lv(s0(), 'act'))
    expect(likeable(s)).toHaveLength(0)
    s = reducer(s, { type: 'core/undo', id: s.log.find(l => l.likedIds)!.id })
    expect(likeable(s)).toHaveLength(n)
    s = beat(lv(s0(), 'draft'))
    const card = s.handoffs.find(h => h.ref === 'like-batch')!
    expect(card.title).toBe(`Like ${n} positive mention${n > 1 ? 's' : ''} on X?`)
    s = reducer(s, { type: 'core/resolve', id: card.id, decision: { kind: 'approve' } })
    expect(likeable(s)).toHaveLength(0)
    expect(beat(lv(s0(), 'suggest')).listening.liked).toEqual({})
  })

  it('a repost waits on the Desk and is logged once approved', () => {
    let s = reducer(s0(), { type: 'listening/repost', id: 'm3' })
    const h = s.handoffs.find(x => x.ref === 'repost:m3')!
    expect(h.context).toMatch(/no Undo/)
    s = reducer(s, { type: 'core/resolve', id: h.id, decision: { kind: 'approve' } })
    expect(s.listening.reposted?.m3).toBe(true)
  })
})
