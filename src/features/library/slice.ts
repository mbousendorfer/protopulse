// Juno's media library state: what she wrote on each asset. Atlas's `s.publishing.uploads` / `mediaTags` stay where they are for now.
import type { State } from '../../app/state'
import { actionOf, agentOf, now, pushLog } from '../../app/core'
import { DAY } from '../../app/time'
import { SHOOT } from '../../data/library'
import { LONG_VIDEO, unusedIdea, worthAPost, assetsOf, conversionOf, describe, fileSize, folderFor, foldersOf, infoOf, lengthOf, placementOf, postFor, tagsFor, toDescribe, toFile, type AssetInfo, type Placement } from './model'
import { RAW_VIDEO, type Folder, type Media } from '../../data/library'
import { TRANSCRIPT } from '../../data/video'
import { reduceVideo, videoEvent } from '../video/slice'
import { makeIdea } from '../publishing/ideasModel'
import { reducePublishing } from '../publishing/slice'

export type LibraryState = {
  info: Record<string, AssetInfo>
  /** Folders once Sam renamed or added one; until then the seeded FOLDERS. */
  folders?: Folder[]
  /** Where each asset sits, once it moved from where Juno first filed it. */
  placed?: Record<string, Placement>
  /** Videos added to the library, newest first. */
  videos?: Media[]
  /** Unused photos Juno already sent to Atlas's ideas: she doesn't send them twice. */
  sent?: string[]
  /** When Juno last sent some on her own (Act): once a week at most. */
  sentAt?: number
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
  /** A video lands in the library (`blob`: the file, playable this session). Juno converts it and, if long, cuts it in Video. */
  | { type: 'library/addVideo'; media: Media; blob?: string }
  /** Unused photos go to Atlas's ideas (Sam's click on Suggest, Juno's on Act). */
  | { type: 'library/toAtlas'; ids: string[]; by: 'juno' | 'you' }
  /** Tags on several assets at once (bulk Add tag, and its Undo). */
  | { type: 'library/tags'; set: Record<string, string[]> }
  /** Undo: the ideas leave Atlas's list while nobody touched them. */
  | { type: 'library/unsend'; ids: string[] }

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
      const lib = assetsOf(s)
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
      const lib = assetsOf(s)
      return setPlaced(s, Object.fromEntries(a.ids.flatMap(id => { const m = lib.find(x => x.id === id); const p = m && placementOf(s, m); return p?.by === 'juno' ? [[id, { ...p, status: 'suggested' as const }]] : [] })))
    }
    case 'library/folder': {
      const name = a.name.trim(), fs = foldersOf(s)
      if (!name || fs.some(f => f.id === a.id && f.name === name)) return s
      return { ...s, library: { ...s.library, folders: fs.some(f => f.id === a.id) ? fs.map(f => (f.id === a.id ? { ...f, name } : f)) : [...fs, { id: a.id, name }] } }
    }
    case 'library/tags':
      return Object.entries(a.set).reduce((x, [id, tags]) => reducePublishing(x, { type: 'publishing/mediaTags', id, tags }), s)
    case 'library/toAtlas':
      return toAtlas(s, a.ids, a.by)
    case 'library/unsend': {
      const keys = new Set(a.ids.map(id => `unused-${id}`))
      return { ...s, library: { ...s.library, sent: (s.library.sent ?? []).filter(id => !a.ids.includes(id)) }, publishing: { ...s.publishing, ideas: s.publishing.ideas.filter(i => !(keys.has(i.key) && i.status === 'new')) } }
    }
    case 'library/addVideo':
      return addVideo(s, a.media, a.blob)
    case 'library/folderRemove':
      return assetsOf(s).some(m => placementOf(s, m)?.folder === a.id) ? s : { ...s, library: { ...s.library, folders: foldersOf(s).filter(f => f.id !== a.id) } }
  }
}

