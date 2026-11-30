// Nova's Inbox rules (Agorapulse's "Automated moderation"): when a message says some words, on some network or type,
// Nova labels, assigns, hides, reviews or sets the sentiment. She applies them on Act; on Draft and Suggest she proposes.
import type { Network } from '../../app/types'
import { handoffNote, hideFrom, ROSTER, TEAMMATES, type Assignee, type Conversation, type ConvType, type Sentiment } from '../../data/inbox'
import { NETWORK_LABEL } from '../../data/agents'

export type RuleOp =
  | { op: 'label'; value: string } | { op: 'assign'; value: Assignee } | { op: 'hide' } | { op: 'review' } | { op: 'sentiment'; value: Sentiment }

export type InboxRule = {
  id: string
  /** Matched in what the customer wrote, case-insensitive. Any of them is enough. Empty: the conditions alone decide. */
  words: string[]
  /** Agorapulse's other conditions, all required (with the words): contains a link, an email, only emojis, only mentions. */
  when?: Cond[]
  network?: Network
  type?: ConvType
  then: RuleOp
  on: boolean
  uses: number
  origin: string
}

export const RULES: InboxRule[] = [
  { id: 'ir-refund', words: ['refund', 'money back', 'reimburse'], then: { op: 'label', value: 'Refund' }, on: true, uses: 14, origin: 'Set up with you on Day 1' },
  { id: 'ir-order', words: ['where is my order', 'tracking', 'order #', 'processing'], then: { op: 'label', value: 'Order status' }, on: true, uses: 22, origin: 'Set up with you on Day 1' },
  { id: 'ir-wholesale', words: ['wholesale', 'bulk order', 'retailer', 'stock the', 'for our shop'], then: { op: 'assign', value: 'yanis' }, on: true, uses: 6, origin: 'Yanis asked for B2B on 4 Nov' },
  { id: 'ir-care', words: ['where is my order', 'not arrived', 'order #', 'processing', 'tracking'], type: 'dm', then: { op: 'assign', value: 'leo' }, on: true, uses: 27, origin: 'Set up with you on Day 1' },
  { id: 'ir-press', words: ['journalist', 'reporter', 'writing a piece', 'article'], then: { op: 'assign', value: 'claire' }, on: true, uses: 3, origin: 'Claire asked for press on 12 Nov' },
  { id: 'ir-spam', words: ['followers', 'crypto', 'claim here', '90% off', 'link in bio'], then: { op: 'hide' }, on: true, uses: 9, origin: 'Learned from your edits' },
  { id: 'ir-trailweek', words: ['trail week', '#fernwaytrailweek'], then: { op: 'label', value: 'Trail Week' }, on: true, uses: 38, origin: 'Sage · Trail Week campaign' },
  { id: 'ir-thanks', words: ['thank you', 'thanks', 'love it', 'respect'], type: 'mention', then: { op: 'review' }, on: true, uses: 41, origin: 'Set up with you on Day 1' },
]

export type RuleDraft = Pick<InboxRule, 'words' | 'network' | 'type' | 'then' | 'when'>
/** Agorapulse's Automated moderation templates, as starting points for a new rule. */
export const TEMPLATES: { id: string; name: string; rule: RuleDraft }[] = [
  { id: 't-swear', name: 'Hide swear words', rule: { words: ['fuck', 'shit', 'wtf', 'bullshit', 'crap', 'idiots'], then: { op: 'hide' } } },
  { id: 't-emojis', name: 'Review comments that are only emojis', rule: { words: [], when: ['emojis'], type: 'comment', then: { op: 'review' } } },
  { id: 't-mentions', name: 'Review comments that are only mentions', rule: { words: [], when: ['mentions'], type: 'comment', then: { op: 'review' } } },
  { id: 't-scam', name: 'Hide scam DMs with links', rule: { words: ['verify', 'suspended', 'appeal', 'violation'], when: ['link'], type: 'dm', then: { op: 'hide' } } },
]
/** How many of today's conversations a rule would have caught. */
export const caughtToday = (convs: Conversation[], r: RuleDraft, now: number) => {
  const d = new Date(now); d.setHours(0, 0, 0, 0)
  return convs.filter(c => c.at >= d.getTime() && matches({ ...r, id: '', on: true, uses: 0, origin: '' }, c)).length
}

/** A teammate answers what is assigned to them a few minutes later (scripted). */
export const TEAM_DELAY = 4 * 60_000

const SENT: Record<Sentiment, string> = { positive: 'positive', neutral: 'neutral', negative: 'negative' }
const TYPE: Record<ConvType, string> = { comment: 'comments', dm: 'messages', mention: 'mentions', review: 'reviews', ad: 'ad comments' }

