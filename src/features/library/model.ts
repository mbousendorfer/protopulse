// The media library (Juno's): what's in it, its tags, search, licences that end, and the photo a post would use.
// Atlas reads `libraryOf` and `pickVisual`; keep their signatures.
import type { State } from '../../app/state'
import { DAY } from '../../app/time'
import { DESCRIPTIONS, FOLDERS, MEDIA, type Folder, type Media } from '../../data/library'
import { pillarFamily, type Pillar, type Post } from '../../data/publishing'
import type { IdeaSeed } from '../../data/ideas'
import type { LogEntry } from '../../app/types'

declare module '../../app/types' {
  interface LogEntry {
    /** Library assets a journal line is about: their panel lists it in History. */
    assets?: string[]
  }
}

/** The library: what you uploaded first, then the seeded photos. */
export const libraryOf = (s: State): Media[] =>
  [...(s.publishing.uploads ?? []), ...MEDIA].map(m => (s.publishing.mediaTags?.[m.id] ? { ...m, tags: s.publishing.mediaTags[m.id] } : m))

const PILLAR_TAGS: Record<Pillar, string[]> = {
  'Repair & care': ['Repair', 'Behind the scenes'], 'Gear that lasts': ['Product'], 'Trail stories': ['Trail', 'Landscape'], Community: ['UGC'],
}
/** Rights Atlas can publish: ours, or a creator/UGC permission. A licence that ended before `now` is out. */
export function usable(m: Media, now: number) {
  if (/stock/i.test(m.rights)) return false
  const until = m.rights.match(/until (\w{3}) (\d{4})/)
  return !until || new Date(`1 ${until[1]} ${until[2]}`).getTime() + 31 * 86_400_000 > now
}
const words = (t: string) => new Set(t.toLowerCase().match(/[a-z]{4,}/g) ?? [])

/** The photo Atlas would pick for a post: same pillar tags, then shared words, least used first. Undefined if nothing fits. */
export function pickVisual(p: Post, library: Media[], now: number): Media | undefined {
  const tags = PILLAR_TAGS[pillarFamily(p.pillar)]
  const w = words(p.text)
  const score = (m: Media) => m.tags.filter(t => tags.includes(t)).length * 2 + [...words(`${m.title} ${m.tags.join(' ')}`)].filter(x => w.has(x) || w.has(`${x}s`) || w.has(x.replace(/s$/, ''))).length * 3
  const ranked = library.filter(m => usable(m, now)).map(m => ({ m, n: score(m) })).filter(x => x.n > 0)
    .sort((a, b) => b.n - a.n || a.m.used - b.m.used)
  return ranked[0]?.m
}

/** An uploaded image, scaled down so it fits in the saved state. */
export function readImage(f: File): Promise<string> {
  return new Promise((ok, ko) => {
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, 640 / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(img.src)
      ok(c.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = () => ko(new Error('not an image'))
    img.src = URL.createObjectURL(f)
  })
}

const PILLAR_TAG: Record<Post['pillar'], string> = { 'Repair & care': 'Repair', 'Gear that lasts': 'Product', 'Trail stories': 'Trail', Community: 'UGC' }

/** Tags an upload gets: the library's tags its file name mentions, the pillar of the post it illustrates, and Upload. */
export function tagsFor(title: string, post?: Post): string[] {
  const words = title.toLowerCase()
  const known = [...new Set(MEDIA.flatMap(m => m.tags))].filter(t => words.includes(t.toLowerCase()) || words.includes(t.toLowerCase().replace(/s$/, '')))
  return [...new Set([...known, ...(post ? [PILLAR_TAG[pillarFamily(post.pillar)]] : []), 'Upload'])]
}

/** Media matching a search: title, tags or rights. */
export const search = (list: Media[], q: string) => {
  const t = q.trim().toLowerCase()
  return t ? list.filter(m => `${m.title} ${m.tags.join(' ')} ${m.rights}`.toLowerCase().includes(t)) : list
}

/** When a creator licence ends: the last day of the month it names. */
export function licenceEnds(m: Media): number | undefined {
  const u = m.rights.match(/until (\w{3}) (\d{4})/)
  if (!u) return
  const d = new Date(`1 ${u[1]} ${u[2]}`)
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59).getTime()
}

export type Expiring = { media: Media; ends: number; posts: Post[]; swap?: Media }
const SOON = 60 * DAY

