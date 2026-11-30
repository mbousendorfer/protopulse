// Token expiry (Agorapulse: token alerting). The agent who publishes on the profile raises it, saying what it loses;
// Reconnect, from the Desk or from Settings, renews it and settles the card.
import type { State } from '../../app/state'
import type { Decision, Handoff, LogEntry } from '../../app/types'
import { now, pushHandoff, pushLog, removeHandoff } from '../../app/core'
import { DAY } from '../../app/time'
import { accountsOf } from './accounts'

export const TOKEN_EVENT = 'ev-token-li'
const ID = 'li'
const ref = (id: string) => `token:${id}`
export const RECONNECT = 'Reconnect LinkedIn'

/** LinkedIn's access runs out in 5 days: Atlas raises it with the posts it couldn't publish. Once per expiry. */
export function tokenExpiry(s: State): State {
  const acc = accountsOf(s).find(a => a.id === ID)
  if (!acc || acc.off || s.handoffs.some(h => h.ref === ref(ID))) return s
  const t = now(s), cutoff = t + 5 * DAY
  const after = s.publishing.posts.filter(p => p.network === 'linkedin' && p.status === 'scheduled' && p.at >= cutoff).length
  const loses = after ? `${after} scheduled LinkedIn post${after > 1 ? 's' : ''} after that date won’t go out` : 'Atlas can’t publish on LinkedIn after that date'
  let next: State = { ...s, admin: { ...s.admin, accounts: { ...s.admin.accounts, [ID]: { ...s.admin.accounts[ID], state: 'expiring' } } } }
  next = pushHandoff(next, {
    agent: 'atlas', kind: 'decision', urgency: 'today', topic: 'Access', ref: ref(ID), action: undefined, link: '/settings',
    title: 'LinkedIn access expires in 5 days',
    context: `${loses}, and Iris stops reading its stats.`,
    why: 'LinkedIn asks you to renew access every 60 days. Only you can: it needs your LinkedIn login.',
    confidence: 99,
    options: [{ label: RECONNECT, recommended: true }, { label: 'Not now' }],
  })
  return pushLog(next, { agent: 'atlas', text: 'LinkedIn access expires in 5 days', reason: loses, status: 'done', link: '/settings', bell: 'access' })
}

/** Renew a profile's access: the account is fine again and any expiry card for it goes. */
export function renew(s: State, id: string): State {
  const card = s.handoffs.find(h => h.ref === ref(id))
  const next = { ...s, admin: { ...s.admin, accounts: { ...s.admin.accounts, [id]: { state: 'ok' as const, syncedAt: now(s) } } } }
  return card ? removeHandoff(next, card.id) : next
}

export function onResolveToken(s: State, h: Handoff, d: Decision): State {
  if (!h.ref?.startsWith('token:') || d.kind !== 'option' || d.option !== RECONNECT) return s
  // The core journals the decision (“LinkedIn access expires in 5 days: Reconnect LinkedIn”).
  return renew(s, h.ref.slice('token:'.length))
}

/** Undoing the Reconnect brings the card back (core) and the access back to expiring. */
export function onUndoToken(s: State, entry: LogEntry): State {
  const ids = (entry.restore ?? []).flatMap(h => (h.ref?.startsWith('token:') ? [h.ref.slice('token:'.length)] : []))
  return ids.reduce((acc, id) => ({ ...acc, admin: { ...acc.admin, accounts: { ...acc.admin.accounts, [id]: { ...acc.admin.accounts[id], state: 'expiring' as const } } } }), s)
}
