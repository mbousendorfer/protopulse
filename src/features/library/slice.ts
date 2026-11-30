// Juno's media library state: what she wrote on each asset. Atlas's `s.publishing.uploads` / `mediaTags` stay where they are for now.
import type { State } from '../../app/state'
import { actionOf, pushLog } from '../../app/core'
import { SHOOT } from '../../data/library'
import { describe, folderFor, foldersOf, infoOf, libraryOf, placementOf, postFor, tagsFor, toDescribe, toFile, type AssetInfo, type Placement } from './model'
import type { Folder } from '../../data/library'

export type LibraryState = {
  info: Record<string, AssetInfo>
  /** Folders once Sam renamed or added one; until then the seeded FOLDERS. */
  folders?: Folder[]
  /** Where each asset sits, once it moved from where Juno first filed it. */
  placed?: Record<string, Placement>
}
export const initialLibrary = (): LibraryState => ({ info: {} })

export type LibraryAction =
  /** Sam writes or edits the note or the alt text. */
  | { type: 'library/describe'; id: string; note?: string; alt?: string }
  /** Sam keeps what Juno wrote (Draft) or uses her suggestion (Suggest). */
  | { type: 'library/keep'; ids: string[] }
  /** Undo of Juno's Act: her text goes back to a suggestion. */
  | { type: 'library/unwrite'; ids: string[] }
  /** Sam moves assets to a folder (undefined: out of any folder). */
  | { type: 'library/move'; ids: string[]; folder?: string }
  /** Undo of a move: puts each asset back as it was. */
  | { type: 'library/place'; placed: Record<string, Placement> }
  /** Undo of Juno's filing on Act: her folder goes back to a suggestion. */
  | { type: 'library/unfile'; ids: string[] }
  /** Sam names a folder (renames it, or adds it when the id is new). */
  | { type: 'library/folder'; id: string; name: string }
  /** Undo of a new folder: removes it while it's empty. */
  | { type: 'library/folderRemove'; id: string }

const setInfo = (s: State, patch: Record<string, AssetInfo>): State => ({ ...s, library: { ...s.library, info: { ...(s.library.info ?? {}), ...patch } } })

export function reduceLibrary(s: State, a: LibraryAction): State {
  switch (a.type) {
    case 'library/describe': {
      const was = infoOf(s, a.id) ?? { note: '', alt: '', by: 'you' as const, status: 'done' as const }
      const note = a.note?.trim() ?? was.note, alt = a.alt?.trim() ?? was.alt
      if (note === was.note && alt === was.alt && was.status === 'done') return s
      return setInfo(s, { [a.id]: { note, alt, by: 'you', status: 'done' } })
    }
    case 'library/keep': {
      const lib = libraryOf(s)
      const next = setInfo(s, Object.fromEntries(a.ids.flatMap(id => { const i = infoOf(s, id); return i && i.status !== 'done' ? [[id, { ...i, status: 'done' as const }]] : [] })))
      return setPlaced(next, Object.fromEntries(a.ids.flatMap(id => { const m = lib.find(x => x.id === id); const p = m && placementOf(s, m); return p && p.status !== 'done' ? [[id, { ...p, status: 'done' as const }]] : [] })))
    }
    case 'library/unwrite':
      return setInfo(s, Object.fromEntries(a.ids.flatMap(id => { const i = infoOf(s, id); return i?.by === 'juno' ? [[id, { ...i, status: 'suggested' as const }]] : [] })))
    case 'library/move':
      return setPlaced(s, Object.fromEntries(a.ids.map(id => [id, { folder: a.folder, by: 'you' as const, status: 'done' as const }])))
    case 'library/place':
      return setPlaced(s, a.placed)
    case 'library/unfile': {
      const lib = libraryOf(s)
      return setPlaced(s, Object.fromEntries(a.ids.flatMap(id => { const m = lib.find(x => x.id === id); const p = m && placementOf(s, m); return p?.by === 'juno' ? [[id, { ...p, status: 'suggested' as const }]] : [] })))
    }
    case 'library/folder': {
      const name = a.name.trim(), fs = foldersOf(s)
      if (!name || fs.some(f => f.id === a.id && f.name === name)) return s
      return { ...s, library: { ...s.library, folders: fs.some(f => f.id === a.id) ? fs.map(f => (f.id === a.id ? { ...f, name } : f)) : [...fs, { id: a.id, name }] } }
    }
    case 'library/folderRemove':
      return libraryOf(s).some(m => placementOf(s, m)?.folder === a.id) ? s : { ...s, library: { ...s.library, folders: foldersOf(s).filter(f => f.id !== a.id) } }
  }
}

const setPlaced = (s: State, patch: Record<string, Placement>): State => (Object.keys(patch).length ? { ...s, library: { ...s.library, placed: { ...(s.library.placed ?? {}), ...patch } } } : s)

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`

/** Juno's heartbeat on the library: every new asset gets a note and alt text, as her level says. */
export const libraryDue = (s: State) => toDescribe(s).length > 0 || toFile(s).length > 0
export const tickLibrary = (s: State): State => fileNew(describeNew(s))

const statusAt = (level: string): Placement['status'] => (level === 'act' ? 'done' : level === 'draft' ? 'check' : 'suggested')

/** Juno files each new upload in the folder its note, tags or post point to. One she can't place stays at the top. */
function fileNew(s: State): State {
  const ms = toFile(s)
  if (!ms.length) return s
  const level = actionOf(s, 'juno', 'juno-file')?.autonomy ?? 'suggest'
  const fs = foldersOf(s)
  const placed = Object.fromEntries(ms.map(m => [m.id, { folder: folderFor(m, fs, infoOf(s, m.id)?.note, postFor(s, m)), by: 'juno' as const, status: statusAt(level) }]))
  const next = setPlaced(s, placed)
  const filed = ms.filter(m => placed[m.id].folder)
  if (level !== 'act' || !filed.length) return next
  const names = [...new Set(filed.map(m => fs.find(f => f.id === placed[m.id].folder)!.name))]
  return pushLog(next, {
    agent: 'juno', text: `Filed ${plural(filed.length, 'new photo')} in ${names.join(' and ')}`, status: 'done', reason: 'File new assets is set to Act',
    undoMinutes: 10, undoWith: [{ type: 'library/unfile', ids: filed.map(m => m.id) }], link: '/publishing/media',
  })
}

function describeNew(s: State): State {
  const ms = toDescribe(s)
  if (!ms.length) return s
  const level = actionOf(s, 'juno', 'juno-describe')?.autonomy ?? 'suggest'
  const status = statusAt(level)
  const next = setInfo(s, Object.fromEntries(ms.map(m => [m.id, { ...describe(m, postFor(s, m)), by: 'juno' as const, status }])))
  if (level !== 'act') return next
  const ids = ms.map(m => m.id)
  return pushLog(next, {
    agent: 'juno', text: `Described ${plural(ms.length, 'new photo')}: a note and alt text on each`, status: 'done', reason: 'Describe new assets is set to Act',
    undoMinutes: 10, undoWith: [{ type: 'library/unwrite', ids }], link: '/publishing/media',
  })
}

/** Script event: Claire uploads 4 photos from the Trail Week shoot. */
export const shootScript = {
  tag: 'library',
  run: (s: State) => {
    const have = new Set((s.publishing.uploads ?? []).map(m => m.id))
    const add = SHOOT.filter(m => !have.has(m.id)).map(m => ({ ...m, tags: tagsFor(m.title) }))
    return add.length ? { ...s, publishing: { ...s.publishing, uploads: [...add, ...(s.publishing.uploads ?? [])] } } : s
  },
}