/** Licences ending within 60 days that a post still to go out uses, with the photo Atlas would put instead. */
export function expiring(s: State, now: number): Expiring[] {
  const lib = libraryOf(s)
  return lib.flatMap(m => {
    const ends = licenceEnds(m)
    if (!ends || ends - now > SOON || ends < now) return []
    const posts = s.publishing.posts.filter(p => p.media === m.name && p.at > now && ['scheduled', 'needs', 'unapproved', 'paused'].includes(p.status))
    if (!posts.length) return []
    const swap = lib.filter(x => x.name !== m.name && usable(x, now) && !licenceEnds(x)).map(x => ({ x, n: x.tags.filter(t => m.tags.includes(t)).length })).sort((a, b) => b.n - a.n || a.x.used - b.x.used)[0]?.x
    return [{ media: m, ends, posts, swap }]
  })
}

const handled = (s: State, name: string) =>
  s.handoffs.some(h => h.topic === 'Licence' && h.ref === name) || s.desk.done.some(x => x.h?.topic === 'Licence' && x.h.ref === name)
  || s.log.some(l => l.restore?.some(h => h.topic === 'Licence' && h.ref === name))

/** Licences Atlas hasn't raised yet. */
export const licencesToRaise = (s: State, now: number) => expiring(s, now).filter(e => e.swap && !handled(s, e.media.name))

/* ---------- Asset details, notes and alt text (Juno) ---------- */

/** What Juno wrote on an asset. `check`: written on Draft, waits for Sam. `suggested`: on Suggest (or undone), not applied. */
export type AssetInfo = { note: string; alt: string; by: 'juno' | 'you'; status: 'done' | 'check' | 'suggested' }

/** The seeded photos: Juno described them over the past month. The state only keeps what changed since. */
const SEED_INFO: Record<string, AssetInfo> = Object.fromEntries(MEDIA.map(m => [m.id, { ...DESCRIPTIONS[m.id], by: 'juno', status: 'done' }]))
export const infoOf = (s: State, id: string): AssetInfo | undefined => s.library.info?.[id] ?? SEED_INFO[id]

/** The post an upload was made for (Media › « Upload the post's visual »). */
export const postFor = (s: State, m: Media) => s.publishing.posts.find(p => p.media === m.name)

/** Every asset of the library: Juno's videos first, then the photos (`libraryOf`, which Atlas reads, stays photos only). */
export const assetsOf = (s: State): Media[] => [...(s.library.videos ?? []).map(m => (s.publishing.mediaTags?.[m.id] ? { ...m, tags: s.publishing.mediaTags[m.id] } : m)), ...libraryOf(s)]
const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`
export const lengthOf = (m: Media) => (m.duration !== undefined ? mmss(m.duration) : undefined)

/** Juno's note and alt text. A photo she has seen (seed, shoot) has hers; a file of yours is read from its name and its post. */
export function describe(m: Media, post?: Post): { note: string; alt: string } {
  const known = DESCRIPTIONS[m.id]
  if (known) return known
  const what = post ? ` for “${post.text.length > 48 ? `${post.text.slice(0, 47).replace(/\s\S*$/, '')}…` : post.text}”` : ''
  const tags = m.tags.filter(x => x !== 'Upload')
  if (m.kind === 'video') return { note: `Your video${what}, ${lengthOf(m) ?? 'length unknown'}, added ${m.added}.`, alt: `Video: ${m.title}.` }
  return { note: `Your upload${what}, added ${m.added}.${tags.length ? ` Shows ${tags.join(', ').toLowerCase()}.` : ''}`, alt: `Photo: ${m.title}.` }
}

/** Assets Juno hasn't described yet. */
export const toDescribe = (s: State) => assetsOf(s).filter(m => !infoOf(s, m.id))
/** What Juno did that waits for Sam (Draft): a note and alt text, a folder, or both. */
export const toCheck = (s: State) => assetsOf(s).filter(m => infoOf(s, m.id)?.status === 'check' || placementOf(s, m)?.status === 'check')

/** Who added it: the teammate, else the creator the rights name, else you or the studio. */
export const creatorOf = (m: Media) => m.creator ?? m.rights.match(/@[\w.]+/)?.[0] ?? (/uploaded by you/i.test(m.rights) ? 'Sam Rivera' : 'Fernway studio')
/** Size in KB: given, read from the uploaded image, or a stable figure for a seeded photo. */
export const sizeOf = (m: Media) => m.size ?? (m.name.startsWith('data:') ? Math.round((m.name.length * 3) / 4 / 1024) : 900 + ([...m.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 2600))
export const fileSize = (kb: number) => (kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`)
/** The alt text of the photo a post uses, once applied (contract read by Atlas's composer). */
export const altOf = (s: State, name: string) => { const m = libraryOf(s).find(x => x.name === name); const i = m && infoOf(s, m.id); return i && i.status !== 'suggested' ? i.alt : undefined }

