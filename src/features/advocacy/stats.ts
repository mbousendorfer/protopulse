// What an advocacy campaign brings, as it comes in: opens, clicks, shares, visits; and Sage's reminder at day 2.
// ponytail: simulated per advocate from their own history until Iris attributes visits (requests/iris-from-sage-advocacy-stats.md).
import type { State } from '../../app/state'
import type { Handoff } from '../../app/types'
import { actionOf, now, pushHandoff, pushLog } from '../../app/core'
import { DAY, MIN } from '../../app/time'
import { participation, type Advocate, type Kit, type Recipient, type Share } from '../../data/advocacy'

const H = 60 * MIN
export const REMIND_AFTER = 2 * DAY
const hash = (x: string) => ([...x].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 10007, 7) % 1000) / 1000
const patchKit = (s: State, id: string, f: (k: Kit) => Kit): State => ({ ...s, strategy: { ...s.strategy, kits: s.strategy.kits.map(k => (k.id === id ? f(k) : k)) } })

/** One recipient at time t: each person opens, clicks and shares as their history says; a reminder gives a second chance. */
export function progress(k: Kit, a: Advocate | undefined, r: Recipient, t: number): Recipient {
  if (!k.sent || r.removed) return r
  const x = hash(k.id + r.id), p = a?.stats.received ? participation(a) / 100 : 0.35
  const opened = r.opened ?? (x < 0.9 && t >= k.sent + (1 + x * 10) * H ? k.sent + (1 + x * 10) * H : undefined)
  const clicked = r.clicked ?? (opened && x < Math.min(0.95, p + 0.25) && t >= opened + 2 * H ? opened + 2 * H : undefined)
  const shareAt = x < p ? k.sent + (4 + x * 20) * H : r.reminded && x < p + 0.3 ? r.reminded + 3 * H : undefined
  const shared = r.shared ?? (shareAt && t >= shareAt ? k.copies.map(c => c.network).filter((_, i) => i === 0 || hash(k.id + r.id + i) < 0.5) : undefined)
  const sharedAt = r.sharedAt ?? (shared ? shareAt ?? t : undefined)
  const full = shared ? Math.round(shared.length * (12 + x * 40)) : 0
  const visits = sharedAt ? Math.max(r.visits, Math.round(full * Math.min(1, (t - sharedAt) / (3 * DAY)))) : r.visits
  return { ...r, opened, clicked, shared, sharedAt, visits }
}

const same = (a: Recipient, b: Recipient) => a.opened === b.opened && a.clicked === b.clicked && a.visits === b.visits && (a.shared?.length ?? 0) === (b.shared?.length ?? 0)

/** Heartbeat: results come in for kits that went out; they also count in each advocate's totals. */
export function trackKits(s: State, t: number): State {
  let next = s
  for (const k of s.strategy.kits) {
    if (!k.sent || k.seeded || k.status === 'draft') continue
    const byId = new Map(next.strategy.advocates.map(a => [a.id, a]))
    const recipients = k.recipients.map(r => progress(k, byId.get(r.id), r, t))
    if (recipients.every((r, i) => same(r, k.recipients[i]))) continue
    const gained = new Map(recipients.map((r, i) => [r.id, { shared: Number(!!r.shared && !k.recipients[i].shared), shares: (r.shared?.length ?? 0) - (k.recipients[i].shared?.length ?? 0), visits: r.visits - k.recipients[i].visits }]))
    const kits = next.strategy.kits.map(x => (x.id === k.id ? { ...x, recipients } : x))
    const advocates = next.strategy.advocates.map(a => {
      const g = gained.get(a.id)
      return g && (g.shares || g.visits) ? { ...a, stats: { ...a.stats, shared: a.stats.shared + g.shared, shares: a.stats.shares + g.shares, visits: a.stats.visits + g.visits } } : a
    })
    next = { ...next, strategy: { ...next.strategy, kits, advocates } }
  }
  return next
}

/** The numbers, named as Agorapulse names them; the same on the page, the list, ⌘K and Chat. */
export function kitStats(k: Kit) {
  const rs = k.recipients.filter(r => !r.removed)
  const n = (f: (r: Recipient) => unknown) => rs.filter(f).length
  const byNet = (['linkedin', 'facebook', 'x'] as Share[]).map(net => ({ net, shares: n(r => r.shared?.includes(net)), visits: rs.reduce((v, r) => v + (r.shared?.includes(net) ? Math.round(r.visits / r.shared.length) : 0), 0) })).filter(x => x.shares)
  const best = [...rs].sort((a, b) => b.visits - a.visits || (b.shared?.length ?? 0) - (a.shared?.length ?? 0))[0]
  return {
    contacted: rs.length, opened: n(r => r.opened), clicked: n(r => r.clicked), sharers: n(r => r.shared?.length),
    shares: rs.reduce((v, r) => v + (r.shared?.length ?? 0), 0), visits: rs.reduce((v, r) => v + r.visits, 0),
    byNet, best: best?.visits ? best : undefined,
  }
}

