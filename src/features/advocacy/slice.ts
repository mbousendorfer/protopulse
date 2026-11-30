// Advocacy: advocates and diffusion lists. State lives in Sage's strategy slice (`s.strategy.advocates`, `.lists`).
import type { State } from '../../app/state'
import type { Handoff } from '../../app/types'
import { actionOf, logAndNotify, pushHandoff, pushLog, track, uid } from '../../app/core'
import { ADVOCATES, LISTS, missingFrom, type Advocate, type AdvocateType, type DList, type Locale } from '../../data/advocacy'

export type AdvocacyState = { advocates: Advocate[]; lists: DList[] }
export const initialAdvocacy = (): AdvocacyState => ({ advocates: structuredClone(ADVOCATES), lists: structuredClone(LISTS) })

export type AdvocacyAction =
  | { type: 'strategy/adv/edit'; ids: string[]; locale?: Locale; kind?: AdvocateType; name?: string; email?: string }
  | { type: 'strategy/adv/addTo'; ids: string[]; list: string }
  | { type: 'strategy/adv/removeFrom'; ids: string[]; list: string }
  | { type: 'strategy/adv/delete'; ids: string[] }
  | { type: 'strategy/adv/listAdd'; name: string; desc?: string; ids?: string[] }
  | { type: 'strategy/adv/listRename'; list: string; name: string }
  | { type: 'strategy/adv/listDelete'; list: string }
  | { type: 'strategy/adv/confirm'; id: string }

/** What Undo puts back: the advocates and lists as they were. `filed`: list:advocate pairs Sage filed (never refiled once undone). */
export type AdvUndo = { adv?: AdvocacyState; filed?: string[] }
declare module '../../app/types' {
  interface Handoff { adv?: { file: string[] } }
}

