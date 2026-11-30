// Approvals: a post goes to Claire (To approve), her answer acts on it. Atlas sends her what the Playbook says she owns.
import type { State } from '../../app/state'
import type { Handoff } from '../../app/types'
import { agentOf, now, pushHandoff, pushLog, removeHandoff, uid, updateHandoff } from '../../app/core'
import { hhmm } from '../../app/time'
import type { Post } from '../../data/publishing'
import { shorten } from './ideasModel'
import { NEEDS_MEDIA, needsVideo } from './checks'
import { CAP } from './guards'

export type Comment = NonNullable<Post['comments']>[number]

/** A price or a promo code in a caption. */
export const PRICED = /€\s?\d|\d\s?€|\d+\s?%\s?off|\bcode\s+[A-Z0-9]{4,}|\bprices?\b/i
/** The Playbook escalation "Price changes and promo codes → Claire" is on. */
export const pricingToClaire = (s: State) => !!s.playbook.escalate?.find(e => e.id === 'e-pricing')?.on

const when = (t: number) => `${new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })}, ${hhmm(t)}`
const comment = (p: Post, c: Comment): Post['comments'] => [...(p.comments ?? []), c]

/** Send one post to Claire: To approve, a comment saying why, a card in Claire's lane. */
export function sendToClaire(s: State, post: Post, why: string, by: 'you' | 'atlas'): { s: State; hid: string } {
  const t = now(s)
  const held: Post = {
    ...post, status: 'unapproved', note: 'To approve: with Claire.',
    approval: { state: 'pending', at: t },
    comments: comment(post, { from: by, text: by === 'atlas' ? `Sent to Claire: ${why}` : 'Sent to Claire for approval.', at: t }),
    history: [...(post.history ?? []), { at: t, text: by === 'atlas' ? 'Atlas sent it to Claire' : 'Sent to Claire' }],
  }
  let next: State = { ...s, publishing: { ...s.publishing, posts: s.publishing.posts.some(p => p.id === post.id) ? s.publishing.posts.map(p => (p.id === post.id ? held : p)) : [...s.publishing.posts, held] } }
  const hid = uid('h')
  next = pushHandoff(next, {
    id: hid, agent: 'atlas', kind: 'approval', urgency: 'today', topic: 'Post', action: 'atlas-fill', ref: post.id, link: `/publishing/calendar?post=${post.id}`,
    title: `Post for ${when(post.at)}`, context: post.text, why: by === 'atlas' ? why : 'You sent this post to Claire.', confidence: 85,
    preview: { type: 'post', network: post.network, slot: when(post.at), text: [post.text], media: post.media },
  })
  next = updateHandoff(next, hid, { lane: 'claire', claire: { askedAt: t, dueAt: t + (30 + Math.round(Math.random() * 30)) * 1000 } })
  next = { ...next, publishing: { ...next.publishing, posts: next.publishing.posts.map(p => (p.id === post.id ? { ...p, approval: { ...p.approval!, card: hid } } : p)) } }
  return { s: next, hid }
}

/**
 * The open Desk card that decides a post: the one it was born with (`handoff`), the queue's or Claire's (`ref`),
 * or the one Claire's answer came back on (`approval.card`). Failures have their own card (`failureCardOf`).
 */
export const cardOfPost = (s: State, p: Post): Handoff | undefined =>
  s.handoffs.find(h => h.topic !== 'Publishing failed' && (h.id === p.handoff || h.id === p.approval?.card || h.ref === p.id))

/**
 * What a post still waits for before it can go out, or nothing. Approve skips it and its card stays open:
 * a promo code to type, a visual or a video to find, a blank left in the caption.
 */
export function waitsFor(s: State, p: Post): string | undefined {
  const card = cardOfPost(s, p)
  if (card?.field) return `the ${card.field.label.toLowerCase()}`
  if (p.waiting === 'visual' || card?.topic === 'Missing visual') return 'a visual'
  if (/\[[a-z ]+\]/i.test(p.text)) return 'a blank in the caption'
  if (NEEDS_MEDIA.includes(p.network) && !p.media) return 'a visual'
  if (needsVideo(p.network, p.media)) return 'a video'
  if (card?.options?.length) return 'your answer on the Desk'
}

/** Why a post can't be published right now, or nothing: it waits for something, it's with Claire, or its network has had its 3 posts today. */
export function cantPublishNow(s: State, p: Post): string | undefined {
  if (!['scheduled', 'draft', 'needs'].includes(p.status)) return p.status === 'unapproved' ? 'it’s with Claire' : `it’s ${p.status}`
  const w = waitsFor(s, p)
  if (w) return `it still needs ${w}`
  const t = now(s), day = new Date(t).setHours(0, 0, 0, 0)
  const today = s.publishing.posts.filter(x => x.id !== p.id && x.network === p.network && (x.account ?? '') === (p.account ?? '') && x.status === 'published' && x.at >= day && x.at <= t).length
  if (today >= CAP) return `${p.network === 'x' ? 'X' : p.network[0].toUpperCase() + p.network.slice(1)} already had ${CAP} posts today`
}

/** History lines are plain sentences: whoever they name first did it ("Approved by you", "Atlas sent it to Claire"). */
export const actorOf = (text: string): 'you' | 'claire' | 'atlas' | undefined => {
  const hits = ([['you', /\byou\b/i], ['claire', /\bClaire\b/], ['atlas', /\bAtlas\b/]] as const).map(([by, re]) => [by, text.search(re)] as const).filter(([, i]) => i >= 0)
  return hits.sort((a, b) => a[1] - b[1])[0]?.[0]
}