/* ---------- Folders (Juno files, Sam renames and moves) ---------- */

/** Where an asset sits. `folder` undefined: Juno couldn't tell, it stays at the top. Statuses as for AssetInfo. */
export type Placement = { folder?: string; by: 'juno' | 'you'; status: 'done' | 'check' | 'suggested' }

export const foldersOf = (s: State): Folder[] => s.library.folders ?? FOLDERS

const BY_TAG: [string, string][] = [['Trail Week', 'f-trailweek'], ['Repair', 'f-repair'], ['Product', 'f-products'], ['UGC', 'f-community'], ['Behind the scenes', 'f-life'], ['Lifestyle', 'f-life'], ['Landscape', 'f-landscapes'], ['Winter', 'f-landscapes'], ['Camp', 'f-landscapes'], ['Trail', 'f-landscapes']]
const BY_PILLAR: Record<Pillar, string> = { 'Repair & care': 'f-repair', 'Gear that lasts': 'f-products', 'Trail stories': 'f-landscapes', Community: 'f-community' }

/** Juno's folder for an asset: a folder its title or her note names, then its tags, then the pillar of its post. */
export function folderFor(m: Media, folders: Folder[], note = '', post?: Post): string | undefined {
  const text = `${m.title} ${note}`.toLowerCase()
  const has = (id: string) => folders.some(f => f.id === id)
  return folders.find(f => text.includes(f.name.toLowerCase()))?.id
    ?? BY_TAG.find(([tag, id]) => m.tags.includes(tag) && has(id))?.[1]
    ?? (post && has(BY_PILLAR[pillarFamily(post.pillar)]) ? BY_PILLAR[pillarFamily(post.pillar)] : undefined)
}

/** The seeded photos: Juno filed them when they came in. The state only keeps moves since. */
const SEED_PLACED: Record<string, Placement> = Object.fromEntries(MEDIA.map(m => [m.id, { folder: folderFor(m, FOLDERS, DESCRIPTIONS[m.id]?.note), by: 'juno', status: 'done' }]))
export const placementOf = (s: State, m: Media): Placement | undefined => s.library.placed?.[m.id] ?? SEED_PLACED[m.id]
/** The folder an asset is in, once applied (a suggestion leaves it at the top). */
export const folderOf = (s: State, m: Media) => { const p = placementOf(s, m); return p && p.status !== 'suggested' ? p.folder : undefined }
/** Uploads Juno hasn't filed yet. */
export const toFile = (s: State) => assetsOf(s).filter(m => !placementOf(s, m))

/* ---------- Upload: photos and videos, conversion, named errors ---------- */

const VIDEO_EXT = /\.(mp4|mov|m4v|webm|avi|mkv)$/i
/** What a dropped file is, or the error Juno names with what she takes. */
export function kindOfFile(f: { name: string; type: string }): { kind: 'photo' | 'video' } | { error: string } {
  if (f.type.startsWith('image/')) return { kind: 'photo' }
  if (f.type.startsWith('video/') || VIDEO_EXT.test(f.name)) return { kind: 'video' }
  return { error: `“${f.name}” isn’t a photo or a video. Juno takes photos (JPG, PNG, WebP, HEIC) and videos (MP4, MOV, WebM).` }
}

/** The most any network you post to takes for one video (X: 512 MB). Above it, Juno compresses. */
export const MAX_VIDEO_KB = 512 * 1024
/** What Juno does to an imported video so every network takes it: MP4, and under MAX_VIDEO_KB. */
export function conversionOf(name: string, kb: number): { from?: string; size: number } {
  const ext = name.match(/\.(\w+)$/)?.[1]?.toUpperCase()
  return { from: ext && ext !== 'MP4' ? ext : undefined, size: kb > MAX_VIDEO_KB ? Math.round(kb * 0.3) : kb }
}
/** A video long enough to cut clips from (longer than the longest clip the guardrail allows). */
export const LONG_VIDEO = 90

/** A frame and the length of a video file, read in the browser. */
export function readVideo(f: File): Promise<{ poster: string; duration: number; blob: string }> {
  return new Promise((ok, ko) => {
    const v = document.createElement('video')
    const blob = URL.createObjectURL(f)
    v.muted = true; v.preload = 'metadata'; v.src = blob
    v.onloadedmetadata = () => { v.currentTime = Math.min(1, v.duration / 2) }
    v.onseeked = () => {
      const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight, 1))
      const c = document.createElement('canvas')
      c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k)
      c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height)
      ok({ poster: c.toDataURL('image/jpeg', 0.8), duration: v.duration, blob })
    }
    v.onerror = () => ko(new Error('not a video'))
  })
}