const patch = (s: State, p: Partial<AdvocacyState>): State => ({ ...s, strategy: { ...s.strategy, ...p } })
const snap = (s: State): AdvocacyState => ({ advocates: s.strategy.advocates, lists: s.strategy.lists })
const names = (s: State, ids: string[]) => {
  const xs = s.strategy.advocates.filter(a => ids.includes(a.id)).map(a => a.name.split(' ')[0])
  return xs.length > 3 ? `${xs.length} advocates` : xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`
}
const listName = (s: State, id: string) => s.strategy.lists.find(l => l.id === id)?.name ?? 'the list'
/** One undoable action of Sam's, confirmed in the dock. */
const mine = (s: State, before: State, text: string): State => logAndNotify(track(s, 'advocacy/edit', { text }), { agent: 'sage', text, status: 'done', reason: 'Your change', link: '/strategy/advocates', sage: { adv: snap(before) } })

export function reduceAdvocacy(s: State, a: AdvocacyAction): State {
  const { advocates, lists } = s.strategy
  switch (a.type) {
    case 'strategy/adv/edit': {
      const next = patch(s, { advocates: advocates.map(x => (!a.ids.includes(x.id) ? x : { ...x, ...(a.locale ? { locale: a.locale } : {}), ...(a.kind ? { type: a.kind } : {}), ...(a.name?.trim() ? { name: a.name.trim() } : {}), ...(a.email?.trim() ? { email: a.email.trim() } : {}) })) })
      const what = a.kind ? `Moved ${names(s, a.ids)} to ${a.kind}` : a.locale ? `Set ${names(s, a.ids)} to ${a.locale.toUpperCase()}` : `Edited ${names(s, a.ids)}`
      return mine(next, s, what)
    }
    case 'strategy/adv/addTo': {
      const l = lists.find(x => x.id === a.list)
      if (!l) return s
      const add = a.ids.filter(id => !l.members.includes(id))
      if (!add.length) return s
      const next = patch(s, { lists: lists.map(x => (x.id !== a.list ? x : { ...x, members: [...x.members, ...add], out: x.out.filter(id => !add.includes(id)) })) })
      return mine(next, s, `Added ${names(s, add)} to ${l.name}`)
    }
    case 'strategy/adv/removeFrom': {
      const l = lists.find(x => x.id === a.list)
      const gone = l ? a.ids.filter(id => l.members.includes(id)) : []
      if (!l || !gone.length) return s
      // Sage never adds back someone Sam took out.
      const next = patch(s, { lists: lists.map(x => (x.id !== a.list ? x : { ...x, members: x.members.filter(id => !gone.includes(id)), out: [...new Set([...x.out, ...gone])] })) })
      return mine(next, s, `Took ${names(s, gone)} out of ${l.name}`)
    }
    case 'strategy/adv/delete': {
      if (!a.ids.length) return s
      const next = patch(s, { advocates: advocates.filter(x => !a.ids.includes(x.id)), lists: lists.map(l => ({ ...l, members: l.members.filter(id => !a.ids.includes(id)) })) })
      return mine(next, s, `Deleted ${names(s, a.ids)}`)
    }
    case 'strategy/adv/listAdd': {
      const name = a.name.trim()
      if (!name || lists.some(l => l.name.toLowerCase() === name.toLowerCase())) return s
      const next = patch(s, { lists: [...lists, { id: uid('l'), name, desc: a.desc?.trim() ?? '', members: a.ids ?? [], teams: [], out: [] }] })
      return mine(next, s, `Created the list ${name}${a.ids?.length ? ` with ${a.ids.length} advocate${a.ids.length > 1 ? 's' : ''}` : ''}`)
    }
    case 'strategy/adv/listRename': {
      const name = a.name.trim()
      const l = lists.find(x => x.id === a.list)
      if (!l || !name || l.name === name || lists.some(x => x.id !== a.list && x.name.toLowerCase() === name.toLowerCase())) return s
      return mine(patch(s, { lists: lists.map(x => (x.id === a.list ? { ...x, name } : x)) }), s, `Renamed ${l.name} to ${name}`)
    }
    case 'strategy/adv/listDelete': {
      const l = lists.find(x => x.id === a.list)
      if (!l) return s
      return mine(patch(s, { lists: lists.filter(x => x.id !== a.list) }), s, `Deleted the list ${l.name}`)
    }
    case 'strategy/adv/confirm': {
      const x = advocates.find(y => y.id === a.id)
      if (!x || x.invite === 'confirmed') return s
      const next = patch(s, { advocates: advocates.map(y => (y.id === a.id ? { ...y, invite: 'confirmed' } : y)) })
      return pushLog(next, { agent: 'sage', text: `${x.name} accepted the invitation`, status: 'done', reason: `Invited ${new Date(x.invitedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`, link: '/strategy/advocates' })
    }
  }
}

/* ---------- Sage keeps the lists: a confirmed advocate goes in the lists of their team ---------- */

const key = (p: { list: string; advocate: string }) => `${p.list}:${p.advocate}`
const handled = (s: State) => new Set([
  ...[...s.handoffs, ...s.desk.done.map(x => x.h)].flatMap(h => h?.adv?.file ?? []),
  ...s.log.flatMap(l => l.sage?.filed ?? []),
])
/** Advocates Sage should file and hasn't raised yet. Cheap: runs every second. */
export function toFile(s: State) {
  const missing = missingFrom(s.strategy.lists, s.strategy.advocates)
  if (!missing.length) return []
  const seen = handled(s)
  return missing.filter(p => !seen.has(key(p)))
}

/** Adds the pairs. `card`: approved on the Desk; `why`: Sage did it alone (Act). */
function file(s: State, pairs: string[], o: { card?: Handoff; why?: string }): State {
  const want = pairs.map(p => p.split(':') as [string, string])
  const lists = s.strategy.lists.map(l => {
    const add = want.filter(([lid, id]) => lid === l.id && !l.members.includes(id) && s.strategy.advocates.some(x => x.id === id)).map(([, id]) => id)
    return add.length ? { ...l, members: [...l.members, ...add] } : l
  })
  if (lists.every((l, i) => l === s.strategy.lists[i])) return s
  const people = [...new Set(want.map(([, id]) => id))]
  const into = [...new Set(want.map(([lid]) => listName(s, lid)))]
  return pushLog(patch(s, { lists }), {
    agent: 'sage', text: `Added ${names(s, people)} to ${into.join(' and ')}`, status: o.why ? 'done' : 'approved',
    reason: o.why ?? 'You approved it on the Desk', link: '/strategy/advocates/lists',
    undoMinutes: o.card ? undefined : 30, sage: { card: o.card?.id, adv: snap(s), filed: pairs },
  })
}

/** Heartbeat: Act files at once, Draft asks on the Desk, Suggest tells Sam. */
export function keepLists(s: State): State {
  const due = toFile(s)
  if (!due.length) return s
  const pairs = due.map(key)
  const level = actionOf(s, 'sage', 'sage-lists')?.autonomy ?? 'act'
  if (level === 'act') return file(s, pairs, { why: 'Diffusion lists, set to Act' })
  const people = [...new Set(due.map(p => p.advocate))]
  const into = [...new Set(due.map(p => listName(s, p.list)))]
  const suggest = level === 'suggest'
  return pushHandoff(s, {
    agent: 'sage', kind: suggest ? 'news' : 'approval', urgency: 'week', topic: 'Diffusion lists', action: 'sage-lists', group: suggest ? 'look' : undefined,
    title: `Add ${names(s, people)} to ${into.join(' and ')}`, context: 'Their invitation is confirmed and their team matches these lists.', confidence: 90,
    why: suggest ? 'Diffusion lists are set to Suggest: you add them yourself.' : 'Diffusion lists are set to Draft.', link: '/strategy/advocates/lists',
    ...(suggest ? { cta: { label: 'Open the lists', to: '/strategy/advocates/lists' } } : {}),
    adv: { file: pairs },
  })
}

export function onResolveAdvocacy(s: State, h: Handoff, approved: boolean): State {
  return h.adv && h.kind === 'approval' && approved ? file(s, h.adv.file, { card: h }) : s
}
