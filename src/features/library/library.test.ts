import { expect, test } from 'vitest'
import { reducer } from '../../app/reducer'
import { initialState, type State } from '../../app/state'
import type { Autonomy } from '../../app/types'
import juno from '../video/agent'
import { now } from '../../app/core'
import { historyOf, postsUsing, folderPick, sortAssets, worthAPost, MAX_VIDEO_KB, altOf, conversionOf, kindOfFile, creatorOf, describe, folderOf, foldersOf, infoOf, libraryOf, placementOf, sizeOf, toCheck, toDescribe, toFile } from './model'
import { rawVideoScript, shootScript } from './slice'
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

test('upload errors are named: a PDF is refused with what Juno takes; a MOV is a video', () => {
  expect(kindOfFile({ name: 'brief.pdf', type: 'application/pdf' })).toMatchObject({ error: expect.stringMatching(/isn’t a photo or a video.*MP4, MOV/) })
  expect(kindOfFile({ name: 'raw.MOV', type: '' })).toEqual({ kind: 'video' })
  expect(conversionOf('raw.mov', 1_468_006)).toEqual({ from: 'MOV', size: Math.round(1_468_006 * 0.3) })
  expect(conversionOf('clip.mp4', 20_000)).toEqual({ from: undefined, size: 20_000 })
})

test('Claire’s raw MOV: converted, compressed under 512 MB, filed, and cut in Video as a source', () => {
  let s = rawVideoScript.run(initialState())
  s = juno.tick!(s, 0)
  const v = s.library.videos![0]
  expect(v).toMatchObject({ id: 'md-v1', from: 'MOV', source: 'gr20' })
  expect(v.size!).toBeLessThan(MAX_VIDEO_KB)
  expect(s.video.sources.some(x => x.id === 'gr20')).toBe(true)
  expect(s.log.find(l => /^“GR20 rain test”: converted it from MOV to MP4 and compressed it/.test(l.text))?.text).toMatch(/cutting clips from it in Video/)
  expect(libraryOf(s).some(m => m.id === 'md-v1')).toBe(false) // Atlas's photo picker stays photos only
  expect(folderOf(s, v)).toBe('f-trailweek')
  // The same file again doesn't cut twice.
  expect(rawVideoScript.run(s)).toBe(s)
})

test('a short video of yours is just converted; no Video source', () => {
  const s = reducer(initialState(), { type: 'library/addVideo', media: { id: 'md-y', name: 'video:md-y', title: 'quick tip', tags: ['Upload'], rights: 'Fernway · uploaded by you', used: 0, added: '30 Nov', kind: 'video', duration: 40, size: 30_000, from: 'WEBM' } })
  expect(s.library.videos![0].source).toBeUndefined()
  expect(s.video.sources).toHaveLength(initialState().video.sources.length)
  expect(s.log[0].text).toMatch(/converted it from WEBM to MP4/)
})

test('sort and never used: newest first; Juno’s two unused photos worth a post', () => {
  const s = initialState()
  const t = now(s)
  expect(sortAssets(libraryOf(s), 'newest', t)[0].added).toBe('22 Nov')
  expect(sortAssets(libraryOf(s), 'name', t)[0].title).toBe('Aiguilles Rouges at dusk')
  expect(worthAPost(s, t).map(x => [x.media.id, x.pillar])).toEqual([['md-11', 'Trail stories'], ['md-14', 'Trail stories']])
})

test('send unused photos to Atlas: two ideas in his list, one journal line; Undo takes them back; Act sends alone', () => {
  let s = reducer(initialState(), { type: 'library/toAtlas', ids: ['md-11', 'md-14'], by: 'you' })
  expect(s.publishing.ideas.filter(i => i.key.startsWith('unused-')).map(i => i.media)).toEqual(['camp', 'river'])
  expect(worthAPost(s, now(s)).map(x => x.media.id)).not.toContain('md-11')
  s = reducer(s, { type: 'core/undo', id: s.log.find(l => /^Sent 2 unused photos/.test(l.text))!.id })
  expect(s.publishing.ideas.some(i => i.key.startsWith('unused-'))).toBe(false)
  let a = reducer(initialState(), { type: 'core/autonomy', agent: 'juno', action: 'juno-unused', level: 'act' })
  expect(juno.due!(a, now(a))).toBe(true)
  a = juno.tick!(a, now(a))
  expect(a.publishing.ideas.filter(i => i.key.startsWith('unused-'))).toHaveLength(2)
  expect(juno.due!(a, now(a))).toBe(false)
})

test('bulk: Juno’s folder pick for a selection; tags on several files undo together', () => {
  const s0 = shoot(levels('suggest', 'act'))
  const shootMs = lib(s0).filter(m => m.id.startsWith('md-3') && +m.id.slice(3) >= 31)
  expect(folderPick(s0, shootMs)).toBe('f-trailweek')
  let s = reducer(s0, { type: 'core/do', agent: 'juno', do: { type: 'library/tags', set: { 'md-31': ['Trail Week'], 'md-32': ['Trail Week'] } }, undo: [{ type: 'library/tags', set: { 'md-31': [], 'md-32': [] } }], text: 'Tagged' })
  expect(lib(s).find(m => m.id === 'md-32')!.tags).toEqual(['Trail Week'])
  s = reducer(s, { type: 'core/undo', id: s.log[0].id })
  expect(lib(s).find(m => m.id === 'md-32')!.tags).toEqual([])
})

test('used by and history: the posts using a photo; Juno’s and Sam’s journal lines about it', () => {
  let s = shoot(levels('act'))
  expect(historyOf(s, 'md-31').map(l => l.text)).toEqual(expect.arrayContaining([expect.stringMatching(/^Described 4/), expect.stringMatching(/^Filed 4/)]))
  s = reducer(s, { type: 'core/do', agent: 'juno', do: { type: 'library/move', ids: ['md-31'], folder: 'f-life' }, undo: [{ type: 'library/place', placed: { 'md-31': { folder: 'f-trailweek', by: 'juno', status: 'done' } } }], text: 'Moved “IMG_4102” to Lifestyle and team' })
  expect(historyOf(s, 'md-31')[0].text).toMatch(/^Moved/)
  expect(historyOf(s, 'md-32').some(l => /^Moved/.test(l.text))).toBe(false)
  const workshop = lib(s).find(m => m.id === 'md-07')!
  expect(postsUsing(s, workshop).every(p => p.media === 'workshop')).toBe(true)
})
