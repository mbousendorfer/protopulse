import { expect, test } from 'vitest'
import { reducer } from '../../app/reducer'
import { initialState, type State } from '../../app/state'
import { parse } from '../../data/command'
import { intentDef } from '../../app/agents-registry'
import { brandOf, ctaUrls, playbookGaps } from './slice'

test('Day 30: Fernway’s brand is set, its links are what Atlas may use, the Playbook has no gap', () => {
  const s = initialState()
  expect(brandOf(s).primary).toBe('City hikers 25–40')
  expect(ctaUrls(s)).toContain('https://fernway.co/repair')
  expect(playbookGaps(s)).toEqual([])
})

test('a link that isn’t a full URL is kept but never used; removing every link opens the gap Admin’s Day 1 task reads', () => {
  let s = reducer(initialState(), { type: 'playbook/brand', patch: { ctaUrls: ['fernway.co/shop'] } })
  expect(ctaUrls(s)).toEqual([])
  expect(playbookGaps(s).map(g => g.label)).toContain('no link for readers yet')
  s = reducer(s, { type: 'playbook/brand', patch: { ctaUrls: ['https://fernway.co/shop', ' https://fernway.co/shop '] } })
  expect(brandOf(s).ctaUrls).toEqual(['https://fernway.co/shop'])
  expect(playbookGaps(s)).toEqual([])
})

test('Day 1: the brand follows the onboarding brief until Sam edits it', () => {
  const base = initialState()
  const brief = { name: 'Fernway', summary: 'Gear', audiences: ['Hikers'], primary: 'Hikers', styles: [], objectives: [{ label: 'Drive traffic', on: true }], actions: [], ctaUrls: [''], tones: [], voiceSource: 'website' as const, voice: '', voiceFrom: '', competitors: [] }
  let s: State = { ...base, phase: 'day1', setup: { ...base.setup, pb: { ...base.setup.pb, brief } } }
  expect(brandOf(s).objective).toBe('Drive traffic')
  expect(playbookGaps(s).map(g => g.label)).toContain('no link for readers yet')
  s = reducer(s, { type: 'playbook/brand', patch: { ctaUrls: ['https://fernway.co'] } })
  expect(brandOf(s).objective).toBe('Drive traffic')
  expect(ctaUrls(s)).toEqual(['https://fernway.co'])
})

test('“Who is our audience?” answers from the Brand section', () => {
  expect(parse('Who is our audience?').intent.kind).toBe('brand')
  const a = intentDef('brand')!.chat({ kind: 'brand' } as never, { s: initialState() } as never)
  expect(a.replies[0].text).toContain('City hikers 25–40')
})
