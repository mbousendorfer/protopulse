// Show history: what happened to one conversation, read from the journal (one source, same Undo as Activity).
import type { State } from '../../app/state'
import type { LogEntry } from '../../app/types'
import type { Assignee, Conversation } from '../../data/inbox'

export type Actor = 'nova' | 'rule' | 'echo' | Assignee
export type HistoryLine = { id: string; at: number; by: Actor; text: string; reason?: string; undo?: string; undone?: boolean }

/** Who did it: said by the entry when the text can't tell, else Sam for his calls, else Nova. */
export function actorOf(e: LogEntry): Actor {
  if (e.inboxBy) return e.inboxBy
  if (/^Claire\b/.test(e.text)) return 'claire'
  if (e.status === 'approved' || e.status === 'edited' || /^(You\b|Undone:)/.test(e.text) || /^(Your call|You (changed|added))/.test(e.reason ?? '')) return 'sam'
  return 'nova'
}

/** The journal entries about this conversation: linked to it, holding it for Undo, or settling its Desk card. */
const about = (e: LogEntry, c: Conversation) =>
  e.link === `/inbox/${c.id}` || !!e.inboxBefore?.some(x => x.id === c.id) || !!e.inboxCreated?.includes(c.id) ||
  !!e.restore?.some(h => h.id === c.handoff || h.id === c.settled?.card || h.ref === c.id)

/** Oldest first (the journal is newest first, so reverse before the stable sort); a line still in its Undo window carries its entry id.
 *  A Desk card still open on it is a line too: what Nova raised, and why. */
export function historyOf(s: State, c: Conversation, now: number): HistoryLine[] {
  const logged: HistoryLine[] = [...s.log].reverse().filter(e => about(e, c)).map(e => ({
    id: e.id, at: e.at, by: actorOf(e), text: e.text, reason: e.reason,
    undone: e.status === 'undone', undo: e.status !== 'undone' && e.undoUntil && e.undoUntil > now ? e.id : undefined,
  }))
  const raised: HistoryLine[] = s.handoffs.filter(h => h.agent === 'nova' && (h.id === c.handoff || h.ref === c.id || h.link === `/inbox/${c.id}`))
    .map(h => ({ id: h.id, at: h.at, by: 'nova', text: h.lane === 'claire' ? `Asked Claire: ${h.title}` : `Raised it to you: ${h.title}`, reason: h.why }))
  return [...logged, ...raised].sort((a, b) => a.at - b.at)
}
