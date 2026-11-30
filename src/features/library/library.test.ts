import { expect, test } from 'vitest'
import { reducer } from '../../app/reducer'
import { initialState, type State } from '../../app/state'
import type { Autonomy } from '../../app/types'
import juno from '../video/agent'
import { altOf, creatorOf, describe, folderOf, foldersOf, infoOf, libraryOf, placementOf, sizeOf, toCheck, toDescribe, toFile } from './model'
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

const levels = (file: Autonomy, describe: Autonomy = 'act') =>
  reducer(reducer(initialState(), { type: 'core/autonomy', agent: 'juno', action: 'juno-file', level: file }), { type: 'core/autonomy', agent: 'juno', action: 'juno-describe', level: describe })
const lib = (s: State) => libraryOf(s)
const inFolder = (s: State, id: string) => lib(s).filter(m => folderOf(s, m) === id).map(m => m.id)

test('seeded photos sit in Juno’s folders: the workshop in Repair, the Trail Week recce in Trail Week', () => {
  const s = initialState()
  expect(inFolder(s, 'f-repair')).toContain('md-07')
  expect(inFolder(s, 'f-trailweek')).toEqual(expect.arrayContaining(['md-01', 'md-20']))
  expect(toFile(s)).toHaveLength(0)
})

test('Act: Juno files the shoot in Trail Week from what her notes say; Undo leaves them at the top with a suggestion', () => {
  let s = shoot(levels('act'))
  expect(inFolder(s, 'f-trailweek')).toEqual(expect.arrayContaining(['md-31', 'md-32', 'md-33', 'md-34']))
  const line = s.log.find(l => /^Filed 4 new photos in Trail Week/.test(l.text))!
  s = reducer(s, { type: 'core/undo', id: line.id })
  expect(inFolder(s, 'f-trailweek')).not.toContain('md-31')
  expect(placementOf(s, lib(s).find(m => m.id === 'md-31')!)).toMatchObject({ folder: 'f-trailweek', status: 'suggested' })
})

test('Draft: filed but waiting; Suggest: left at the top; Keep applies the folder', () => {
  const d = shoot(levels('draft', 'act'))
  expect(toCheck(d).map(m => m.id)).toEqual(expect.arrayContaining(['md-31']))
  let s = shoot(levels('suggest', 'act'))
  expect(folderOf(s, lib(s).find(m => m.id === 'md-31')!)).toBeUndefined()
  s = reducer(s, { type: 'library/keep', ids: ['md-31'] })
  expect(folderOf(s, lib(s).find(m => m.id === 'md-31')!)).toBe('f-trailweek')
})

test('Sam renames, adds and moves; a move undoes back to where it was', () => {
  let s = reducer(initialState(), { type: 'library/folder', id: 'f-life', name: 'Team' })
  expect(foldersOf(s).find(f => f.id === 'f-life')!.name).toBe('Team')
  s = reducer(s, { type: 'core/do', agent: 'juno', do: { type: 'library/move', ids: ['md-07'], folder: 'f-life' }, undo: [{ type: 'library/place', placed: { 'md-07': placementOf(s, lib(s).find(m => m.id === 'md-07')!)! } }], text: 'Moved' })
  expect(inFolder(s, 'f-life')).toContain('md-07')
  s = reducer(s, { type: 'core/undo', id: s.log[0].id })
  expect(inFolder(s, 'f-repair')).toContain('md-07')
  s = reducer(s, { type: 'library/folder', id: 'f-new', name: 'Spring' })
  s = reducer(s, { type: 'library/folderRemove', id: 'f-new' })
  expect(foldersOf(s).some(f => f.id === 'f-new')).toBe(false)
  expect(reducer(s, { type: 'library/folderRemove', id: 'f-repair' })).toBe(s)
})