/** Opened nothing two days after the email: Sage marks them inactive. */
export const inactive = (k: Kit, r: Recipient, t: number) => !!k.sent && !r.opened && t - k.sent >= REMIND_AFTER

/* ---------- Reminders: once per kit, to those who haven't shared, two days after the email ---------- */

/** Who a reminder would go to now. */
export const toRemind = (k: Kit) => k.recipients.filter(r => !r.removed && !r.shared?.length && !r.reminded)

/** Sends the reminder. Emails can't be taken back: no Undo, said before on the card and the button. */
export function remind(s: State, id: string, ids: string[] | undefined, o: { card?: Handoff; why?: string } = {}): State {
  const k = s.strategy.kits.find(x => x.id === id)
  if (!k || k.status !== 'active' || !k.sent) return s
  const who = toRemind(k).filter(r => !ids || ids.includes(r.id)).map(r => r.id)
  if (!who.length) return s
  const t = now(s)
  const next = { ...patchKit(s, id, x => ({ ...x, remindedAt: x.remindedAt ?? t, recipients: x.recipients.map(r => (who.includes(r.id) ? { ...r, reminded: t } : r)) })), handoffs: s.handoffs.filter(h => !(h.adv?.remind === id && h.id !== o.card?.id)) }
  return pushLog(next, { agent: 'sage', text: `Reminded ${who.length} advocate${who.length > 1 ? 's' : ''} who haven’t shared ${k.name}`, status: o.why ? 'done' : 'approved', reason: o.why ?? (o.card ? 'You approved it on the Desk' : 'You asked for it'), link: `/strategy/advocacy/${id}/audience` })
}

/** Day 2 of a sent kit: Act reminds, Draft asks on the Desk, Suggest tells Sam. Once per kit. */
export const remindDue = (s: State, t: number) => s.strategy.kits.some(k => k.status === 'active' && !!k.sent && !k.remindedAt && t - k.sent >= REMIND_AFTER && !s.handoffs.some(h => h.adv?.remind === k.id) && !k.remindSkipped)
export function autoRemind(s: State, t: number): State {
  let next = s
  for (const k of s.strategy.kits) {
    if (k.status !== 'active' || !k.sent || k.remindedAt || k.remindSkipped || t - k.sent < REMIND_AFTER || next.handoffs.some(h => h.adv?.remind === k.id)) continue
    const who = toRemind(k)
    if (!who.length) { next = patchKit(next, k.id, x => ({ ...x, remindSkipped: true })); continue }
    const level = actionOf(next, 'sage', 'sage-remind')?.autonomy ?? 'act'
    if (level === 'act') { next = remind(next, k.id, undefined, { why: 'Reminders, set to Act' }); continue }
    const suggest = level === 'suggest'
    next = pushHandoff(next, {
      agent: 'sage', kind: suggest ? 'news' : 'approval', urgency: 'today', topic: 'Advocacy campaign', action: 'sage-remind', ref: k.id,
      title: `${k.name}: remind ${who.length} advocate${who.length > 1 ? 's' : ''} who haven’t shared`, context: `Two days since the email. ${kitStats(k).sharers} of ${kitStats(k).contacted} shared so far.`,
      why: suggest ? 'Reminders are set to Suggest: send them from the campaign’s Audience.' : 'Reminders are set to Draft. An email can’t be taken back once sent.',
      confidence: 80, link: `/strategy/advocacy/${k.id}/audience`,
      ...(suggest ? { cta: { label: 'Open the audience', to: `/strategy/advocacy/${k.id}/audience` } } : {}),
      adv: { remind: k.id },
    })
    next = patchKit(next, k.id, x => ({ ...x, remindSkipped: true }))
  }
  return next
}

/** Sam takes people out of a kit's audience: no reminder, not counted. Undoable. */
export const removeFromKit = (s: State, id: string, ids: string[]): State => patchKit(s, id, k => ({ ...k, recipients: k.recipients.map(r => (ids.includes(r.id) ? { ...r, removed: true } : r)) }))

/** Moderator: the live kit as it is two days after its email (started and sent now if it was a draft). */
export function twoDaysLater(s: State, t: number, send: (s: State, id: string, at: number) => State, start: (s: State, id: string) => State): State {
  let k = s.strategy.kits.find(x => x.status === 'active' && !x.seeded) ?? s.strategy.kits.find(x => x.status === 'draft')
  if (!k) return s
  let next = k.status === 'draft' ? start(s, k.id) : s
  const at = t - REMIND_AFTER - MIN
  k = next.strategy.kits.find(x => x.id === k!.id)!
  next = k.sent ? patchKit(next, k.id, x => ({ ...x, sent: at, sendAt: at, start: Math.min(x.start, at) })) : send(patchKit(next, k.id, x => ({ ...x, sendAt: at, start: Math.min(x.start, at) })), k.id, at)
  return autoRemind(trackKits(next, t), t)
}
