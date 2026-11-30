import { expect, test } from 'vitest'
import { initialState } from '../../app/state'
import { advocacyCopies } from './advocacy'

test('one copy per sharing network, the link as given, each passing the Playbook check', () => {
  const url = 'https://fernway.co/trail-week?utm_source=advocacy'
  const out = advocacyCopies(initialState(), { about: 'our Trail Week kit list is out', url })
  expect(out.map(c => c.network)).toEqual(['linkedin', 'facebook', 'x'])
  for (const c of out) expect(c.text).toContain(url)
  expect(out[0].text).toMatch(/^Our Trail Week kit list is out\./)
})

test('a banned word keeps the copy out', () => {
  expect(advocacyCopies(initialState(), { about: 'the cheap way to pack', url: 'https://fernway.co' })).toEqual([])
})
