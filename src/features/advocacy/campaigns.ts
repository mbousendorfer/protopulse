// Advocacy campaigns (Agorapulse's Advocacy › Campaigns): Sage prepares the kit, Sam approves, emails go out 10 minutes later.
import type { State } from '../../app/state'
import type { Handoff } from '../../app/types'
import { actionOf, agentOf, now, pushHandoff, pushLog, uid } from '../../app/core'
import { DAY, MIN } from '../../app/time'
import { checkMessage } from '../../data/playbook'
import type { Kit, KitCopy, Share } from '../../data/advocacy'

/** The lists a kit goes to, by pillar (topic). Sam changes them on the kit. */
export const PILLAR_LISTS: Record<string, string[]> = {
  'Trail stories': ['l-guides', 'l-fans'], 'Repair & care': ['l-workshop', 'l-fans'], 'Gear that lasts': ['l-team'], Community: ['l-fans', 'l-team'],
}
/** Agorapulse's share channels that Fernway uses. */
export const SHARES: Share[] = ['linkedin', 'facebook', 'x']
/** How long Sam has to take a started kit back before the emails go. */
export const SEND_DELAY = 10 * MIN

const slug = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const patch = (s: State, kits: Kit[]): State => ({ ...s, strategy: { ...s.strategy, kits } })
const snap = (s: State) => ({ advocates: s.strategy.advocates, lists: s.strategy.lists, kits: s.strategy.kits })
export const kitOf = (s: State, id: string) => s.strategy.kits.find(k => k.id === id)

/** Guardrail g3 on Sage's profile: campaigns per advocate per week. */
export function perWeek(s: State) {
  const g = agentOf(s, 'sage').guardrails.find(x => x.id === 'g3')
  const n = g ? parseInt(g.value, 10) : NaN
  return Number.isFinite(n) ? n : Infinity
}

/** Who gets the kit now: confirmed members of its lists, minus those already contacted this week (guardrail). */
export function audienceOf(s: State, k: Pick<Kit, 'lists'>, t = now(s)) {
  const ids = [...new Set(s.strategy.lists.filter(l => k.lists.includes(l.id)).flatMap(l => l.members))]
  const people = s.strategy.advocates.filter(a => ids.includes(a.id))
  const max = perWeek(s)
  const recent = (id: string) => s.strategy.kits.filter(x => x.sent && x.sent > t - 7 * DAY && x.recipients.some(r => r.id === id)).length
  const pending = people.filter(a => a.invite === 'pending').map(a => a.id)
  const busy = people.filter(a => a.invite === 'confirmed' && recent(a.id) >= max).map(a => a.id)
  return { to: people.filter(a => !pending.includes(a.id) && !busy.includes(a.id)).map(a => a.id), pending, busy }
}

