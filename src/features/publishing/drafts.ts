// Drafts (Agorapulse: Drafts, grouped by draft category). Atlas files each new draft by campaign or pillar and says
// which ones are ready, which still need something, and which missed their slot.
import type { State } from '../../app/state'
import type { Handoff } from '../../app/types'
import { actionOf, agentOf, pushHandoff, pushLog, removeHandoff } from '../../app/core'
import type { Post } from '../../data/publishing'
import { waitsFor } from './approvals'

/** A draft with no category. `category: ''` means Sam kept it there on purpose: Atlas doesn't file it again. */
export const UNCATEGORIZED = 'Uncategorized'
export const SORT_TOPIC = 'Sort drafts'
export type DraftState = { kind: 'ready' | 'incomplete' | 'past'; label: string }

export const draftsOf = (s: State) => s.publishing.posts.filter(p => p.status === 'draft').sort((a, b) => a.at - b.at)
export const categoriesOf = (s: State) => s.publishing.categories ?? []

/** Ready to schedule, still missing something, or its slot has passed. */
export function draftState(s: State, p: Post, t: number): DraftState {
  const w = waitsFor(s, p)
  if (w) return { kind: 'incomplete', label: `Needs ${w}` }
  return p.at <= t ? { kind: 'past', label: 'Slot passed' } : { kind: 'ready', label: 'Ready' }
}

/** Where Atlas files a draft: an existing category its campaign or pillar names, else its campaign, else its pillar. */
export function categoryFor(s: State, p: Post): string {
  const names = categoriesOf(s)
  const same = (x?: string) => x && names.find(n => n.toLowerCase() === x.toLowerCase())
  return same(p.campaign) || same(p.pillar) || p.campaign || p.pillar
}

/** Drafts Atlas hasn't filed yet (Sam's "keep it uncategorized" is a choice, not a gap). */
export const unsorted = (s: State) => draftsOf(s).filter(p => p.category === undefined)

/** Files these drafts (all unsorted by default) and adds the categories they need. */
export function fileDrafts(s: State, ids = unsorted(s).map(p => p.id)): State {
  const to = new Map(s.publishing.posts.filter(p => ids.includes(p.id)).map(p => [p.id, categoryFor(s, p)]))
  if (!to.size) return s
  const categories = [...new Set([...categoriesOf(s), ...to.values()])]
  return { ...s, publishing: { ...s.publishing, categories, posts: s.publishing.posts.map(p => (to.has(p.id) ? { ...p, category: to.get(p.id) } : p)) } }
}

const summary = (s: State, ids: string[]) => {
  const by = new Map<string, number>()
  for (const p of s.publishing.posts) if (ids.includes(p.id) && p.category) by.set(p.category, (by.get(p.category) ?? 0) + 1)
  return [...by].map(([c, n]) => (n > 1 ? `${n} in ${c}` : c)).join(', ')
}

/**
 * Heartbeat. Act: Atlas files new drafts, one journal line, Undo leaves them uncategorized (and Atlas leaves them be).
 * Draft: one Desk card proposes it. Suggest: nothing moves; the Drafts list shows where Atlas would put each one.
 */
export function tickDrafts(s: State): State {
  const level = actionOf(s, 'atlas', 'atlas-sort')?.autonomy
  const todo = unsorted(s)
  if (!todo.length || level === 'suggest') return s
  const ids = todo.map(p => p.id)
  if (level === 'act') {
    const next = fileDrafts(s, ids)
    return pushLog(next, {
      agent: 'atlas', text: `Filed ${ids.length} draft${ids.length > 1 ? 's' : ''}: ${summary(next, ids)}`, status: 'done', link: '/publishing?show=drafts',
      reason: 'File drafts into categories, set to Act. By campaign, else by pillar.', undoMinutes: 30,
      pubUndo: { posts: todo.map(p => ({ ...p, category: '' })), added: [], ideas: [], categories: categoriesOf(s) },
    })
  }
  if (s.handoffs.some(h => h.topic === SORT_TOPIC)) return s
  const where = summary(fileDrafts(s, ids), ids)
  return pushHandoff(s, {
    agent: 'atlas', kind: 'approval', urgency: 'week', topic: SORT_TOPIC, action: 'atlas-sort', link: '/publishing?show=drafts',
    title: `File ${ids.length} new draft${ids.length > 1 ? 's' : ''}`, context: `Atlas would put ${ids.length > 1 ? 'them' : 'it'} in ${where}.`,
    why: 'Filing drafts is set to Draft. By campaign, else by pillar.', confidence: 90,
    options: [{ label: 'File them', recommended: true }, { label: 'Leave them uncategorized' }],
  })
}
export const draftsDue = (s: State) => agentOf(s, 'atlas').status === 'on' && unsorted(s).length > 0
  && (actionOf(s, 'atlas', 'atlas-sort')?.autonomy === 'act' || (actionOf(s, 'atlas', 'atlas-sort')?.autonomy === 'draft' && !s.handoffs.some(h => h.topic === SORT_TOPIC)))

/** The Desk card's answer: file them, or keep them where they are for good. */
export function resolveSort(s: State, h: Handoff, file: boolean): State {
  const ids = unsorted(s).map(p => p.id)
  const next = file ? fileDrafts(s, ids) : { ...s, publishing: { ...s.publishing, posts: s.publishing.posts.map(p => (ids.includes(p.id) ? { ...p, category: '' } : p)) } }
  return s.handoffs.some(x => x.id === h.id) ? removeHandoff(next, h.id) : next
}

/** Sam moves drafts to a category (new or not); `undefined` = back to Uncategorized. */
export function moveDrafts(s: State, ids: string[], category?: string): State {
  const name = category?.trim()
  const categories = name && !categoriesOf(s).includes(name) ? [...categoriesOf(s), name] : categoriesOf(s)
  return { ...s, publishing: { ...s.publishing, categories, posts: s.publishing.posts.map(p => (ids.includes(p.id) ? { ...p, category: name ?? '' } : p)) } }
}

export function renameCategory(s: State, from: string, to: string): State {
  const name = to.trim()
  if (!name || name === from || categoriesOf(s).includes(name)) return s
  return { ...s, publishing: { ...s.publishing, categories: categoriesOf(s).map(c => (c === from ? name : c)), posts: s.publishing.posts.map(p => (p.category === from ? { ...p, category: name } : p)) } }
}

/** The category goes; its drafts stay, uncategorized. */
export const deleteCategory = (s: State, name: string): State =>
  ({ ...s, publishing: { ...s.publishing, categories: categoriesOf(s).filter(c => c !== name), posts: s.publishing.posts.map(p => (p.category === name ? { ...p, category: '' } : p)) } })

