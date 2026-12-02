// Inbox filters: one predicate shared by the Inbox, saved views and ⌘K, so the counts agree everywhere.
import type { Network } from '../../app/types'
import { DAY } from '../../app/time'
import { NETWORK_LABEL } from '../../data/agents'
import { hiddenOf, isSpam, ROSTER, type Assignee, type Conversation, type ConvType, type HiddenBy, type Sentiment } from '../../data/inbox'

export type Filters = {
  network?: Network; type?: ConvType; sentiment?: Sentiment; intent?: boolean
  date?: 'today' | '7d' | '30d'; who?: Assignee | 'none'; label?: string; review?: 'todo' | 'done'; q?: string
  /** One post: its comments only (see postKey). */
  post?: string
  /** One profile (Atlas's account id; the network id is its main account). */
  account?: string
  /** Hidden by Nova, an Inbox rule or Sam; marked as spam; deleted from the network. */
  hiddenBy?: HiddenBy; spam?: boolean; removed?: boolean
  /** Agorapulse's « Approval workflow » filter: waiting on Claire's OK. */
  approval?: boolean
}
export const HIDDEN_BY: Record<HiddenBy, string> = { nova: 'Nova', vega: 'Vega', rule: 'an Inbox rule', sam: 'you' }

/** The post a comment hangs under, without the per-comment details ("Reel · “The Ridge on the GR20”"). */
export const postKey = (c: Pick<Conversation, 'post'>) => c.post?.match(/^[^“]*“[^”]+”/)?.[0] ?? c.post
export type SavedView = { id: string; name: string; view: string; f: Filters }

export const DATES: Record<NonNullable<Filters['date']>, string> = { today: 'Today', '7d': 'Last 7 days', '30d': 'Last 30 days' }
const TYPES: Record<ConvType, string> = { comment: 'comments', dm: 'messages', mention: 'mentions', review: 'reviews', ad: 'ad comments' }

const dayStart = (t: number) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() }
const since = (d: NonNullable<Filters['date']>, now: number) => (d === 'today' ? dayStart(now) : now - (d === '7d' ? 7 : 30) * DAY)

export function matchFilters(c: Conversation, f: Filters, now: number) {
  return (!f.network || c.network === f.network) && (!f.type || c.type === f.type) && (!f.sentiment || c.sentiment === f.sentiment) &&
    (!f.intent || (c.intent ?? 0) >= 0.6) && (!f.date || c.at >= since(f.date, now)) &&
    (!f.who || (f.who === 'none' ? !c.assignee : c.assignee === f.who)) && (!f.label || !!c.labels?.includes(f.label)) &&
    (!f.review || (f.review === 'done') === !!c.reviewed) && (!f.post || postKey(c) === f.post) && (!f.account || (c.account ?? c.network) === f.account) &&
    (!f.hiddenBy || hiddenOf(c) === f.hiddenBy) && (!f.spam || isSpam(c)) && (!f.removed || !!c.removed) && (!f.approval || c.status === 'claire') &&
    (!f.q || `${c.author} ${c.messages.map(m => m.text).join(' ')}`.toLowerCase().includes(f.q.toLowerCase()))
}

export const isEmpty = (f: Filters) => !Object.values(f).some(v => v !== undefined && v !== false && v !== '')

/** "negative Instagram messages from the last 7 days, assigned to Léo". */
export function describe(f: Filters) {
  const what = [f.review === 'todo' ? 'unreviewed' : f.review === 'done' ? 'reviewed' : '', f.sentiment ?? '', f.network ? NETWORK_LABEL[f.network] : '', f.type ? TYPES[f.type] : 'conversations'].filter(Boolean).join(' ')
  const extra = [
    f.date && (f.date === 'today' ? 'from today' : `from the ${DATES[f.date].toLowerCase()}`),
    f.label && `labelled “${f.label}”`, f.who && (f.who === 'none' ? 'not assigned' : `assigned to ${f.who === 'sam' ? 'you' : ROSTER[f.who].short}`),
    f.intent && 'with buying intent', f.q && `mentioning “${f.q}”`, f.post && `on ${f.post}`,
    f.approval && 'waiting on Claire', f.spam && 'marked as spam', f.removed && 'deleted from the network', f.hiddenBy && `hidden by ${HIDDEN_BY[f.hiddenBy]}`,
  ].filter(Boolean)
  const tail = extra.length > 1 ? `${extra.slice(0, -1).join(', ')} and ${extra[extra.length - 1]}` : extra[0] ?? ''
  return tail ? `${what} ${tail}` : what
}

