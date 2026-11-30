// Juno in ⌘K and Chat about the library: which photos have their note and alt text, which wait for you.
import type { State } from '../../app/state'
import { defineIntent } from '../../app/agent-module'
import { folderOf, foldersOf, infoOf, libraryOf, toCheck } from './model'

declare module '../../data/command' {
  interface IntentTypes { assetNotes: object; assetFolders: { q: string } }
}

/** The same counts as Media: described by Juno, by you, to check, suggested only. */
function counts(s: State) {
  const lib = libraryOf(s)
  const of = (f: (i: NonNullable<ReturnType<typeof infoOf>>) => boolean) => lib.filter(m => { const i = infoOf(s, m.id); return !!i && f(i) }).length
  return { total: lib.length, juno: of(i => i.by === 'juno' && i.status === 'done'), you: of(i => i.by === 'you'), check: toCheck(s), suggested: of(i => i.status === 'suggested') }
}
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`
function answer(s: State) {
  const c = counts(s)
  if (c.check.length) return `${plural(c.check.length, 'photo')} wait for you to check the note and alt text I wrote: ${c.check.slice(0, 3).map(m => `“${m.title}”`).join(', ')}${c.check.length > 3 ? '…' : ''}.`
  if (c.suggested) return `${plural(c.suggested, 'photo')} only have my suggestion: open one in Media and use it or write your own.`
  return `All ${c.total} photos in Media have a note and alt text: ${c.juno} written by me, ${c.you} by you.`
}

export const assetNotes = defineIntent({
  kind: 'assetNotes', owner: 'juno', order: 31,
  parse: t => /(alt text|alt-text|descriptions?|describe|notes?)/.test(t) && /(photos?|images?|assets?|media|library|uploads?|pictures?)/.test(t) ? { kind: 'assetNotes' } : undefined,
  bar: (_i, { s, go }) => ({ text: answer(s), ctas: [{ label: 'Open Media', primary: true, run: () => go(toCheck(s).length ? '/publishing/media?check=1' : '/publishing/media') }] }),
  chat: (_i, { s }) => ({ replies: [{ from: 'juno', text: answer(s), card: toCheck(s).length ? { type: 'list', items: toCheck(s).slice(0, 5).map(m => ({ title: m.title, agent: 'juno' as const, meta: infoOf(s, m.id)!.note, link: '/publishing/media?check=1' })) } : undefined }], effects: [] }),
})

/** Folders with their photo counts, as Media shows them; the folder the question names first. */
function folderCounts(s: State, q: string) {
  const lib = libraryOf(s)
  const rows = foldersOf(s).map(f => ({ f, n: lib.filter(m => folderOf(s, m) === f.id).length }))
  const named = rows.find(r => q.includes(r.f.name.toLowerCase()))
  return { rows, named, top: lib.filter(m => !folderOf(s, m)).length }
}
const foldersText = (s: State, q: string) => {
  const { rows, named, top } = folderCounts(s, q)
  if (named) return `${named.f.name} has ${plural(named.n, 'photo')}.`
  return `${plural(rows.length, 'folder')} in Media: ${rows.map(r => `${r.f.name} (${r.n})`).join(', ')}.${top ? ` ${plural(top, 'photo')} sit${top === 1 ? 's' : ''} outside any folder.` : ''}`
}

export const assetFolders = defineIntent({
  kind: 'assetFolders', owner: 'juno', order: 31,
  parse: t => /\bfolders?\b/.test(t) && !/(rule|inbox|label)/.test(t) ? { kind: 'assetFolders', q: t } : undefined,
  bar: (i, { s, go }) => ({ text: foldersText(s, i.q), ctas: [{ label: 'Open Media', primary: true, run: () => go('/publishing/media') }] }),
  chat: (i, { s }) => ({ replies: [{ from: 'juno', text: foldersText(s, i.q) }], effects: [] }),
})
