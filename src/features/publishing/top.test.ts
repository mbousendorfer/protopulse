import { expect, test } from 'vitest'
import { reducer } from '../../app/reducer'
import { initialState } from '../../app/state'
import { now } from '../../app/core'
import { reuseSeeds, topPosts } from './perf'

test('top posts are ranked on the metric asked, within the period', () => {
  const s = initialState()
  const byEr = topPosts(s, 'er', 30, now(s))
  expect(byEr[0].stats!.er).toBe(Math.max(...byEr.map(p => p.stats!.er)))
  expect(topPosts(s, 'reach', 7, now(s)).every(p => p.at > now(s) - 7 * 86_400_000)).toBe(true)
  const seeds = reuseSeeds(s, 'er', 30, now(s))
  expect(seeds.length).toBe(3)
  expect(seeds[0].why).toMatch(new RegExp(`^${byEr[0].stats!.er}% engagement rate: your best post of the last 30 days`))
})

test('Reuse top posts lands 3 ideas, and never proposes the same post twice', () => {
  let s = reducer(initialState(), { type: 'publishing/reuseTop', metric: 'reach', days: 30 })
  const keys = s.publishing.ideas.filter(i => i.key.startsWith('recycle-')).map(i => i.key)
  expect(keys.length).toBeGreaterThanOrEqual(3)
  s = reducer(s, { type: 'publishing/reuseTop', metric: 'reach', days: 30 })
  const again = s.publishing.ideas.filter(i => i.key.startsWith('recycle-')).map(i => i.key)
  expect(new Set(again).size).toBe(again.length)
})

test('“Reuse my top posts by engagement this month” is Atlas’s reuseTop intent', async () => {
  const { parse } = await import('../../data/command')
  await import('../../app/agents-registry')
  expect(parse('reuse my top posts by engagement this month').intent).toMatchObject({ kind: 'reuseTop', metric: 'er', days: 30 })
  expect(parse('recycle our best posts this week').intent).toMatchObject({ kind: 'reuseTop', metric: 'reach', days: 7 })
})
