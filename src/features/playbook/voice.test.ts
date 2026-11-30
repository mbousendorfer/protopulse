import { expect, test } from 'vitest'
import { reducer } from '../../app/reducer'
import { initialState } from '../../app/state'
import { brandOf } from './slice'

test('the voice profile says where it was read', () => {
  const b = brandOf(initialState())
  expect(b.voice).toMatch(/Warm/)
  expect(b.voiceFrom).toMatch(/Instagram/)
})

test('Re-read the website: only what the Playbook lacks comes back; Add makes it a rule (undoable), No keeps it out next time', () => {
  let s = reducer(initialState(), { type: 'playbook/reread' })
  const found = s.playbook.read!.found
  expect(found.some(f => /first name/.test(f.text))).toBe(false)
  expect(found.length).toBe(3)
  const n = s.playbook.rules.length
  s = reducer(s, { type: 'playbook/found', text: found[0].text, add: true })
  expect(s.playbook.rules.length).toBe(n + 1)
  expect(s.playbook.rules[0].origin).toMatch(/Re-read from/)
  const undone = reducer(s, { type: 'core/undo', id: s.log[0].id })
  expect(undone.playbook.rules.length).toBe(n)
  s = reducer(s, { type: 'playbook/found', text: found[1].text, add: false })
  s = reducer(s, { type: 'playbook/reread' })
  expect(s.playbook.read!.found.map(f => f.text)).toEqual([found[2].text])
})
