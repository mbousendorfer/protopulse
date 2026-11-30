import { expect, test } from 'vitest'
import { reducer } from '../../app/reducer'
import { initialState, type State } from '../../app/state'
import type { Autonomy } from '../../app/types'
import juno from '../video/agent'
import { altOf, creatorOf, describe, infoOf, sizeOf, toCheck, toDescribe } from './model'
import { shootScript } from './slice'
import { MEDIA } from '../../data/library'

const at = (level: Autonomy) => reducer(initialState(), { type: 'core/autonomy', agent: 'juno', action: 'juno-describe', level })
const shoot = (s: State) => { const t = shootScript.run(s); return juno.tick!(t, 0) }

test('seeded photos already carry Juno’s note and alt text; nothing waits', () => {
  const s = initialState()
  expect(toDescribe(s)).toHaveLength(0)
  expect(infoOf(s, 'md-07')?.note).toMatch(/Annecy repair workshop/)
  expect(altOf(s, 'workshop')).toMatch(/sewing machine/)
})

test('Act: Juno describes the 4 shoot photos, one journal line; Undo turns them back into suggestions', () => {
  let s = shoot(at('act'))
  const ids = ['md-31', 'md-32', 'md-33', 'md-34']
  expect(ids.every(id => infoOf(s, id)?.status === 'done' && infoOf(s, id)?.by === 'juno')).toBe(true)
  const line = s.log.find(l => /^Described 4 new photos/.test(l.text))!
  expect(line).toBeDefined()
  s = reducer(s, { type: 'core/undo', id: line.id })
  expect(ids.every(id => infoOf(s, id)?.status === 'suggested')).toBe(true)
  expect(juno.due!(s, 0)).toBe(false)
})

test('Draft: written but waiting for Sam; Keep clears them', () => {
  let s = shoot(at('draft'))
  expect(toCheck(s)).toHaveLength(4)
  expect(s.log.some(l => /^Described/.test(l.text))).toBe(false)
  s = reducer(s, { type: 'library/keep', ids: toCheck(s).map(m => m.id) })
  expect(toCheck(s)).toHaveLength(0)
})

test('Suggest: nothing applied, the composer gets no alt text until Sam uses it; Sam’s edit is his', () => {
  let s = shoot(at('suggest'))
  expect(infoOf(s, 'md-31')?.status).toBe('suggested')
  expect(altOf(s, 'ridge')).toBeUndefined()
  s = reducer(s, { type: 'library/describe', id: 'md-31', alt: 'Hikers on the Aiguillette ridge.' })
  expect(infoOf(s, 'md-31')).toMatchObject({ by: 'you', status: 'done', alt: 'Hikers on the Aiguillette ridge.' })
})

test('an upload of yours is described from its post; details are stable', () => {
  const s = initialState()
  const post = s.publishing.posts.find(p => p.id === 'p-repair')!
  const up = { id: 'md-x', name: 'data:image/jpeg;base64,AAAA', title: 'zip fix', tags: ['Repair', 'Upload'], rights: 'Fernway · uploaded by you', used: 0, added: '30 Nov' }
  expect(describe(up, post).note).toMatch(/^Your upload for “/)
  expect(creatorOf(up)).toBe('Sam Rivera')
  expect(creatorOf(MEDIA[1])).toBe('@julien_trail')
  expect(sizeOf(MEDIA[0])).toBe(sizeOf(MEDIA[0]))
})
