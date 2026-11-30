// Recruiting advocates (Agorapulse's Create advocate / in bulk, Pending invitation, Resend): Sage finds candidates
// among Nova's thanked fans, Echo's creators and new team members; Sam invites; Sage resends once after 3 days.
import type { State } from '../../app/state'
import type { Handoff } from '../../app/types'
import { actionOf, now, pushHandoff, pushLog, uid } from '../../app/core'
import { DAY } from '../../app/time'
import { TYPE_OF, type Advocate, type Locale, type Team } from '../../data/advocacy'
import { creatorsOf } from '../listening/model'

export type Candidate = { key: string; name: string; email: string; team: Team; locale: Locale; origin: string; from: 'nova' | 'echo' | 'team' }
/** People who joined Fernway recently (the team list is Admin's; these are the ones not yet advocates). */
const NEW_HIRES: Candidate[] = [
  { key: 'hire-margaux', name: 'Margaux Rey', email: 'margaux@fernway.co', team: 'workshop', locale: 'fr', origin: 'Joined the repair workshop on 17 Nov', from: 'team' },
]
export const RESEND_AFTER = 3 * DAY

const nameOf = (handle: string) => handle.replace(/^@/, '').split(/[._]/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ')
const date = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/** Who Sage would invite now: not an advocate yet, not turned down. */
export function candidatesOf(s: State): Candidate[] {
  const known = new Set(s.strategy.advocates.flatMap(a => [a.email.toLowerCase(), a.name.toLowerCase(), ...(a.handle ? [a.handle] : [])]))
  const no = new Set(s.strategy.notInvited ?? [])
  const fans: Candidate[] = s.inbox.convs
    .filter(c => c.type === 'mention' && c.sentiment === 'positive' && c.author.startsWith('@') && c.messages.some(m => m.from !== 'them'))
    .map(c => ({ key: c.author, name: nameOf(c.author), email: `${c.author.slice(1).replace(/\W/g, '.')}@gmail.com`, team: 'customer' as Team, locale: 'en' as Locale, origin: `Thanked by Nova for a post on ${date(c.at)}`, from: 'nova' as const }))
  const creators: Candidate[] = creatorsOf(s)
    .filter(c => c.mood === 'positive' && !c.signed)
    .map(c => ({ key: c.handle, name: c.name.includes(' ') ? c.name : nameOf(c.handle), email: `hello@${c.handle.slice(1).replace(/\W/g, '')}.com`, team: 'creator' as Team, locale: 'en' as Locale, origin: `Found by Echo: ${Math.round(c.followers / 1000)}k people, positive, unpaid`, from: 'echo' as const }))
  const seen = new Set<string>()
  return [...NEW_HIRES, ...fans, ...creators].filter(c => !known.has(c.key) && !known.has(c.email) && !known.has(c.name.toLowerCase()) && !no.has(c.key) && !seen.has(c.key) && seen.add(c.key)).slice(0, 5)
}

const patch = (s: State, p: Partial<State['strategy']>): State => ({ ...s, strategy: { ...s.strategy, ...p } })
const snap = (s: State) => ({ advocates: s.strategy.advocates, lists: s.strategy.lists, kits: s.strategy.kits })
const advocate = (c: Omit<Candidate, 'from'>, t: number): Advocate => ({
  id: uid('adv'), name: c.name, email: c.email, locale: c.locale, team: c.team, type: TYPE_OF[c.team], invite: 'pending', invitedAt: t,
  origin: c.origin, handle: c.key.startsWith('@') ? c.key : undefined, stats: { received: 0, shared: 0, visits: 0, shares: 0, likes: 0, comments: 0 },
})

/** Invites candidates (by key) or pasted emails. Undoable while nobody has answered. */
export function invite(s: State, keys: string[], o: { card?: Handoff } = {}): State {
  const cs = candidatesOf(s).filter(c => keys.includes(c.key))
  if (!cs.length) return s
  const t = now(s)
  const next = { ...patch(s, { advocates: [...s.strategy.advocates, ...cs.map(c => advocate(c, t))] }), handoffs: s.handoffs.filter(h => !(h.adv?.candidates && h.id !== o.card?.id)) }
  return pushLog(next, { agent: 'sage', text: `Invited ${cs.length > 2 ? `${cs.length} people` : cs.map(c => c.name).join(' and ')} as advocates`, status: 'approved', reason: o.card ? 'You approved it on the Desk' : 'You asked for it', link: '/strategy/advocates?show=pending', undoMinutes: o.card ? undefined : 10, sage: { card: o.card?.id, adv: snap(s) } })
}

/** Emails pasted in bulk: @fernway.co are internal (Annecy office), the others external customers. */
export function parseEmails(text: string): { email: string; name: string; team: Team }[] {
  const found = [...new Set((text.match(/[^\s,;<>"']+@[^\s,;<>"']+\.[a-z]{2,}/gi) ?? []).map(e => e.toLowerCase()))]
  return found.map(email => ({ email, name: email.split('@')[0].split(/[._-]/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' '), team: email.endsWith('@fernway.co') ? 'office' : 'customer' }))
}
export function inviteEmails(s: State, text: string): State {
  const known = new Set(s.strategy.advocates.map(a => a.email.toLowerCase()))
  const fresh = parseEmails(text).filter(e => !known.has(e.email))
  if (!fresh.length) return s
  const t = now(s)
  const next = patch(s, { advocates: [...s.strategy.advocates, ...fresh.map(e => advocate({ key: e.email, name: e.name, email: e.email, team: e.team, locale: 'en', origin: 'Invited by you' }, t))] })
  return pushLog(next, { agent: 'sage', text: `Invited ${fresh.length} advocate${fresh.length > 1 ? 's' : ''} by email`, status: 'done', reason: 'Your list', link: '/strategy/advocates?show=pending', undoMinutes: 10, sage: { adv: snap(s) } })
}

/** “Not now”: Sage won't propose them again. */
export const turnDown = (s: State, keys: string[]): State => patch(s, { notInvited: [...new Set([...(s.strategy.notInvited ?? []), ...keys])] })

/** Sage raises candidates (Suggest: always a card, invitations stay Sam's call). Once per new batch. */
export function raiseCandidates(s: State): State {
  const cs = candidatesOf(s)
  if (!cs.length || s.handoffs.some(h => h.adv?.candidates)) return s
  return pushHandoff(s, {
    agent: 'sage', kind: 'decision', urgency: 'week', topic: 'Advocates', action: 'sage-invite', group: 'look',
    title: `${cs.length} ${cs.length > 1 ? 'people' : 'person'} to invite as advocates`, context: cs.map(c => `${c.name}: ${c.origin}`).join(' · '),
    why: 'Inviting is always your call: an invitation is an email from Fernway.', confidence: 76, link: '/strategy/advocates',
    rules: ['Never offer payment to a creator'],
    options: [{ label: `Invite ${cs.length}`, recommended: true }, { label: 'Not now' }],
    adv: { candidates: cs.map(c => c.key) },
  })
}
export function onCandidates(s: State, h: Handoff, index: number | undefined, rejected: boolean): State {
  const keys = h.adv?.candidates ?? []
  if (index === 0) return invite(s, keys, { card: h })
  return index === 1 || rejected ? turnDown(s, keys) : s
}

/* ---------- Resend: once, three days after an invitation nobody answered ---------- */

export const toResend = (s: State, t: number) => s.strategy.advocates.filter(a => a.invite === 'pending' && !a.resentAt && t - a.invitedAt >= RESEND_AFTER)
export function resend(s: State, ids: string[], o: { card?: Handoff; why?: string } = {}): State {
  const t = now(s)
  const who = s.strategy.advocates.filter(a => ids.includes(a.id) && a.invite === 'pending')
  if (!who.length) return s
  const next = { ...patch(s, { advocates: s.strategy.advocates.map(a => (who.includes(a) ? { ...a, resentAt: t } : a)) }), handoffs: s.handoffs.filter(h => !(h.adv?.resend && h.id !== o.card?.id)) }
  return pushLog(next, { agent: 'sage', text: `Resent the invitation to ${who.length > 2 ? `${who.length} people` : who.map(a => a.name).join(' and ')}`, status: o.why ? 'done' : 'approved', reason: o.why ?? (o.card ? 'You approved it on the Desk' : 'You asked for it'), link: '/strategy/advocates?show=pending' })
}
export const resendDue = (s: State, t: number) => toResend(s, t).some(a => !s.handoffs.some(h => h.adv?.resend?.includes(a.id)))
export function autoResend(s: State, t: number): State {
  const due = toResend(s, t).filter(a => !s.handoffs.some(h => h.adv?.resend?.includes(a.id)))
  if (!due.length) return s
  const level = actionOf(s, 'sage', 'sage-resend')?.autonomy ?? 'act'
  if (level === 'act') return resend(s, due.map(a => a.id), { why: 'Invitation reminders, set to Act' })
  // Draft / Suggest: one card; marked so it isn't raised again if Sam says no.
  const marked = patch(s, { advocates: s.strategy.advocates.map(a => (due.includes(a) ? { ...a, resentAt: a.resentAt ?? -1 } : a)) })
  return pushHandoff(marked, {
    agent: 'sage', kind: level === 'suggest' ? 'news' : 'approval', urgency: 'week', topic: 'Advocates', action: 'sage-resend',
    title: `Resend the invitation to ${due.length} ${due.length > 1 ? 'people' : 'person'}`, context: due.map(a => `${a.name}, invited ${date(a.invitedAt)}`).join(' · '),
    why: level === 'suggest' ? 'Invitation reminders are set to Suggest: resend them from Advocates.' : 'Invitation reminders are set to Draft.', confidence: 85, link: '/strategy/advocates?show=pending',
    adv: { resend: due.map(a => a.id) },
  })
}

