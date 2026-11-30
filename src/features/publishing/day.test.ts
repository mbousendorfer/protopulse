import { expect, test } from 'vitest'
import { initialState } from '../../app/state'
import { reducer } from '../../app/reducer'
import { T } from '../../app/time'
import { dayNamed, dayReading, postsOn } from './day'

const NOW = T(8, 12)

test('Atlas reads a day from the state: counts, what waits for Sam, results', () => {
  const s = initialState()
  const sat = dayReading(s, T(0, 0, 4), NOW)
  expect(postsOn(s, T(0, 0, 4)).length).toBe(3)
  expect(sat.text).toMatch(/^3 posts: /)
  expect(sat.text).toContain('The Facebook post needs the promo code.')
  expect(dayReading(s, T(0, 0, -1), NOW).text).toMatch(/reach from what’s published/)
})

test('a quiet day says so; an empty future day names the slot Atlas recommends', () => {
  let s = initialState()
  const empty = Array.from({ length: 30 }, (_, i) => T(0, 0, i + 1)).find(d => !postsOn(s, d).length)!
  const r = dayReading(s, empty, NOW)
  expect(r.text).toMatch(/^Nothing planned/)
  if (r.idea) expect(r.text).toContain('best slot')
  s = reducer(s, { type: 'publishing/noteAdd', day: empty, text: 'Bank holiday', quiet: true })
  expect(dayReading(s, empty, NOW)).toEqual({ text: 'Quiet day: “Bank holiday”. Atlas keeps it empty.' })
})

test('a sentence names a day: today, tomorrow, the next Saturday', () => {
  expect(dayNamed('what’s on today', NOW)).toBe(T(0, 0))
  expect(dayNamed('what’s on tomorrow', NOW)).toBe(T(0, 0, 1))
  expect(dayNamed('what do we have on saturday', NOW)).toBe(T(0, 0, 4))
  expect(dayNamed('what’s on next week', NOW)).toBeUndefined()
})

test('“What’s on Saturday?” is Atlas’s day intent; a request to Claire is not', async () => {
  const { parse } = await import('../../data/command')
  await import('../../app/agents-registry')
  expect(parse('What’s on Saturday?').intent).toMatchObject({ kind: 'day' })
  expect(parse('what do we have tomorrow').intent.kind).toBe('day')
  expect(parse('send saturday’s post to claire').intent.kind).not.toBe('day')
})