export type Cond = 'link' | 'email' | 'emojis' | 'mentions'
export const COND: Record<Cond, string> = { link: 'contains a link', email: 'contains an email', emojis: 'is only emojis', mentions: 'is only mentions' }
const EMOJI = /\p{Extended_Pictographic}|\uFE0F|\u200D/gu
/** Each condition, read on what the customer wrote. */
export const CHECK: Record<Cond, (t: string) => boolean> = {
  link: t => /https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|co|io|net|org|shop|store|ly|link|xyz|site|online|app)(?:\/|\b)/i.test(t.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '')),
  email: t => /[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(t),
  emojis: t => /\p{Extended_Pictographic}/u.test(t) && !t.replace(EMOJI, '').replace(/[\s\p{P}]/gu, ''),
  mentions: t => /@\w/.test(t) && !t.replace(/@[\w.]+/g, '').replace(/[\s\p{P}]/gu, ''),
}

export const whenText = (r: Pick<InboxRule, 'words' | 'network' | 'type' | 'when'>) =>
  [[r.words.length && `says ${r.words.map(w => `“${w}”`).join(', ')}`, ...(r.when ?? []).map(c => COND[c])].filter(Boolean).join(' and '),
    r.type && `in ${TYPE[r.type]}`, r.network && `on ${NETWORK_LABEL[r.network]}`].filter(Boolean).join(' ')

export const thenText = (o: RuleOp) =>
  o.op === 'label' ? `Label ${o.value}` : o.op === 'assign' ? `Assign to ${o.value === 'sam' ? 'you' : ROSTER[o.value].short}` : o.op === 'hide' ? 'Hide' : o.op === 'review' ? 'Mark reviewed' : `Mark ${SENT[o.value]}`

const said = (c: Conversation) => c.messages.filter(m => m.from === 'them').map(m => m.text).join(' ').toLowerCase()

/** The rule fits this conversation (it is on, the network and type match, one word is there). */
export const matches = (r: InboxRule, c: Conversation) => {
  const words = r.words.filter(w => w.trim()), when = r.when ?? []
  if (!r.on || (!words.length && !when.length) || (r.network && r.network !== c.network) || (r.type && r.type !== c.type)) return false
  const text = c.messages.filter(m => m.from === 'them').map(m => m.text).join(' ')
  return (!words.length || words.some(w => said(c).includes(w.trim().toLowerCase()))) && when.every(k => CHECK[k](text))
}

/** What the rule changes on the conversation, or nothing when it is already so. */
export function effect(o: RuleOp, c: Conversation): Partial<Conversation> | undefined {
  switch (o.op) {
    case 'label': return c.labels?.includes(o.value) ? undefined : { labels: [...(c.labels ?? []), o.value] }
    case 'assign': return c.assignee === o.value ? undefined : { assignee: o.value, teamDue: TEAMMATES.includes(o.value) ? c.at + TEAM_DELAY : undefined, assignNote: o.value === 'sam' ? undefined : { by: 'nova', text: handoffNote(c) } }
    case 'hide': return c.status === 'hidden' ? undefined : { ...hideFrom(c, 'rule'), note: 'Hidden by Nova · Inbox rule', reviewed: true, reviewedBy: 'nova' }
    case 'review': return c.reviewed ? undefined : { reviewed: true, reviewedBy: 'nova' }
    case 'sentiment': return c.sentiment === o.value ? undefined : { sentiment: o.value }
  }
}

/** Past tense for the journal: "Labelled @ana.climbs Refund". */
export function didText(o: RuleOp, who: string) {
  switch (o.op) {
    case 'label': return `Labelled ${who} “${o.value}”`
    case 'assign': return `Assigned ${who} to ${o.value === 'sam' ? 'you' : ROSTER[o.value].short}`
    case 'hide': return `Hid ${who}`
    case 'review': return `Marked ${who} reviewed`
    case 'sentiment': return `Marked ${who} ${o.value}`
  }
}

const FILLER = /\b(?:all|any|every|the|requests?|messages?|comments?|dms?|reviews?|mentions?|posts?|people|customers?|about|mentioning|that|which|who|say|says|saying|with|containing|on (?:her|its) own|automatically|always)\b/g

/** The words a sentence like "refund requests" or "messages about crypto or followers" points at. */
export const wordsOf = (phrase: string) =>
  phrase.toLowerCase().replace(FILLER, ' ').split(/,|\bor\b|\band\b/).map(w => w.replace(/[“”"']/g, '').replace(/\s+/g, ' ').trim()).filter(Boolean)