/** Sage's copies until Atlas writes them (requests/atlas-from-sage-advocacy-copies.md): from the messages, checked against the Playbook. */
export function draftCopies(s: State, messages: string[], url: string): KitCopy[] {
  const [a, b = '', c = ''] = messages
  const link = url.split('?')[0]
  const noTags = (t: string) => t.replace(/\s*#\w+/g, '').trim()
  const end = (t: string) => (!t || /[.!?]$/.test(t) ? t : `${t}.`)
  const raw: Record<Share, string> = {
    linkedin: [end(noTags(a)), end(noTags(b)), link].filter(Boolean).join(' '),
    facebook: [end(b || a), end(c), link].filter(Boolean).join(' '),
    x: [end(a), /#\w+/.test(c) ? c.match(/#\w+/)![0] : '', link].filter(Boolean).join(' '),
  }
  const seen = new Set<string>()
  return SHARES.filter(n => !seen.has(raw[n]) && seen.add(raw[n]) && !checkMessage(raw[n], s.playbook.banned, s.playbook.preferred, n).length).map(n => ({ network: n, text: raw[n], by: 'sage' as const }))
}

export type KitInput = { about: string; name?: string; url?: string; campaignId?: string; pillar?: string; messages?: string[] }
const pillarOf = (about: string) => (/repair|fix|stitch|zip/i.test(about) ? 'Repair & care' : /trail|hike|week|challenge|summit/i.test(about) ? 'Trail stories' : /community|customer|photo/i.test(about) ? 'Community' : 'Gear that lasts')

/** A new kit, as Sage writes it: content, copies, lists by topic, dates, and why. */
export function buildKit(s: State, i: KitInput): Kit {
  const c = i.campaignId ? s.strategy.campaigns.find(x => x.id === i.campaignId) : undefined
  const name = i.name ?? (c ? `${c.name} kit` : i.about.split(/[.:,]/)[0].slice(0, 48).trim())
  const pillar = i.pillar ?? pillarOf(`${c?.name ?? ''} ${i.about}`)
  const url = i.url ?? `fernway.co/${slug(c?.name ?? name)}?utm_campaign=${slug(c?.name ?? name)}`
  const t = now(s)
  return {
    id: uid('kit'), name, status: 'draft', topic: pillar, url, about: i.about, copies: draftCopies(s, i.messages ?? c?.messages ?? [i.about], url),
    lists: PILLAR_LISTS[pillar] ?? ['l-team'], start: t, end: c && c.end > t ? c.end : t + 14 * DAY, campaignId: c?.id, recipients: [], createdAt: t,
    why: c ? `${c.name} is live until ${new Date(c.end).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}; advocates reach people your posts don’t.` : 'You asked for it.',
  }
}

/** A kit around one of Atlas's posts (Agorapulse's « Create Advocacy campaign » on a post). */
export function buildFromPost(s: State, postId: string): Kit | undefined {
  const p = s.publishing.posts.find(x => x.id === postId)
  if (!p) return
  const first = p.text.split(/(?<=[.!?])\s/)[0].replace(/[.!?]$/, '')
  const words = first.replace(/\s*\bby\s+@\S+/i, '').replace(/@\S+/g, '').trim().split(/\s+/).slice(0, 5)
  while (words.length > 1 && /^(by|at|in|on|the|a|of|with|for|and|to)$/i.test(words[words.length - 1])) words.pop()
  const name = `${words.join(' ').replace(/[,;:]$/, '')} kit`
  const k = buildKit(s, { about: first, name, url: p.link?.url ?? `fernway.co/p/${p.id}`, campaignId: p.campaignId, pillar: p.pillar, messages: p.text.split(/(?<=[.!?])\s/).slice(0, 3) })
  const t = now(s)
  return { ...k, postId, start: Math.max(t, p.status === 'published' ? t : p.at), end: Math.max(k.end, p.at + 7 * DAY), why: p.status === 'published' ? `You asked to share Atlas’s ${NET_LONG[p.network] ?? p.network} post with advocates.` : `You asked to share Atlas’s post with advocates. The emails leave when it’s published, ${new Date(p.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}.` }
}
const NET_LONG: Record<string, string> = { instagram: 'Instagram', linkedin: 'LinkedIn', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', x: 'X' }
/** When the emails can leave: 10 minutes after the start, and never before the post is out. */
export const sendTime = (s: State, k: Kit, t: number) => {
  const p = k.postId ? s.publishing.posts.find(x => x.id === k.postId) : undefined
  return Math.max(t + SEND_DELAY, p && p.status !== 'published' ? p.at : 0)
}

/** Sage puts a kit in: a Desk card on Draft, a heads-up on Suggest, started on its own on Act. */
export function addKit(s: State, k: Kit, o: { asked?: boolean } = {}): State {
  const level = actionOf(s, 'sage', 'sage-advocacy')?.autonomy ?? 'draft'
  let next = pushLog(patch(s, [k, ...s.strategy.kits]), { agent: 'sage', text: `Prepared an advocacy campaign: ${k.name}`, status: 'done', reason: o.asked ? 'You asked for it' : k.why, link: `/strategy/advocacy/${k.id}` })
  if (level === 'act') return startKit(next, k.id, { why: 'Advocacy campaigns, set to Act' })
  const a = audienceOf(next, k)
  const suggest = level === 'suggest'
  next = pushHandoff(next, {
    agent: 'sage', kind: suggest ? 'news' : 'approval', urgency: 'week', topic: 'Advocacy campaign', action: 'sage-advocacy', ref: k.id,
    title: `Advocacy campaign ready: ${k.name}`, context: `To ${listNames(next, k)}: ${a.to.length} advocates. ${k.copies.length} suggested copies.`,
    why: suggest ? 'Advocacy campaigns are set to Suggest: you start them from Strategy.' : 'Advocacy campaigns are set to Draft. Emails go out 10 minutes after you approve.',
    confidence: 78, link: `/strategy/advocacy/${k.id}`, rules: ['Never offer payment to a creator'],
    preview: { type: 'plan', title: k.name, lines: [`Shares ${k.url.split('?')[0]}`, ...k.copies.map(c => `${NET[c.network]}: ${c.text}`), audienceLine(a)] },
    ...(suggest ? { cta: { label: 'Review the campaign', to: `/strategy/advocacy/${k.id}` } } : {}),
    adv: { kit: k.id },
  })
  return next
}
const NET: Record<Share, string> = { linkedin: 'LinkedIn', facebook: 'Facebook', x: 'X' }
export const listNames = (s: State, k: Pick<Kit, 'lists'>) => s.strategy.lists.filter(l => k.lists.includes(l.id)).map(l => l.name).join(' and ') || 'no list'
export function audienceLine(a: ReturnType<typeof audienceOf>) {
  const out = [a.busy.length && `${a.busy.length} already contacted this week`, a.pending.length && `${a.pending.length} with a pending invitation`].filter(Boolean)
  return `${a.to.length} advocates${out.length ? ` · left out: ${out.join(', ')}` : ''}`
}

/**
 * Start: the kit goes Active and the emails leave in 10 minutes (the Undo window). `card`: approved on the Desk, the
 * core's journal line carries the Undo. `why`: Sage did it alone (Act).
 */
export function startKit(s: State, id: string, o: { card?: Handoff; why?: string } = {}): State {
  const k = kitOf(s, id)
  if (!k || k.status !== 'draft') return s
  const t = now(s)
  const cards = s.handoffs.filter(h => h.adv?.kit === id && h.id !== o.card?.id)
  const before = snap(s)
  const next = { ...patch(s, s.strategy.kits.map(x => (x.id === id ? { ...x, status: 'active' as const, start: Math.max(t, x.start), sendAt: sendTime(s, x, t) } : x))), handoffs: s.handoffs.filter(h => !cards.includes(h)) }
  return pushLog(next, {
    agent: 'sage', text: `Started ${k.name}: emails to ${audienceOf(s, k).to.length} advocates ${sendTime(s, k, t) > t + SEND_DELAY ? 'when the post is published' : 'in 10 minutes'}`, status: o.why ? 'done' : 'approved',
    reason: o.why ?? 'You approved it', link: `/strategy/advocacy/${id}`,
    undoUntil: o.card ? undefined : t + SEND_DELAY, restore: o.card ? undefined : cards, sage: { card: o.card?.id, adv: before },
  })
}

/** A draft kit is refused or deleted: journaled, undoable for 10 minutes. */
export function discardKit(s: State, id: string, card?: Handoff): State {
  const k = kitOf(s, id)
  if (!k || k.status !== 'draft') return s
  const cards = s.handoffs.filter(h => h.adv?.kit === id && h.id !== card?.id)
  const next = { ...patch(s, s.strategy.kits.filter(x => x.id !== id)), handoffs: s.handoffs.filter(h => !cards.includes(h)) }
  return pushLog(next, { agent: 'sage', text: `Deleted the draft ${k.name}`, status: 'rejected', reason: card ? 'You refused it on the Desk' : 'Your call', link: '/strategy', undoMinutes: 10, restore: card ? [card] : cards, sage: { adv: snap(s) } })
}

/** Heartbeat: emails leave when the Undo window closes; kits past their end date are archived. */
export const kitsDue = (s: State, t: number) => s.strategy.kits.some(k => k.status === 'active' && ((!k.sent && (k.sendAt ?? 0) <= t) || k.end < t))
export function tickKits(s: State, t: number): State {
  let next = s
  for (const k of s.strategy.kits) {
    if (k.status !== 'active') continue
    const post = k.postId ? next.publishing.posts.find(p => p.id === k.postId) : undefined
    if (!k.sent && (k.sendAt ?? 0) <= t && (!post || post.status === 'published' || post.at <= t)) next = sendKit(next, k.id, t)
    if (k.end < t) next = archiveKit(next, k.id, 'Its end date passed')
  }
  return next
}

export function sendKit(s: State, id: string, t: number): State {
  const k = kitOf(s, id)!
  const a = audienceOf(s, k, t)
  const to = new Set(a.to)
  const next: State = {
    ...s,
    strategy: {
      ...s.strategy,
      kits: s.strategy.kits.map(x => (x.id === id ? { ...x, sent: t, recipients: a.to.map(rid => ({ id: rid, visits: 0 })), left: [...a.busy, ...a.pending] } : x)),
      advocates: s.strategy.advocates.map(x => (to.has(x.id) ? { ...x, lastContacted: t, stats: { ...x.stats, received: x.stats.received + 1 } } : x)),
    },
  }
  return pushLog(next, { agent: 'sage', text: `Sent ${k.name} to ${a.to.length} advocates`, status: 'done', reason: audienceLine(a), link: `/strategy/advocacy/${id}` })
}

export function archiveKit(s: State, id: string, reason: string): State {
  const k = kitOf(s, id)
  if (!k || k.status !== 'active') return s
  return pushLog(patch(s, s.strategy.kits.map(x => (x.id === id ? { ...x, status: 'archived' as const, end: Math.min(x.end, now(s)) } : x))), { agent: 'sage', text: `Archived ${k.name}`, status: 'done', reason, link: `/strategy/advocacy/${id}` })
}

/** Drafts waiting for Sam (Strategy › Campaigns Needs you, the rail badge). */
export const kitsToSend = (s: State) => s.strategy.kits.filter(k => k.status === 'draft')