/* ---------- Sort, filters, never used ---------- */

/** How many posts use it: past posts counted on the asset, plus the ones still to go out. */
/** Posts point at a photo by its name; two seeded photos can share one, and the first in the library owns the posts. */
const owns = (s: State, m: Media) => assetsOf(s).find(x => x.name === m.name)?.id === m.id
export const useCountOf = (s: State, m: Media) => m.used + (owns(s, m) ? s.publishing.posts.filter(p => p.media === m.name && p.status !== 'published').length : 0)
/** When it was added, app time: "12 Nov" read in the demo's year. */
export const addedAt = (m: Media, now: number) => new Date(`${m.added} ${new Date(now).getFullYear()}`).getTime() || 0

export type Sort = 'newest' | 'oldest' | 'name' | 'size'
export const SORT_LABEL: Record<Sort, string> = { newest: 'Newest first', oldest: 'Oldest first', name: 'Name', size: 'Largest first' }
export function sortAssets(list: Media[], sort: Sort, now: number): Media[] {
  const by: Record<Sort, (a: Media, b: Media) => number> = {
    newest: (a, b) => addedAt(b, now) - addedAt(a, now), oldest: (a, b) => addedAt(a, now) - addedAt(b, now),
    name: (a, b) => a.title.localeCompare(b.title), size: (a, b) => sizeOf(b) - sizeOf(a),
  }
  return [...list].sort(by[sort])
}

const FOLDER_PILLAR: Record<string, Pillar> = { 'f-trailweek': 'Trail stories', 'f-landscapes': 'Trail stories', 'f-products': 'Gear that lasts', 'f-repair': 'Repair & care', 'f-community': 'Community' }
/** Photos no post ever used that Atlas could publish (rights, a pillar), newest first: Juno's "worth a post". Two at most. */
export function worthAPost(s: State, now: number): { media: Media; pillar: Pillar }[] {
  return sortAssets(libraryOf(s), 'newest', now)
    .filter(m => owns(s, m) && useCountOf(s, m) === 0 && usable(m, now) && !/until/.test(m.rights) && !(s.library.sent ?? []).includes(m.id))
    .flatMap(m => { const f = folderOf(s, m); return f && FOLDER_PILLAR[f] ? [{ media: m, pillar: FOLDER_PILLAR[f] }] : [] })
    .slice(0, 2)
}

/** The idea Atlas gets for an unused photo: Juno's note as the angle, the photo as the visual. */
export function unusedIdea(s: State, m: Media, pillar: Pillar): IdeaSeed {
  const note = infoOf(s, m.id)?.note ?? m.title
  return {
    key: `unused-${m.id}`, kind: 'post', title: `Unused photo: ${m.title}`, topic: m.title.split(/[ ,]/)[0].toLowerCase(),
    why: `Nobody has posted it since it came in on ${m.added}. It fits ${pillar}.`,
    sources: [{ type: 'brand', agent: 'juno', label: 'Media', proof: `Never used · ${note}`, link: '/publishing/media' }],
    confidence: 0.6, pillar, networks: ['instagram'], action: 'atlas-recycle', copy: { instagram: note }, media: m.name, day: 1,
  }
}

/** The folder Juno would pick for a selection: the one most of them point to, from her notes, tags and posts. */
export function folderPick(s: State, ms: Media[]): string | undefined {
  const fs = foldersOf(s)
  const votes = new Map<string, number>()
  for (const m of ms) { const f = folderFor(m, fs, infoOf(s, m.id)?.note, postFor(s, m)); if (f) votes.set(f, (votes.get(f) ?? 0) + 1) }
  return [...votes].sort((a, b) => b[1] - a[1])[0]?.[0]
}

/* ---------- Used by and history (L8) ---------- */

/** The posts that use an asset, next first then the most recent: what "Used in posts" counts, clickable. */
export const postsUsing = (s: State, m: Media) => (owns(s, m) ? s.publishing.posts.filter(p => p.media === m.name).sort((a, b) => b.at - a.at) : [])

/** Journal lines about an asset: Juno's (they name it) and Sam's moves and tags (their Undo names it). Newest first. */
export function historyOf(s: State, id: string): LogEntry[] {
  const touches = (a: unknown) => {
    const x = a as { ids?: string[]; placed?: Record<string, unknown>; set?: Record<string, unknown> }
    return !!x && (!!x.ids?.includes(id) || (!!x.placed && id in x.placed) || (!!x.set && id in x.set))
  }
  return s.log.filter(l => l.assets?.includes(id) || l.undoWith?.some(touches))
}