const setPlaced = (s: State, patch: Record<string, Placement>): State => (Object.keys(patch).length ? { ...s, library: { ...s.library, placed: { ...(s.library.placed ?? {}), ...patch } } } : s)

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`

/** Juno's heartbeat on the library: every new asset gets a note and alt text, as her level says. */
export const libraryDue = (s: State) => toDescribe(s).length > 0 || toFile(s).length > 0 || unusedDue(s)
export const tickLibrary = (s: State): State => sendUnused(fileNew(describeNew(s)))

/** On Act, Juno sends the photos worth a post to Atlas herself. */
const unusedDue = (s: State) => actionOf(s, 'juno', 'juno-unused')?.autonomy === 'act' && now(s) - (s.library.sentAt ?? -Infinity) >= 7 * DAY && worthAPost(s, now(s)).length > 0
const sendUnused = (s: State) => (unusedDue(s) ? toAtlas(s, worthAPost(s, now(s)).map(x => x.media.id), 'juno') : s)

/** Ideas for Atlas, one per unused photo, in his list as any other idea; one journal line with Undo. */
function toAtlas(s: State, ids: string[], by: 'juno' | 'you'): State {
  const picks = worthAPost(s, now(s)).filter(x => ids.includes(x.media.id))
  if (!picks.length) return s
  const ideas = picks.map(x => makeIdea(unusedIdea(s, x.media, x.pillar), 'continuous', now(s), `idea-unused-${x.media.id}`))
  const next: State = { ...s, library: { ...s.library, sent: [...(s.library.sent ?? []), ...picks.map(x => x.media.id)], sentAt: by === 'juno' ? now(s) : s.library.sentAt }, publishing: { ...s.publishing, ideas: [...ideas, ...s.publishing.ideas] } }
  return pushLog(next, {
    agent: 'juno', status: 'done', link: '/publishing/ideas', undoMinutes: 10, undoWith: [{ type: 'library/unsend', ids: picks.map(x => x.media.id) }],
    text: `Sent ${picks.length === 1 ? `“${picks[0].media.title}”` : `${picks.length} unused photos`} to Atlas’s ideas`,
    reason: by === 'juno' ? 'Suggest unused photos is set to Act' : 'Your call from Media',
  })
}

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
    undoMinutes: 10, undoWith: [{ type: 'library/unfile', ids: filed.map(m => m.id) }], link: '/publishing/media', assets: filed.map(m => m.id),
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
    undoMinutes: 10, undoWith: [{ type: 'library/unwrite', ids }], link: '/publishing/media', assets: ids,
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

/**
 * A video in the library: Juno converts it to MP4 under the networks' weight limit (one journal line, nothing to undo:
 * the original isn't touched), and a video long enough to clip also goes to Video, where she cuts it as for any upload.
 */
export function addVideo(s: State, media: Media, blob?: string): State {
  if ((s.library.videos ?? []).some(m => m.id === media.id)) return s
  const conv = conversionOf(`${media.title}.${(media.from ?? 'mp4').toLowerCase()}`, media.size ?? 0)
  let m: Media = { ...media, from: conv.from, size: conv.size }
  let next: State = s
  // Already cut in Video (the same file came from YouTube): the asset points to it, nothing is cut twice.
  const known = !!m.source && s.video.sources.some(x => x.id === m.source)
  const clipIt = !known && (m.duration ?? 0) > LONG_VIDEO && s.video.kit.watchUploads && agentOf(s, 'juno').status === 'on'
  if (known) { /* keep m.source */ } else if (clipIt) {
    // Claire's raw GR20 file is the real sample video; a file of yours plays as uploaded, with the sample transcript.
    next = m.source && TRANSCRIPT[m.source] ? videoEvent(next, m.source, true) : reduceVideo(next, { type: 'video/addUpload', name: `${m.title}.mp4`, blob: blob ?? '' })
    m = { ...m, source: m.source && TRANSCRIPT[m.source] ? m.source : next.video.sources[0]?.id }
  } else m = { ...m, source: undefined }
  next = { ...next, library: { ...next.library, videos: [m, ...(next.library.videos ?? [])] } }
  const did = [conv.from && `converted it from ${conv.from} to MP4`, conv.size < (media.size ?? 0) && `compressed it from ${fileSize(media.size!)} to ${fileSize(conv.size)}`].filter(Boolean)
  if (did.length || clipIt) {
    next = pushLog(next, {
      agent: 'juno', status: 'done', link: clipIt || known ? '/video/sources' : '/publishing/media', assets: [m.id],
      text: `“${m.title}”: ${did.length ? `${did.join(' and ')}, so every network takes it` : 'added to Media'}${clipIt ? `. It’s ${lengthOf(m)} long: I’m cutting clips from it in Video` : known ? '. Its clips are already in Video' : ''}`,
      reason: did.length ? 'Networks take MP4 videos under 512 MB' : 'Clip new uploads is on',
    })
  }
  return next
}

/** Script event: Claire drops her raw GR20 rain test, a 1.4 GB MOV, in the library. */
export const rawVideoScript = {
  tag: 'library',
  run: (s: State) => {
    const words = TRANSCRIPT.gr20?.words ?? []
    return addVideo(s, { ...RAW_VIDEO, duration: Math.round(words[words.length - 1]?.e ?? 252), added: new Date(now(s)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) })
  },
}
