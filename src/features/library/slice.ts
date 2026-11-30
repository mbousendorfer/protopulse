// Juno's media library state: what she wrote on each asset. Atlas's `s.publishing.uploads` / `mediaTags` stay where they are for now.
import type { State } from '../../app/state'
import { actionOf, pushLog } from '../../app/core'
import { SHOOT } from '../../data/library'
import { describe, infoOf, postFor, tagsFor, toDescribe, type AssetInfo } from './model'

export type LibraryState = { info: Record<string, AssetInfo> }
export const initialLibrary = (): LibraryState => ({ info: {} })

export type LibraryAction =
  /** Sam writes or edits the note or the alt text. */
  | { type: 'library/describe'; id: string; note?: string; alt?: string }
  /** Sam keeps what Juno wrote (Draft) or uses her suggestion (Suggest). */
  | { type: 'library/keep'; ids: string[] }
  /** Undo of Juno's Act: her text goes back to a suggestion. */
  | { type: 'library/unwrite'; ids: string[] }

const setInfo = (s: State, patch: Record<string, AssetInfo>): State => ({ ...s, library: { ...s.library, info: { ...(s.library.info ?? {}), ...patch } } })

export function reduceLibrary(s: State, a: LibraryAction): State {
  switch (a.type) {
    case 'library/describe': {
      const was = infoOf(s, a.id) ?? { note: '', alt: '', by: 'you' as const, status: 'done' as const }
      const note = a.note?.trim() ?? was.note, alt = a.alt?.trim() ?? was.alt
      if (note === was.note && alt === was.alt && was.status === 'done') return s
      return setInfo(s, { [a.id]: { note, alt, by: 'you', status: 'done' } })
    }
    case 'library/keep':
      return setInfo(s, Object.fromEntries(a.ids.flatMap(id => { const i = infoOf(s, id); return i && i.status !== 'done' ? [[id, { ...i, status: 'done' as const }]] : [] })))
    case 'library/unwrite':
      return setInfo(s, Object.fromEntries(a.ids.flatMap(id => { const i = infoOf(s, id); return i?.by === 'juno' ? [[id, { ...i, status: 'suggested' as const }]] : [] })))
  }
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`

/** Juno's heartbeat on the library: every new asset gets a note and alt text, as her level says. */
export const libraryDue = (s: State) => toDescribe(s).length > 0
export function tickLibrary(s: State): State {
  const ms = toDescribe(s)
  if (!ms.length) return s
  const level = actionOf(s, 'juno', 'juno-describe')?.autonomy ?? 'suggest'
  const status = level === 'act' ? 'done' : level === 'draft' ? 'check' : 'suggested'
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
