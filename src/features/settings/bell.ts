// The bell: what agents flag for you outside the Desk's own list, filtered by Settings › Notifications.
// Journal lines flagged with `bell` (any agent), plus what the bell reads straight from state: urgent cards,
// autonomy requests, competitor moves, Claire's replies, an invitation accepted. Pure: no React.
import type { State } from '../../app/state'
import type { AgentId } from '../../app/types'
import { groupOf } from '../../app/reducer'
import { approverOf } from './team'
import type { BellKind } from './slice'

export type BellItem = { id: string; kind: BellKind; who: AgentId | 'claire'; text: string; at: number; link?: string; undoUntil?: number; logId?: string; undone?: boolean }

/** Settings › Notifications, in the order it lists them. */
export const BELL_KINDS: { kind: BellKind; label: string }[] = [
  { kind: 'urgent', label: 'Urgent cards on the Desk' },
  { kind: 'claire', label: 'Claire’s replies' },
  { kind: 'access', label: 'A profile losing access' },
  { kind: 'team', label: 'Your team: an invitation accepted' },
  { kind: 'auto', label: 'Actions agents take on their own' },
  { kind: 'promo', label: 'Agents asking for more autonomy' },
  { kind: 'competitor', label: 'Competitor moves' },
]

const card = (id: string) => `/?card=${encodeURIComponent(id)}`

export function bellItems(s: State, t: number): BellItem[] {
  const out: BellItem[] = s.log.filter(l => l.bell).map(l => ({
    id: l.id, kind: l.bell!, who: l.agent, text: l.text, at: l.at, link: l.link, undoUntil: l.undoUntil, logId: l.id, undone: l.status === 'undone',
  }))
  for (const h of s.handoffs) {
    if (h.lane === 'snoozed') continue
    if (h.claire?.reply && h.claire.verdict !== 'approve') out.push({ id: `c:${h.id}`, kind: 'claire', who: 'claire', at: h.claire.dueAt, link: card(h.id), text: `Claire ${h.claire.verdict === 'changes' ? 'asked for changes on' : 'declined'}: ${h.title}` })
    else if (h.kind === 'promotion') out.push({ id: `h:${h.id}`, kind: 'promo', who: h.agent, at: h.at, link: card(h.id), text: h.title })
    else if (h.topic === 'Competitor') out.push({ id: `h:${h.id}`, kind: 'competitor', who: h.agent, at: h.at, link: card(h.id), text: h.title })
    else if (h.urgency === 'urgent' && !h.lane && groupOf(h) === 'need') out.push({ id: `h:${h.id}`, kind: 'urgent', who: h.agent, at: h.at, link: card(h.id), text: h.title })
  }
  const ap = approverOf(s)
  if (s.phase === 'day1' && ap.status === 'active') out.push({ id: 'team:approver', kind: 'team', who: 'claire', at: ap.joinsAt!, link: '/agents/escalation', text: `${ap.email} accepted your invitation: press, legal and budget can go to Claire now` })
  return out.filter(i => s.admin.bell[i.kind] && i.at <= t).sort((a, b) => b.at - a.at)
}

export const isUnread = (s: State, i: BellItem) => i.at > s.admin.readUntil && !s.admin.read.includes(i.id)