const NETS: [RegExp, Network][] = [[/linkedin/, 'linkedin'], [/tiktok/, 'tiktok'], [/instagram|insta\b|\big\b/, 'instagram'], [/facebook|\bfb\b/, 'facebook'], [/youtube/, 'youtube'], [/\bx\b|twitter/, 'x'], [/google/, 'google'], [/trustpilot/, 'trustpilot']]

/** "show me negative Instagram DMs this week" → filters. Undefined when the sentence names no Inbox items. */
export function parseFilters(t: string): Filters | undefined {
  if (!/^(?:show|find|list|filter|open|which|what)\b/.test(t)) return
  const type: ConvType | undefined = /\bad comments?\b/.test(t) ? 'ad' : /\b(dms?|messages?|private)\b/.test(t) ? 'dm' : /\bcomments?\b/.test(t) ? 'comment' : /\bmentions?\b/.test(t) ? 'mention' : /\breviews?\b/.test(t) ? 'review' : undefined
  const hiddenBy: HiddenBy | undefined = /hidden by nova|nova (?:hid|hides|has hidden)\b|did nova hide/.test(t) ? 'nova' : /hidden by (?:a |my )?rules?|rules? (?:hid|hides)\b/.test(t) ? 'rule' : /hidden by me|\bi hid\b/.test(t) ? 'sam' : undefined
  const spam = /\bspam\b/.test(t) || undefined, removed = /\bdeleted\b/.test(t) || undefined
  if (!type && !hiddenBy && !spam && !removed && !/waiting on claire|\b(conversations?|inbox|items?)\b/.test(t)) return
  const who = t.match(/assigned to (me|claire|l[eé]o|yanis)/)?.[1]
  const f: Filters = {
    type, network: NETS.find(([re]) => re.test(t))?.[1],
    sentiment: /\bnegative|angry|unhappy\b/.test(t) ? 'negative' : /\bpositive|happy\b/.test(t) ? 'positive' : undefined,
    date: /\btoday\b/.test(t) ? 'today' : /this week|7 days|last week/.test(t) ? '7d' : /this month|30 days/.test(t) ? '30d' : undefined,
    review: /\bunreviewed|to review|not reviewed\b/.test(t) ? 'todo' : undefined,
    intent: /buying intent|want to buy|leads?\b/.test(t) || undefined,
    hiddenBy, spam, removed, approval: /waiting on claire|to approve|pending approval/.test(t) || undefined,
    who: who === 'me' ? 'sam' : who === 'claire' ? 'claire' : who === 'yanis' ? 'yanis' : who ? 'leo' : /\bunassigned|not assigned\b/.test(t) ? 'none' : undefined,
  }
  return Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined)) as Filters
}

/** Filters as URL search params (⌘K opens the Inbox with them), and back. */
export const toSearch = (f: Filters) => new URLSearchParams(Object.entries(f).filter(([, v]) => v !== undefined && v !== false && v !== '').map(([k, v]) => [k, String(v)])).toString()
export function fromSearch(p: URLSearchParams): Filters | undefined {
  const f: Filters = {}
  for (const k of ['network', 'type', 'sentiment', 'date', 'who', 'review', 'q', 'post', 'account', 'label'] as const) { const v = p.get(k); if (v) (f as Record<string, string>)[k] = v }
  for (const k of ['intent', 'spam', 'removed', 'approval'] as const) if (p.get(k) === 'true') f[k] = true
  const h = p.get('hiddenBy'); if (h === 'nova' || h === 'rule' || h === 'sam') f.hiddenBy = h
  return isEmpty(f) ? undefined : f
}