/** What Atlas changes after "changes requested": the price out when Claire asks, otherwise a shorter cut. */
export function revise(text: string, ask: string): string {
  if (/price|promo|code|discount/i.test(ask) && PRICED.test(text)) {
    return text.replace(/:?\s*\d+\s?%\s?off\s*/i, ' on ').replace(/\s*with code\s+\S+/i, '').replace(/\s*(€\s?\d+|\d+\s?€)/g, '')
      .replace(/\s+/g, ' ').replace(/\s([.,!?])/g, '$1').trim()
  }
  return shorten(text)
}

/** Claire's last word on a card. */
const claireSaid = (h: Handoff) => [...(h.thread ?? [])].reverse().find(m => m.from === 'claire')?.text ?? h.claire?.reply ?? ''

/** Claire approved (or Sam approved after her): the post is scheduled, her comment stays on it. */
export function approved(p: Post, h: Handoff, t: number, text?: string): Post {
  const said = claireSaid(h)
  return {
    ...p, status: 'scheduled', text: text ?? p.text, note: undefined, approval: { ...p.approval!, state: 'approved', at: t },
    comments: said && !(p.comments ?? []).some(c => c.from === 'claire' && c.text === said) ? comment(p, { from: 'claire', text: said, at: t }) : p.comments,
  }
}

/** Heartbeat: Claire asked for changes or declined (the core hands the card back to Sam): the post follows. */
export function followClaire(s: State): State {
  let next = s
  for (const p of s.publishing.posts) {
    if (p.approval?.state !== 'pending' || !p.approval.card) continue
    const h = next.handoffs.find(x => x.id === p.approval!.card)
    const v = h?.claire?.verdict
    if (!h || !v || v === 'approve') continue
    const t = now(next)
    const said = claireSaid(h)
    if (v === 'changes') {
      const text = revise(p.text, said)
      next = setPost(next, { ...p, status: 'draft', note: 'Changes requested by Claire. Atlas revised it.', approval: { ...p.approval, state: 'changes', at: t },
        comments: [...(p.comments ?? []), { from: 'claire', text: said, at: t }, { from: 'atlas', text: `Revised: “${text}”. It’s on your Desk to approve.`, at: t }] })
      next = updateHandoff(next, h.id, { title: `Claire asked for changes: ${h.title}`, why: `Claire: “${said}” Atlas revised the post. Approve to schedule it.`, preview: h.preview?.type === 'post' ? { ...h.preview, text: [text] } : h.preview, answer: text })
      next = pushLog(next, { agent: 'atlas', text: `Revised the post for ${when(p.at)} after Claire’s changes`, status: 'done', reason: `Claire: “${said}”`, link: `/publishing/calendar?post=${p.id}` })
    } else {
      next = setPost(next, { ...p, status: 'draft', note: 'Declined by Claire.', approval: { ...p.approval, state: 'declined', at: t }, comments: [...(p.comments ?? []), { from: 'claire', text: said, at: t }] })
    }
  }
  return next
}

/**
 * Sam decides in Claire's place (Agorapulse: force approve / force reject): her card leaves her lane, the post is
 * scheduled or goes back to drafts, and Atlas tells Claire in the post's comments.
 */
export function forceDecision(s: State, p: Post, verdict: 'approve' | 'reject', reason?: string): State {
  const t = now(s)
  const card = cardOfPost(s, p)
  const base = card ? removeHandoff(s, card.id) : s
  const ok = verdict === 'approve'
  const told = ok ? 'Sam approved it without waiting for you, Claire. It’s scheduled.' : `Sam rejected it${reason ? `: ${reason.toLowerCase()}` : ''}. It’s back in drafts.`
  return setPost(base, {
    ...p, status: ok ? 'scheduled' : 'draft', note: ok ? undefined : `Rejected by you${reason ? `: ${reason.toLowerCase()}` : ''}.`,
    approval: { ...(p.approval ?? { at: t }), state: ok ? 'approved' : 'declined', at: t, forced: true },
    comments: [...(p.comments ?? []), { from: 'atlas', text: told, at: t }],
    history: [...(p.history ?? []), { at: t, text: ok ? 'Approved by you, without Claire' : 'Rejected by you, in Claire’s place' }],
  })
}

const setPost = (s: State, p: Post): State => ({ ...s, publishing: { ...s.publishing, posts: s.publishing.posts.map(x => (x.id === p.id ? p : x)) } })

/** Atlas's own scheduled posts that quote a price or a code, not yet approved by Claire. */
const toRoute = (s: State) => s.publishing.posts.filter(p => p.author === 'atlas' && p.status === 'scheduled' && p.at > now(s) && PRICED.test(p.text) && p.approval?.state !== 'approved')

export const approvalsDue = (s: State) =>
  s.publishing.posts.some(p => p.approval?.state === 'pending' && !!p.approval.card && !!s.handoffs.find(h => h.id === p.approval!.card)?.claire?.verdict && s.handoffs.find(h => h.id === p.approval!.card)?.claire?.verdict !== 'approve')
  || (pricingToClaire(s) && agentOf(s, 'atlas').status === 'on' && toRoute(s).length > 0)

/** Heartbeat: follow Claire's answers, and send her what the pricing escalation says she owns, on any level. */
export function tickApprovals(s: State): State {
  let next = followClaire(s)
  if (!pricingToClaire(next) || agentOf(next, 'atlas').status !== 'on') return next
  for (const p of toRoute(next)) {
    next = sendToClaire(next, p, 'it quotes a price or a promo code (Playbook: price changes and promo codes go to Claire).', 'atlas').s
    next = pushLog(next, { agent: 'atlas', text: `Sent the post for ${when(p.at)} to Claire: it quotes a price`, status: 'done', reason: 'Playbook escalation: price changes and promo codes go to Claire', link: `/publishing/calendar?post=${p.id}` })
  }
  return next
}
