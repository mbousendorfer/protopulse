// The media library (Juno's): what's in it, its tags, search, licences that end, and the photo a post would use.
// Atlas reads `libraryOf` and `pickVisual`; keep their signatures.
import type { State } from '../../app/state'
import { DAY } from '../../app/time'
import { MEDIA, type Media } from '../../data/library'
import { pillarFamily, type Pillar, type Post } from '../../data/publishing'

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
