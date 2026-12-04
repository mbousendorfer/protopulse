import type { State } from '../../app/state'
import type { Decision, Handoff, LogEntry, Network } from '../../app/types'
import { actionOf, addRule, agentOf, now, pushHandoff, notify, pushLog, removeHandoff, uid } from '../../app/core'
import { DEMO_START, hhmm, MIN } from '../../app/time'
import { EVENTS, LAYER_MENTIONS, LESSONS, SEARCHES, type CompEvent, type Mention, type Move, type Search, type Sentiment } from '../../data/listening'
import { acceptPending, deleteTag, saveTag, seedTags, TAG_BATCH, TAG_DEFS, tagNew, undoTags, type TagDef } from './tags'
import { allMentions, listeningReport, type ReportSection, trendOf, trendsOf, learnCandidate, relearned, ruleTextFor, trendWithAtlas, netLabel, theirTop, creatorOf, competitorName, eventsOf, firstEvent, FIRST_EVENT_MS, activeSearches, alertSentence, alertValue, alertWindow, competitorCap, mentionOf, negativeLastHour, searchCap, sentimentOf, spikeFactor, spikeMentions, USUAL_NEGATIVE_PER_HOUR, watchedCount } from './model'
import type { Alert } from '../insights/alerts'
import { briefSage } from '../strategy/slice'

/** A competitor Echo watches, with the accounts it follows on each network. */
export type Watched = { id: string; name: string; website: string; accounts: { network: Network; handle: string }[]; tracking: boolean; since: number; custom?: boolean }

const WATCH: Watched[] = [
  { id: 'peakline', name: 'Peakline', website: 'peakline.eu', tracking: true, since: Date.UTC(2025, 3, 2), accounts: [{ network: 'instagram', handle: '@peakline' }, { network: 'tiktok', handle: '@peakline' }, { network: 'facebook', handle: 'Peakline' }, { network: 'youtube', handle: '@peaklineoutdoor' }] },
  { id: 'norro', name: 'Norrø', website: 'norro.no', tracking: true, since: Date.UTC(2025, 3, 2), accounts: [{ network: 'instagram', handle: '@norro_official' }, { network: 'linkedin', handle: 'Norrø AS' }, { network: 'youtube', handle: '@norrofilms' }] },
  { id: 'trailkind', name: 'Trailkind', website: 'trailkind.com', tracking: true, since: Date.UTC(2025, 6, 14), accounts: [{ network: 'tiktok', handle: '@trailkind' }, { network: 'instagram', handle: '@trailkind' }, { network: 'x', handle: '@trailkind' }] },
  { id: 'basecamp', name: 'Basecamp Co.', website: 'basecamp-co.fr', tracking: true, since: Date.UTC(2025, 3, 2), accounts: [{ network: 'facebook', handle: 'Basecamp Co.' }, { network: 'instagram', handle: '@basecampco' }, { network: 'x', handle: '@basecampco' }] },
]

export type EventState = { status: 'handed' | 'done' | 'dismissed'; move: string; result: string; at: number }

export type ListeningState = {
  events: Record<string, EventState>
  lessons: Record<string, 'tested' | 'dismissed'>
  trends: Record<string, 'handed' | 'dismissed'>
  mentions: Record<string, 'replied' | 'hidden' | 'handed'>
  searches: Search[]
  /** Your corrections and tags on mentions. */
  sentiment: Record<string, Sentiment>
  tags: Record<string, string[]>
  alerts: Alert[]
  watch: Watched[]
  /** Mentions Echo filed during the session, newest first (see allMentions). */
  live: Mention[]
  /** The spike card that had Echo pause Atlas, while Atlas is still paused for it. */
  pausedAtlas?: string
  /** Echo keeps an eye on a spike until `until`, then reports. */
  watchSpike?: { until: number; from: number; card: string }
  /** Alert rules: when each last fired, and the mentions behind it. */
  fired: Record<string, number>
  hits: Record<string, string[]>
  /** Last time Echo checked her alert rules. */
  checkedAt?: number
  /** Events Echo raised on competitors you added. */
  customEvents: CompEvent[]
  /** Creators you (or Echo, on Act) shortlisted, and the ones Nova contacted. */
  creators: Record<string, 'listed' | 'proposed' | 'contacted'>
  /** Sam's tags and their rules; mentions Echo already filed; tags waiting for Sam's OK (Draft/Suggest). */
  tagDefs: TagDef[]
  filed: Record<string, true>
  /** Mentions you opened or marked as seen. */
  seen: Record<string, true>
  pendingTags: Record<string, string[]>
  /** The last batch approved from the Desk, so its Undo can take the tags off again. */
  lastBatch?: { before: Record<string, string[] | null>; pending: Record<string, string[]> }
  /** Words Echo learned from your corrections, each backed by a Playbook rule; words you said no to. */
  learned?: { word: string; sentiment: Sentiment; rule: string }[]
  skipLearn?: Record<string, true>
  /** Suggested competitors you dismissed. */
  skipSuggest?: Record<string, true>
  /** X mentions liked (by you or by Echo), and the ones reposted. */
  liked?: Record<string, true>
  reposted?: Record<string, true>
  /** You said no to Echo's like batch: on Draft she stops asking. */
  skipLike?: boolean
}

const ALERTS: Alert[] = [
  // Large sensitivity: 3× Echo's usual 8 negative mentions an hour, the same bar as her spike guardrail.
  { id: 'la1', subject: 'brand', condition: 'gets more than', threshold: 24, unit: ' negative mentions in 1 h', to: 'claire', on: true },
  { id: 'la2', subject: 'competitors', condition: 'gets more than', threshold: 200, unit: ' mentions in 1 h', to: 'desk', on: true },
  { id: 'la3', subject: 's9', condition: 'gets more than', threshold: 1, unit: ' mention from press', to: 'claire', on: true },
]

export const initialListening = (): ListeningState => ({ events: {}, lessons: {}, trends: {}, mentions: {}, searches: structuredClone(SEARCHES), sentiment: {}, tags: seedTags({ listening: { watch: WATCH } as ListeningState }), tagDefs: structuredClone(TAG_DEFS), filed: {}, seen: {}, pendingTags: {}, learned: [], skipLearn: {}, skipSuggest: {}, liked: {}, reposted: {}, alerts: structuredClone(ALERTS), watch: structuredClone(WATCH), live: [],
  // The press mention on “PFAS rainwear” came in overnight: Echo already raised it (Nova's PFAS card).
  fired: { la3: DEMO_START }, hits: {}, customEvents: [], creators: {} })

export const MENTION_NET: Record<string, Network | undefined> = { Instagram: 'instagram', TikTok: 'tiktok', X: 'x', LinkedIn: 'linkedin', Facebook: 'facebook', YouTube: 'youtube' }
/** Nova answers on the social networks Fernway is connected to; Web and Reddit mentions can't be answered from here. */
export const canReply = (m: Mention) => !!MENTION_NET[m.network]
export type MentionOp = 'nova' | 'hide' | 'unhide' | 'tag' | 'sentiment' | 'atlas'

export type ListeningAction =
  | { type: 'listening/move'; event: string; index: number }
  | { type: 'listening/watchSave'; w: Watched; at?: number }
  | { type: 'listening/watchToggle'; id: string }
  | { type: 'listening/watchDelete'; id: string }
  | { type: 'listening/lesson'; id: string; test: boolean }
  | { type: 'listening/trend'; id: string; hand: boolean }
  | { type: 'listening/trends'; ids: string[] }
  | { type: 'listening/dismiss'; event: string }
  | { type: 'listening/unseen'; ids: string[] }
  | { type: 'listening/reopen'; kind: 'trends' | 'lessons' | 'events'; id: string }
  | { type: 'listening/mention'; id: string; action: 'replied' | 'hidden' }
  | { type: 'listening/searchSave'; search: Search }
  | { type: 'listening/searchToggle'; id: string }
  | { type: 'listening/searchDelete'; id: string }
  | { type: 'listening/mentions'; ids: string[]; op: MentionOp; tag?: string; sentiment?: Sentiment }
  | { type: 'listening/alertSave'; alert: Alert }
  | { type: 'listening/alertToggle'; id: string }
  | { type: 'listening/alertDelete'; id: string }
  | { type: 'listening/creator'; handle: string; op: 'list' | 'unlist' | 'propose' }
  | { type: 'listening/testFormat'; network: Network; competitor: string }
  | { type: 'listening/tagSave'; def: TagDef }
  | { type: 'listening/seen'; ids: string[] }
  | { type: 'listening/tagDelete'; id: string }
  | { type: 'listening/tagAccept'; id?: string; tag?: string }
  | { type: 'listening/learn'; word: string; sentiment: Sentiment }
  | { type: 'listening/learnSkip'; word: string }
  | { type: 'listening/suggestSkip'; id: string; back?: boolean }
  | { type: 'listening/reportClaire'; search: string; sections: ReportSection[] }
  | { type: 'listening/like'; ids: string[]; on: boolean }
  | { type: 'listening/repost'; id: string }

const patch = (s: State, p: Partial<ListeningState>): State => ({ ...s, listening: { ...s.listening, ...p } })
const setEvent = (s: State, id: string, e: Omit<EventState, 'at'>): State => patch(s, { events: { ...s.listening.events, [id]: { ...e, at: now(s) } } })

const COUNTER: Record<string, { network: Network; text: string }> = {
  'e-peak-price': { network: 'instagram', text: 'Built to last, not to discount. The Ridge 28L: repairable for life, 2,400 five-star reviews, and the same price all year.' },
  'e-trail-viral': { network: 'tiktok', text: 'Ridge 28L vs. a garden hose. Watch the first 2 seconds and you’ll see why we don’t sell rain covers.' },
  'e-norro-repair': { network: 'linkedin', text: '1,200 bags repaired this year. Not a promise, a number. Here’s what our workshop fixed most, and how we design around it.' },
  'e-basecamp-recall': { network: 'instagram', text: 'What your bottle is made of matters. The Summit Bottle is lab-tested, BPA-free and guaranteed for life. Full results on our materials page.' },
  'e-peak-black': { network: 'instagram', text: 'We’re closed this week. Go outside. #FernwayTrailWeek' },
  'e-peak-tiktok': { network: 'tiktok', text: 'What’s in your Ridge? Episode 1 with @sarah.hikes, 3 days on the GR20.' },
}

/** Atlas's counter-post for an event: the written one, else a first draft. Chat shows the same text as the Desk card. */
export const counterDraft = (ev: CompEvent) => COUNTER[ev.id] ?? { network: 'instagram' as Network, text: `Our answer to ${ev.title.toLowerCase()}, without naming anyone. Draft v1.` }

/** Apply a counter-move: hand it to the right agent and record the follow-up. */
export function applyMove(s: State, ev: CompEvent, move: Move): State {
  switch (move.kind) {
    case 'counter': {
      const c = counterDraft(ev)
      const next = pushHandoff(s, {
        agent: 'atlas', kind: 'approval', urgency: 'today', topic: 'Counter-post', action: 'atlas-competitor', chain: ['echo', 'atlas'], ref: ev.id,
        title: `Counter-post: ${move.label.replace(/^Counter-post by Atlas: /, '').replace(/^Atlas /, '')}`,
        context: `Answer to: ${ev.title}. Atlas wrote it without naming ${ev.competitor === 'norro' ? 'Norrø' : ev.competitor === 'basecamp' ? 'Basecamp Co.' : ev.competitor[0].toUpperCase() + ev.competitor.slice(1)}.`,
        why: 'Anything that answers a competitor is locked to Suggest: you publish it.', confidence: 71, link: `/listening/competitors/${ev.id}`,
        rules: ['Never name a competitor in a post'],
        preview: { type: 'post', network: c.network, slot: 'Today, 18:00', text: [c.text] },
      })
      return setEvent(next, ev.id, { status: 'handed', move: move.label, result: 'Atlas drafted it. The post is on your Desk.' })
    }
    case 'sage': {
      const brief = /repair/i.test(move.label) ? 'Repair Week in January: answer Norrø with our repair numbers, goal 1,000 repair requests.'
        : /customer-story/i.test(move.label) ? 'Customer-story series in January, goal 2,000 new followers.'
        : `Response campaign to ${ev.title}: talk durability, not price. Goal 300 orders of the Ridge 28L.`
      return setEvent(briefSage(s, brief, `Echo · ${ev.title}`), ev.id, { status: 'handed', move: move.label, result: 'Sage built a campaign plan. It’s on your Desk.' })
    }
    case 'sales': return tellSales(s, ev, move)
    case 'nova':
      return setEvent(pushLog(s, { agent: 'nova', text: `Counter-move: ${move.label}`, status: 'approved', reason: `Echo’s counter-move to: ${ev.title}` }), ev.id, { status: 'done', move: move.label, result: 'Nova is on it.' })
    case 'lesson':
      return setEvent(s, ev.id, { status: 'done', move: move.label, result: 'Added to Echo’s lessons.' })
    case 'none':
      return setEvent(s, ev.id, { status: 'dismissed', move: move.label, result: 'Dismissed. Echo keeps watching.' })
  }
}


function handTrend(s: State, id: string, why = 'You handed this trend to Atlas from Listening.'): State {
  const t = trendOf(s, id)
  if (!t || trendWithAtlas(s, id)) return s
  const next = pushHandoff(s, {
    agent: 'atlas', kind: 'approval', urgency: 'today', topic: 'Trend post', action: 'atlas-trend', chain: ['echo', 'atlas'], ref: `trend:${id}`,
    title: `Trend post: ${t.name}`, context: `${t.networks} · ${t.growth}. ${t.fitWhy}`,
    why, confidence: 70, link: '/publishing/calendar',
    preview: { type: 'post', network: /tiktok/i.test(t.networks) ? 'tiktok' : /linkedin/i.test(t.networks) ? 'linkedin' : 'instagram', slot: 'Tomorrow, 18:00', text: [t.search ? `${t.name}: you keep telling us about it, so here’s ours. Draft v1: edit before approving.` : `Our take on ${t.name.toLowerCase()}, the Fernway way. Draft v1: edit before approving.`] },
    sources: t.search ? [{ label: t.growth, from: `Listening › Mentions · “${s.listening.searches.find(x => x.id === t.search)?.name ?? 'search'}”` }] : undefined,
  })
  return patch(next, { trends: { ...next.listening.trends, [id]: 'handed' } })
}

export function reduceListening(s: State, a: ListeningAction): State {
  const next = reduceListeningRaw(s, a)
  return next === s ? s : syncGuardrails(next)
}

function reduceListeningRaw(s: State, a: ListeningAction): State {
  switch (a.type) {
    case 'listening/watchSave': {
      const exists = s.listening.watch.some(w => w.id === a.w.id)
      if (!exists && a.w.tracking && watchedCount(s) >= competitorCap(s)) return capped(s, `Echo already watches ${competitorCap(s)} competitors, your cap. Pause one first, or raise the cap in Echo’s guardrails.`)
      // Undo of a removal brings the rival back where it was, with its date: no new backfill, no « Started watching ».
      if (!exists && a.at !== undefined) return patch(s, { watch: [...s.listening.watch.slice(0, a.at), a.w, ...s.listening.watch.slice(a.at)] })
      const watch = exists ? s.listening.watch.map(w => (w.id === a.w.id ? a.w : w)) : [...s.listening.watch, { ...a.w, since: now(s) }]
      const next = { ...s, listening: { ...s.listening, watch } }
      return exists ? next : notify(pushLog(next, { agent: 'echo', text: `Started watching ${a.w.name} on ${a.w.accounts.length} account${a.w.accounts.length > 1 ? 's' : ''}`, status: 'done', reason: 'You added a competitor' }), `Echo is reading ${a.w.name}’s last 30 days. Benchmark in about 10 minutes, first events within the hour.`)
    }
    case 'listening/watchToggle': {
      const w = s.listening.watch.find(x => x.id === a.id)!
      if (!w.tracking && watchedCount(s) >= competitorCap(s)) return capped(s, `Echo already watches ${competitorCap(s)} competitors, your cap. Pause one first, or raise the cap in Echo’s guardrails.`)
      const next = { ...s, listening: { ...s.listening, watch: s.listening.watch.map(x => (x.id === a.id ? { ...x, tracking: !x.tracking } : x)) } }
      return pushLog(next, { agent: 'echo', text: w.tracking ? `Paused watching ${w.name}` : `Resumed watching ${w.name}`, status: 'done', reason: 'You changed the competitor list' })
    }
    case 'listening/watchDelete': {
      const w = s.listening.watch.find(x => x.id === a.id)!
      return pushLog({ ...s, listening: { ...s.listening, watch: s.listening.watch.filter(x => x.id !== a.id) } }, { agent: 'echo', text: `Stopped watching ${w.name} and removed it`, status: 'done', reason: 'You changed the competitor list' })
    }
    case 'listening/move': {
      const ev = eventsOf(s).find(e => e.id === a.event)
      const move = ev?.moves[a.index]
      if (!ev || !move) return s
      // The event is settled here: every Desk card about it goes too.
      const next = applyMove(withoutEventCards(s, ev), ev, move)
      const st = next.listening.events[ev.id]
      return st && next.notice === s.notice
        ? notify(next, `${competitorName(s, ev.competitor)}: ${st.result}`, st.status === 'handed' ? { link: { to: '/', label: 'Review on Desk' } } : {})
        : next
    }
    case 'listening/dismiss': {
      const ev = eventsOf(s).find(e => e.id === a.event)
      return ev ? setEvent(withoutEventCards(s, ev), ev.id, { status: 'dismissed', move: 'Dismissed', result: 'Dismissed. Echo keeps watching.' }) : s
    }
    case 'listening/lesson': {
      const l = LESSONS.find(x => x.id === a.id)
      if (!l) return s
      let next = patch(s, { lessons: { ...s.listening.lessons, [a.id]: a.test ? 'tested' : 'dismissed' } })
      if (a.test) next = pushHandoff(next, {
        agent: 'atlas', kind: 'approval', urgency: 'week', topic: 'Lesson test', action: 'atlas-fill', chain: ['echo', 'atlas'],
        title: `Test: ${l.text}`, context: l.evidence, why: 'You asked Atlas to test one of Echo’s lessons.', confidence: 66, link: '/publishing/calendar',
        preview: { type: 'post', network: /tiktok/i.test(l.text) ? 'tiktok' : /linkedin/i.test(l.text) ? 'linkedin' : 'instagram', slot: 'This week', text: [l.idea] },
      })
      return next
    }
    case 'listening/reopen': {
      const rest = { ...s.listening[a.kind] }
      delete rest[a.id]
      return patch(s, { [a.kind]: rest })
    }
    case 'listening/trend':
      return a.hand ? told(s, handTrend(s, a.id), 1) : patch(s, { trends: { ...s.listening.trends, [a.id]: 'dismissed' } })
    case 'listening/trends': {
      const next = a.ids.reduce((x, id) => handTrend(x, id), s)
      return told(s, next, a.ids.length)
    }
    case 'listening/mention': {
      const m = mentionOf(s, a.id)
      if (!m) return s
      const next = patch(s, { mentions: { ...s.listening.mentions, [a.id]: a.action } })
      return a.action === 'replied'
        ? notify(pushLog(next, { agent: 'nova', text: `Drafted a reply to ${m.author} on ${m.network}`, status: 'done', reason: 'You asked from Listening' }), `Nova is drafting a reply to ${m.author}.`, { link: { to: '/', label: 'Review on Desk' } })
        : pushLog(next, { agent: 'echo', text: `Hid ${m.author}’s mention from the feed`, status: 'done', reason: 'You hid it' })
    }
    case 'listening/searchSave': {
      const exists = s.listening.searches.some(x => x.id === a.search.id)
      if (!exists && !a.search.paused && activeSearches(s) >= searchCap(s)) return capped(s, SEARCH_CAP(s))
      // A brand-new search starts collecting now; one brought back by Undo keeps its data.
      const fresh = !exists && !a.search.id
      const searches = exists ? s.listening.searches.map(x => (x.id === a.search.id ? a.search : x)) : [fresh ? { ...a.search, id: uid('s'), volume: 0, startedAt: now(s) } : a.search, ...s.listening.searches]
      const next = patch(s, { searches })
      return fresh ? notify(pushLog(next, { agent: 'echo', text: `Started tracking “${a.search.name}”`, status: 'done', reason: 'You created a search', link: '/listening/mentions?searches=manage' }), `Echo is collecting the last 7 days for “${a.search.name}”. Results in about 10 minutes.`) : next
    }
    case 'listening/searchToggle': {
      const x = s.listening.searches.find(y => y.id === a.id)
      if (x?.paused && activeSearches(s) >= searchCap(s)) return capped(s, SEARCH_CAP(s))
      return patch(s, { searches: s.listening.searches.map(y => (y.id === a.id ? { ...y, paused: !y.paused } : y)) })
    }
    case 'listening/searchDelete':
      return patch(s, { searches: s.listening.searches.filter(x => x.id !== a.id) })
    case 'listening/mentions':
      return mentionsBulk(s, a)
    case 'listening/alertSave': {
      const exists = s.listening.alerts.some(x => x.id === a.alert.id)
      const alerts = exists ? s.listening.alerts.map(x => (x.id === a.alert.id ? a.alert : x)) : [...s.listening.alerts, { ...a.alert, id: uid('la') }]
      return patch(s, { alerts })
    }
    case 'listening/alertToggle':
      return patch(s, { alerts: s.listening.alerts.map(x => (x.id === a.id ? { ...x, on: !x.on } : x)) })
    case 'listening/alertDelete':
      return patch(s, { alerts: s.listening.alerts.filter(x => x.id !== a.id) })
    case 'listening/testFormat': return testFormat(s, a.network, a.competitor)
    case 'listening/seen': return patch(s, { seen: { ...s.listening.seen, ...Object.fromEntries(a.ids.map(id => [id, true as const])) } })
    case 'listening/unseen': return patch(s, { seen: Object.fromEntries(Object.entries(s.listening.seen).filter(([id]) => !a.ids.includes(id))) })
    case 'listening/tagSave': return saveTag(s, a.def)
    case 'listening/tagDelete': return deleteTag(s, a.id)
    case 'listening/tagAccept': return acceptPending(s, a.id && a.tag ? { id: a.id, tag: a.tag } : undefined)
    case 'listening/suggestSkip': {
      const skipSuggest = { ...s.listening.skipSuggest }
      if (a.back) delete skipSuggest[a.id]; else skipSuggest[a.id] = true
      return patch(s, { skipSuggest })
    }
    case 'listening/like': return setLiked(s, a.ids, a.on)
    case 'listening/repost': return proposeRepost(s, a.id)
    case 'listening/reportClaire': return reportToClaire(s, a.search, a.sections)
    case 'listening/learn': return learn(s, a.word, a.sentiment, 'You approved it from Listening')
    case 'listening/learnSkip': return patch({ ...s, handoffs: s.handoffs.filter(h => h.ref !== `learn:${a.word}`) }, { skipLearn: { ...s.listening.skipLearn, [a.word]: true } })
    case 'listening/creator':
      return a.op === 'propose' ? proposeCollab(s, a.handle, 'You asked from Listening › Creators.') : setCreator(s, a.handle, a.op === 'list' ? 'listed' : undefined)
  }
}

export { sentimentOf }

const firstName = (author: string) => author.replace(/^@/, '').split(/[._\s]/)[0].replace(/^\w/, c => c.toUpperCase())

/** Nova's first draft for a mention, by mood. */
function novaDraft(m: Mention, mood: Sentiment) {
  const n = firstName(m.author)
  if (mood === 'positive') return `Thanks ${n}, that made the team’s day. ${m.product ? `Enjoy the ${m.product} out there.` : 'See you on the trail.'}`
  if (mood === 'negative') return `${n}, sorry to read this. ${m.product ? `That’s not how the ${m.product} should behave.` : 'That’s not the experience we want for you.'} Can you send us a DM with your order number? We’ll sort it out today.`
  return `Hi ${n}, thanks for the mention. Happy to help if you have any question about ${m.product ?? 'our gear'}.`
}

/** One change of yours on many mentions: one journal line, undoable 10 min (it puts these mentions back as they were and takes back the cards it raised), and its notice in the dock. */
function mentionsBulk(s: State, a: Extract<ListeningAction, { type: 'listening/mentions' }>): State {
  const r = mentionsChange(s, a)
  if (!r) return s
  const L = s.listening
  const pick = <T,>(o: Record<string, T>) => Object.fromEntries(a.ids.filter(id => id in o).map(id => [id, o[id]]))
  const cards = r.next.handoffs.filter(h => !s.handoffs.some(x => x.id === h.id)).map(h => h.id)
  const out = pushLog(r.next, {
    agent: r.agent, text: r.log, status: 'done', reason: 'Your call from Listening', link: '/listening/mentions', undoMinutes: 10,
    mentionsBefore: { ids: a.ids, mentions: pick(L.mentions), tags: pick(L.tags), sentiment: pick(L.sentiment), cards },
  })
  const told = notify(out, r.notice ?? r.log, { undo: out.log[0].id, link: r.link })
  return a.op === 'sentiment' ? offerLearning(told) : told
}

/** What putting mentions back as they were looks like (see mentionsBulk). */
function undoMentions(s: State, b: NonNullable<LogEntry['mentionsBefore']>): State {
  const back = <T,>(cur: Record<string, T>, was: Record<string, T>) => {
    const o = { ...cur }
    for (const id of b.ids) { if (id in was) o[id] = was[id]; else delete o[id] }
    return o
  }
  const L = s.listening
  return patch({ ...s, handoffs: s.handoffs.filter(h => !b.cards.includes(h.id)) }, { mentions: back(L.mentions, b.mentions), tags: back(L.tags, b.tags), sentiment: back(L.sentiment, b.sentiment) })
}

type MentionsChange = { next: State; agent: 'echo' | 'nova' | 'atlas'; log: string; notice?: string; link?: { to: string; label: string } }
function mentionsChange(s: State, a: Extract<ListeningAction, { type: 'listening/mentions' }>): MentionsChange | undefined {
  const ms = a.ids.map(id => mentionOf(s, id)).filter((m): m is Mention => !!m)
  if (!ms.length) return undefined
  const n = ms.length
  const noun = `${n} mention${n > 1 ? 's' : ''}`
  switch (a.op) {
    case 'nova': {
      let next = s
      const skipped: string[] = []
      for (const m of ms) {
        const network = MENTION_NET[m.network]
        if (!network || s.listening.mentions[m.id] === 'replied') { if (!network) skipped.push(m.network); continue }
        const mood = sentimentOf(s, m)
        next = pushHandoff(next, {
          agent: 'nova', kind: 'approval', urgency: mood === 'negative' ? 'today' : 'week', topic: 'Mention reply', action: mood === 'negative' ? 'nova-complaint' : 'nova-faq',
          chain: ['echo', 'nova'], ref: `mention:${m.id}`, title: `Reply to ${m.author}’s mention`, context: `${m.network} · reach ${m.reach.toLocaleString('en-GB')}${m.product ? ` · ${m.product}` : ''}`,
          why: 'You asked Nova to reply from Listening.', confidence: mood === 'negative' ? 76 : 88, link: '/listening/mentions',
          preview: { type: 'reply', network, author: m.author, text: m.text, draft: [novaDraft(m, mood)] },
        })
        next = patch(next, { mentions: { ...next.listening.mentions, [m.id]: 'replied' } })
      }
      const made = n - skipped.length
      return { next, agent: 'nova', log: `Drafted ${made} repl${made === 1 ? 'y' : 'ies'} to mentions, waiting on your Desk`, notice: `Nova drafted ${made} repl${made === 1 ? 'y' : 'ies'}${skipped.length ? `. ${skipped.length} on ${[...new Set(skipped)].join(' and ')} can’t be answered from here.` : '.'}`, link: { to: '/', label: 'Review on Desk' } }
    }
    case 'hide':
    case 'unhide': {
      const mentions = { ...s.listening.mentions }
      for (const m of ms) { if (a.op === 'hide') mentions[m.id] = 'hidden'; else delete mentions[m.id] }
      return { next: patch(s, { mentions }), agent: 'echo', log: `${a.op === 'hide' ? 'Hid' : 'Brought back'} ${noun}` }
    }
    case 'tag': {
      if (!a.tag) return undefined
      const tags = { ...s.listening.tags }
      for (const m of ms) tags[m.id] = [...new Set([...(tags[m.id] ?? []), a.tag])]
      return { next: patch(s, { tags }), agent: 'echo', log: `Tagged ${noun} “${a.tag}”` }
    }
    case 'sentiment': {
      if (!a.sentiment) return undefined
      const sentiment = { ...s.listening.sentiment }
      for (const m of ms) sentiment[m.id] = a.sentiment
      return { next: patch(s, { sentiment }), agent: 'echo', log: `You marked ${noun} as ${a.sentiment}.` }
    }
    case 'atlas': {
      let next = s
      // Handing the same mention twice would put two identical cards on the Desk.
      for (const m of ms.filter(m => !s.handoffs.some(h => h.ref === `mention-post:${m.id}`))) {
        next = pushHandoff(next, {
          agent: 'atlas', kind: 'approval', urgency: 'week', topic: 'Mention to post', action: 'atlas-fill', chain: ['echo', 'atlas'], ref: `mention-post:${m.id}`,
          title: `Post from ${m.author}’s mention`, context: m.text, why: 'You handed this mention to Atlas from Listening.', confidence: 72, link: '/publishing/calendar',
          preview: { type: 'post', network: MENTION_NET[m.network] ?? 'instagram', slot: 'Tomorrow, 18:00', text: [`“${m.text}” Thanks ${m.author}. ${m.product ? `The ${m.product}, ` : ''}seen by you.`] },
        })
        next = patch(next, { mentions: { ...next.listening.mentions, [m.id]: next.listening.mentions[m.id] ?? 'handed' } })
      }
      return { next, agent: 'atlas', log: `Atlas drafted ${n} post${n > 1 ? 's' : ''} from these mentions.`, link: { to: '/', label: 'Review on Desk' } }
    }
  }
}

const withoutEventCards = (s: State, ev: CompEvent): State => ({ ...s, handoffs: s.handoffs.filter(h => !(h.topic === 'Competitor' && EVENT_OF(s, h)?.id === ev.id)) })
const told = (s: State, next: State, n: number) => (next === s ? s : notify(next, n > 1 ? `Atlas is drafting ${n} trend posts. They’re on your Desk.` : 'Atlas is drafting the trend post. It’s on your Desk.', { link: { to: '/', label: 'Review on Desk' } }))

const EVENT_OF = (s: State, h: Handoff): CompEvent | undefined => {
  const own = h.ref ? s.listening.customEvents.find(e => e.id === h.ref) : undefined
  if (own) return own
  if (h.id === 'h-peakline' || /Peakline cut/.test(h.title)) return EVENTS.find(e => e.id === 'e-peak-price')
  if (/Trailkind/.test(h.title)) return EVENTS.find(e => e.id === 'e-trail-viral')
  if (/Norrø/.test(h.title)) return EVENTS.find(e => e.id === 'e-norro-repair')
  if (/Basecamp/.test(h.title)) return EVENTS.find(e => e.id === 'e-basecamp-recall')
}

export function onResolveListening(s: State, h: Handoff, d: Decision): State {
  if (h.ref?.startsWith('sales:')) {
    const ev = EVENTS.find(e => e.id === h.ref!.slice('sales:'.length))
    if (!ev) return s
    if (d.kind === 'approve') return sendSales(s, ev, d.edited ?? salesEmail(ev), 'You approved the email from the Desk')
    if (d.kind === 'reject') return patch(s, { events: Object.fromEntries(Object.entries(s.listening.events).filter(([k]) => k !== ev.id)) })
    return s
  }
  if (h.agent === 'echo' && h.ref === SPIKE_REF && d.kind === 'option') return spikeMove(s, h, d.index)
  if (h.ref?.startsWith('statement:') && d.kind === 'approve') return resumeAtlas(s, 'Claire’s statement is out')
  if (h.ref === SPIKE_REPLIES && d.kind === 'approve') return markSpikeReplied(s, true)
  if (h.ref === LIKE_BATCH) {
    if (d.kind === 'approve') return likeAlone(s, 'You approved the batch from the Desk')
    if (d.kind === 'reject') return patch(s, { skipLike: true })
    return s
  }
  if (h.ref?.startsWith('repost:') && d.kind === 'approve') {
    const m = mentionOf(s, h.ref.slice(7))
    // Once on X a repost is public: no Undo, and the card said so.
    return m ? pushLog(patch(s, { reposted: { ...s.listening.reposted, [m.id]: true } }), { agent: 'echo', text: `Reposted ${m.author}’s mention on X`, status: 'approved', reason: 'You approved the repost', link: '/listening/mentions' }) : s
  }
  if (h.ref?.startsWith('learn:')) {
    const c = learnCandidate(s)
    if (d.kind === 'approve' && c?.word === h.ref.slice(6)) return learn(s, c.word, c.sentiment, 'You approved it from the Desk')
    if (d.kind === 'reject') return patch(s, { skipLearn: { ...s.listening.skipLearn, [h.ref.slice(6)]: true } })
    return s
  }
  if (h.ref === TAG_BATCH) {
    if (d.kind === 'reject') return patch(s, { pendingTags: {} })
    if (d.kind === 'approve') return acceptPending(s, undefined, true)
  }
  if (h.ref?.startsWith('alert:') && d.kind === 'option' && d.index === 0) return mentionsBulk(s, { type: 'listening/mentions', ids: s.listening.hits[h.ref.slice('alert:'.length)] ?? [], op: 'nova' })
  if (h.topic === 'Competitor') {
    const ev = EVENT_OF(s, h)
    if (!ev) return s
    if (d.kind === 'reject') return setEvent(s, ev.id, { status: 'dismissed', move: 'Dismissed from the Desk', result: 'Dismissed. Echo keeps watching.' })
    if (d.kind !== 'option') return s
    const move = ev.moves.find(m => m.label === d.option)
      ?? (/atlas|counter/i.test(d.option) ? { label: d.option, agent: 'atlas', kind: 'counter' } as Move
        : /sage/i.test(d.option) ? { label: d.option, agent: 'sage', kind: 'sage' } as Move
        : /sales/i.test(d.option) ? { label: d.option, agent: 'echo', kind: 'sales' } as Move
        : /nova/i.test(d.option) ? { label: d.option, agent: 'nova', kind: 'nova' } as Move
        : /lesson/i.test(d.option) ? { label: d.option, agent: 'echo', kind: 'lesson' } as Move
        : { label: d.option, agent: 'echo', kind: 'none' } as Move)
    return applyMove(s, ev, move)
  }
  if (h.topic === 'Trend' && d.kind === 'approve') return handTrend(s, h.ref?.startsWith('topic:') ? h.ref.slice(6) : 't3', 'You approved Echo’s trend card.')
  if (h.id === 'h-trend' && d.kind === 'approve') return patch(s, { trends: { ...s.listening.trends, t1: 'handed' } })
  if (h.id === 'h-creator' && d.kind === 'option') {
    return d.index === 0 ? pushLog(s, { agent: 'nova', text: 'Sent a thank-you DM to @camille.outdoors', status: 'approved', reason: 'Your call on Echo’s creator alert', undoMinutes: 10 })
      : d.index === 1 ? setCreator(s, '@camille.outdoors', 'listed') : s
  }
  if (h.ref === CREATOR_EVENT && d.kind === 'option') return d.index === 0 ? proposeCollab(s, CREATOR_FIT, 'You picked it on Echo’s creator card.') : d.index === 1 ? setCreator(s, CREATOR_FIT, 'listed') : s
  if (h.ref?.startsWith('collab:')) {
    const handle = h.ref.slice('collab:'.length)
    if (d.kind === 'approve') return pushLog(setCreator(s, handle, 'contacted'), { agent: 'nova', text: `Sent a collab DM to ${handle}`, status: 'approved', reason: 'Echo’s creator shortlist', link: '/listening?kind=creators' })
    if (d.kind === 'reject') return setCreator(s, handle, 'listed')
  }
  return s
}

/* ---------- Negative spike ---------- */

export const SPIKE_REF = 'ev-spike'
const SPIKE_REPLIES = 'spike-replies'
const STATEMENT = 'We’ve seen your posts about the Storm Jacket seams. We’re sorry. Our workshop is checking the affected batch today. If yours leaks, send us your order number: we repair or replace it, free.'
const CARE = 'Sorry about this. That’s not how the Storm Jacket should behave. Send us your order number in DM: we’ll repair or replace it for free. Until then, wash it at 30°C, no softener, and tumble dry low to reactivate the seam tape.'

const spikeNow = (s: State) => s.listening.live.filter(m => m.id.startsWith('spike-') && sentimentOf(s, m) === 'negative' && m.at > now(s) - 60 * MIN)

/**
 * Script event: a Reddit thread about the Storm Jacket seams brings 27 negative mentions in 40 minutes.
 * The mentions land in the feed; Echo's spike guardrail (3× her usual hourly volume) decides what reaches Sam,
 * by her level on “Raise a negative spike”: Suggest notes it for the digest, Draft raises it, Act pauses Atlas herself.
 */
export function raiseSpike(s: State, manual: boolean): State {
  if (!manual && agentOf(s, 'echo').status !== 'on') return s
  if (s.handoffs.some(h => h.ref === SPIKE_REF)) return s
  const live = [...spikeMentions(now(s)), ...s.listening.live.filter(m => !m.id.startsWith('spike-'))]
  let next = patch(s, { live })
  const { count, series, ratio } = negativeLastHour(next)
  if (ratio < spikeFactor(next)) return next
  const ms = spikeNow(next)
  const nets = (n: string) => ms.filter(m => m.network === n).length
  const top = [...ms].sort((x, y) => y.reach - x.reach)[0]
  const level = actionOf(next, 'echo', 'echo-spike')?.autonomy ?? 'draft'
  const times = `${ratio.toFixed(1)}×`
  if (level === 'suggest') return pushLog(next, { agent: 'echo', text: `Negative mentions at ${count} an hour, ${times} usual: Storm Jacket seams. In tonight’s digest.`, status: 'done', reason: 'Negative spikes, set to Suggest', link: '/listening/mentions?sentiment=negative' })
  const h: Omit<Handoff, 'id' | 'at'> = {
    agent: 'echo', kind: 'alert', group: 'need', urgency: 'urgent', topic: 'Negative spike', action: 'echo-spike', ref: SPIKE_REF,
    title: `${ms.length} negative mentions in 40 minutes about Storm Jacket seams`,
    context: `${nets('Reddit')} on Reddit, ${nets('X')} on X, ${ms.length - nets('Reddit') - nets('X')} elsewhere. Loudest: ${top.author}, “${top.text}”`,
    why: `${count} negative mentions in the last hour, ${times} my usual ${USUAL_NEGATIVE_PER_HOUR}. My spike threshold is ${spikeFactor(next)}×.`, confidence: 73,
    link: '/listening/mentions?sentiment=negative&product=Storm%20Jacket',
    options: [{ label: 'Pause Atlas and ask Claire for a statement', recommended: true }, { label: 'Nova sends the care-instructions reply to each mention' }, { label: 'Monitor for 2 hours' }],
    preview: { type: 'metric', label: 'Negative mentions per hour', value: String(count), delta: `${times} usual`, down: true, series },
    sources: [{ label: `${ms.length} mentions`, from: 'Listening › Mentions · Storm Jacket · negative' }],
  }
  const id = uid('h')
  next = pushHandoff(next, { ...h, id })
  if (level !== 'act') return checkAlerts(next)
  // On Act, Echo makes the recommended move herself, through the same effect as Sam's choice, with a real Undo.
  const card = next.handoffs.find(x => x.id === id)!
  next = removeHandoff(spikeMove(next, card, 0), id)
  return pushLog(next, { agent: 'echo', text: `Handled on her own: ${card.title}`, status: 'done', reason: 'Negative spikes, set to Act', link: card.link, undoMinutes: 30, restore: [card] })
}

function spikeMove(s: State, h: Handoff, index: number): State {
  const ms = spikeNow(s).length || s.listening.live.filter(m => m.id.startsWith('spike-')).length
  if (index === 0) {
    let next = s
    if (agentOf(s, 'atlas').status === 'on') {
      next = { ...next, agents: next.agents.map(a => (a.id === 'atlas' ? { ...a, status: 'paused' as const, pausedUntil: 'Claire’s statement is out' } : a)) }
      next = patch(next, { pausedAtlas: h.id })
      next = pushLog(next, { agent: 'atlas', text: 'Paused for the Storm Jacket spike. No new drafts or ideas until Claire’s statement is out; Atlas pauses the next 24 hours of posts', status: 'done', reason: 'Echo’s negative spike', link: '/publishing/calendar' })
    }
    const t = now(next)
    return pushHandoff(next, {
      agent: 'echo', kind: 'approval', urgency: 'urgent', topic: 'Negative spike', ref: `statement:${h.id}`, lane: 'claire', claire: { askedAt: t, dueAt: t + 90_000 },
      title: 'Statement on the Storm Jacket seams', context: `${ms} negative mentions since ${hhmm(t - 40 * MIN)}. Atlas is paused until this is out.`,
      why: 'Public statements go to Claire first (Playbook escalation).', confidence: 70, link: '/listening/mentions?sentiment=negative&product=Storm%20Jacket',
      preview: { type: 'post', network: 'x', slot: 'As soon as Claire approves', text: [STATEMENT] },
    })
  }
  if (index === 1) {
    return pushHandoff(s, {
      agent: 'nova', kind: 'approval', urgency: 'urgent', topic: 'Mention reply', action: 'nova-complaint', chain: ['echo', 'nova'], ref: SPIKE_REPLIES,
      title: `Reply to the ${ms} mentions about Storm Jacket seams`, context: 'One reply, adapted to each author’s first name, on Reddit, X, Instagram and TikTok.',
      why: 'You picked Echo’s second move on the spike.', confidence: 81, link: '/listening/mentions?sentiment=negative&product=Storm%20Jacket',
      preview: { type: 'reply', network: 'x', author: `${ms} people`, text: 'Storm Jacket seams leak after 3 washes.', draft: [CARE] },
    })
  }
  const t = now(s)
  return pushLog(patch(s, { watchSpike: { until: t + 120 * MIN, from: t, card: h.id } }), { agent: 'echo', text: `Watching the Storm Jacket seams thread. I’ll report at ${hhmm(t + 120 * MIN)}.`, status: 'done', reason: 'You asked Echo to monitor' })
}

function resumeAtlas(s: State, why: string): State {
  if (!s.listening.pausedAtlas || agentOf(s, 'atlas').status !== 'paused') return patch(s, { pausedAtlas: undefined })
  const next = patch({ ...s, agents: s.agents.map(a => (a.id === 'atlas' ? { ...a, status: 'on' as const, pausedUntil: undefined } : a)) }, { pausedAtlas: undefined })
  return pushLog(next, { agent: 'atlas', text: 'Back on shift after the Storm Jacket spike', status: 'done', reason: why })
}

function markSpikeReplied(s: State, on: boolean): State {
  const mentions = { ...s.listening.mentions }
  for (const m of s.listening.live) if (m.id.startsWith('spike-')) { if (on && !mentions[m.id]) mentions[m.id] = 'replied'; else if (!on && mentions[m.id] === 'replied') delete mentions[m.id] }
  return patch(s, { mentions })
}

/** Undo puts the spike back as it was: Atlas back on, the statement and the replies withdrawn. */
export function onUndoListening(s: State, entry: LogEntry): State {
  let next = undoTags(s, entry.tagsBefore, entry.tagDef)
  if (entry.mentionsBefore) next = undoMentions(next, entry.mentionsBefore)
  if (entry.restore?.some(h => h.ref === TAG_BATCH) && next.listening.lastBatch) {
    const b = next.listening.lastBatch
    next = patch(undoTags(next, b.before), { pendingTags: b.pending, lastBatch: undefined })
  }
  if (entry.creator) next = setCreator(next, entry.creator, undefined)
  if (entry.trend) next = unhandTrend(next, entry.trend)
  if (entry.learned) next = unlearn(next, entry.learned)
  if (entry.likedIds) next = setLiked(next, entry.likedIds, false)
  if (entry.reportCard) next = { ...next, handoffs: next.handoffs.filter(h => h.id !== entry.reportCard) }
  for (const h of entry.restore ?? []) {
    if (h.ref === SPIKE_REF) {
      if (next.listening.pausedAtlas === h.id) next = resumeAtlas(next, 'You undid the spike decision')
      next = { ...next, handoffs: next.handoffs.filter(x => x.ref !== `statement:${h.id}` && x.ref !== SPIKE_REPLIES) }
      if (next.listening.watchSpike?.card === h.id) next = patch(next, { watchSpike: undefined })
    }
    if (h.ref === SPIKE_REPLIES) next = markSpikeReplied(next, false)
    if (h.ref?.startsWith('collab:') && next.listening.creators[h.ref.slice(7)] === 'contacted') next = setCreator(next, h.ref.slice(7), 'proposed')
    if (h.ref === CREATOR_EVENT) next = setCreator(next, CREATOR_FIT, undefined)
    if (h.ref?.startsWith('statement:') && agentOf(next, 'atlas').status === 'on' && !next.listening.pausedAtlas) {
      const spike = h.ref.slice('statement:'.length)
      next = patch({ ...next, agents: next.agents.map(a => (a.id === 'atlas' ? { ...a, status: 'paused' as const, pausedUntil: 'Claire’s statement is out' } : a)) }, { pausedAtlas: spike })
    }
  }
  return next
}

/** Every minute Echo checks her alert rules; two hours after “Monitor”, she reports what the thread did. */
export const listeningDue = (s: State, t: number) => t >= (s.listening.checkedAt ?? 0) + MIN || (!!s.listening.watchSpike && s.listening.watchSpike.until <= t)
export function tickListening(s: State, t: number): State {
  const checked = t >= (s.listening.checkedAt ?? 0) + MIN ? likeTick(trendTick(tagNew(newcomers(checkAlerts(patch(s, { checkedAt: t })), t)))) : s
  return watchTick(checked, t)
}

/** A competitor you added gets its first event within the hour, raised as Echo's level on competitor events says. */
function newcomers(s: State, t: number): State {
  let next = s
  for (const w of s.listening.watch) {
    if (!w.custom || !w.tracking || t < w.since + FIRST_EVENT_MS || next.listening.customEvents.some(e => e.competitor === w.id)) continue
    const ev = firstEvent(w, t)
    next = patch(next, { customEvents: [ev, ...next.listening.customEvents] })
    const level = actionOf(next, 'echo', 'echo-events')?.autonomy ?? 'act'
    next = level === 'suggest'
      ? pushLog(next, { agent: 'echo', text: `First move spotted at ${w.name}: ${ev.title}. In this week’s digest.`, status: 'done', reason: 'Competitor events, set to Suggest', link: `/listening/competitors/${ev.id}` })
      : pushHandoff(next, {
        agent: 'echo', kind: 'decision', urgency: 'week', topic: 'Competitor', action: 'echo-counter', ref: ev.id,
        title: ev.title, context: ev.proof.text, why: `First event since you added ${competitorName(next, w.id)}. ${ev.impactWhy}`, confidence: 66, link: `/listening/competitors/${ev.id}`,
        options: ev.moves.map((m, i) => ({ label: m.label, recommended: i === 0 })),
      })
  }
  return next
}
function watchTick(s: State, t: number): State {
  const w = s.listening.watchSpike
  if (!w || w.until > t) return s
  const since = s.listening.live.filter(m => m.product === 'Storm Jacket' && sentimentOf(s, m) === 'negative' && m.at > w.from).length
  const next = patch(s, { watchSpike: undefined })
  return pushHandoff(next, since >= USUAL_NEGATIVE_PER_HOUR * spikeFactor(s)
    ? { agent: 'echo', kind: 'alert', urgency: 'urgent', topic: 'Negative spike', title: `Storm Jacket seams: ${since} more negative mentions in 2 hours`, context: 'The thread is still growing.', why: 'You asked me to monitor for 2 hours.', confidence: 75, link: '/listening/mentions?sentiment=negative&product=Storm%20Jacket' }
    : { agent: 'echo', kind: 'news', urgency: 'week', topic: 'Negative spike', title: `Storm Jacket seams calmed down: ${since} new negative mention${since === 1 ? '' : 's'} in 2 hours`, context: `Back under my usual ${USUAL_NEGATIVE_PER_HOUR} an hour. No move needed.`, why: 'You asked me to monitor for 2 hours.', confidence: 80, link: '/listening/mentions?sentiment=negative&product=Storm%20Jacket', cta: { label: 'See the mentions', to: '/listening/mentions?sentiment=negative&product=Storm%20Jacket' } })
}

/* ---------- Telling the sales team ---------- */

const SALES_TO = 'sales@fernway.co'
export const salesEmail = (ev: CompEvent) => `Hi team, heads-up from Listening: ${ev.title}. ${ev.impactWhy} ${ev.read} Proof: ${ev.proof.metric}. Echo`

function sendSales(s: State, ev: CompEvent, body: string, reason: string): State {
  // An email can't be unsent: no Undo, and the Draft card says so before.
  const next = pushLog(s, { agent: 'echo', text: `Emailed the sales team (${SALES_TO}): ${ev.title}`, status: 'approved', reason, detail: { after: body } })
  return setEvent(next, ev.id, { status: 'done', move: 'Tell the sales team', result: `Sales team informed by email: “${ev.title}”.` })
}

/** Suggest: Echo says what sales should know. Draft: the email waits on your Desk. Act: Echo sends it. */
function tellSales(s: State, ev: CompEvent, move: Move): State {
  const level = actionOf(s, 'echo', 'echo-sales')?.autonomy ?? 'draft'
  if (level === 'act') return notify(sendSales(s, ev, salesEmail(ev), 'Sales digest, set to Act'), `Echo emailed the sales team about ${ev.title}. Emails can’t be unsent.`)
  if (level === 'suggest') {
    return setEvent(s, ev.id, { status: 'done', move: move.label, result: `Echo suggests telling sales: ${ev.impactWhy} She doesn’t email at this level.` })
  }
  const next = pushHandoff(s, {
    agent: 'echo', kind: 'approval', urgency: 'today', topic: 'Sales digest', action: 'echo-sales', ref: `sales:${ev.id}`,
    title: `Email the sales team: ${ev.title}`, context: `To ${SALES_TO}. Once sent, it can’t be unsent.`,
    why: 'Emails to sales are set to Draft: you read it first.', confidence: 84, link: `/listening/competitors/${ev.id}`,
    preview: { type: 'text', label: `To ${SALES_TO}`, body: salesEmail(ev) },
  })
  return setEvent(next, ev.id, { status: 'handed', move: move.label, result: 'Echo drafted the email to sales. It’s on your Desk.' })
}

/* ---------- Alert rules ---------- */

/** Evaluate every rule that's on and not quiet; a match raises a card (or joins the spike already on the Desk). */
export function checkAlerts(s: State): State {
  const t = now(s)
  let next = s
  for (const a of s.listening.alerts) {
    if (!a.on || t - (next.listening.fired[a.id] ?? -Infinity) < alertWindow(a)) continue
    const { value, ms } = alertValue(next, a)
    if (value < a.threshold) continue
    const sentence = alertSentence(next, a)
    const x = next.listening.searches.some(y => y.id === a.subject) ? a.subject : undefined
    next = patch(next, { fired: { ...next.listening.fired, [a.id]: t }, hits: { ...next.listening.hits, [a.id]: ms.map(m => m.id) } })
    const claire = a.to === 'claire' ? ' Claire is copied.' : ''
    const spike = next.handoffs.find(h => h.ref === SPIKE_REF)
    if (spike && /negative/.test(a.unit) && a.subject === 'brand') {
      next = pushLog(next, { agent: 'echo', text: `Your alert “${sentence}” matched (${value}): it’s the spike already on your Desk.${claire}`, status: 'done', reason: 'Alert rule', link: spike.link })
      continue
    }
    const top = [...ms].sort((x, y) => y.reach - x.reach).slice(0, 2)
    const answerable = ms.filter(canReply).length
    next = pushHandoff(next, {
      agent: 'echo', kind: 'alert', urgency: 'today', topic: 'Alert', action: 'echo-file', ref: `alert:${a.id}`,
      title: `${sentence.replace(/^“|”/g, '')}: ${value}${/%/.test(a.unit) ? '%' : ''} now`,
      context: top.length ? top.map(m => `${m.author}: “${m.text}”`).join(' · ') : 'Read from the searches’ hourly volume.',
      why: `Your alert rule: “${sentence}”.${claire}`, confidence: 90, link: x ? `/listening/mentions?search=${x}` : '/listening/mentions',
      // Press and Reddit can't be answered from here: Sam reads them in Mentions instead.
      options: answerable ? [{ label: `Nova drafts replies to ${answerable === 1 ? 'this mention' : `these ${answerable} mentions`}`, recommended: true }, { label: 'Nothing to do' }] : undefined,
      cta: answerable || !ms.length ? undefined : { label: 'Read the mentions', to: x ? `/listening/mentions?search=${x}` : '/listening/mentions' },
    })
    if (claire) next = pushLog(next, { agent: 'echo', text: `Copied Claire on your alert: ${sentence} (${value})`, status: 'done', reason: 'Alert rule' })
  }
  return next
}

/* ---------- Caps and guardrails ---------- */

const SEARCH_CAP = (s: State) => `All ${searchCap(s)} search slots are in use. Pause a search first, or raise the cap in Echo’s guardrails.`
const capped = (s: State, text: string) => notify(s, text, { link: { to: '/agents/echo?tab=guardrails', label: 'Echo’s guardrails' } })

/** The counts in Echo's guardrails follow the state; the cap after “of” stays Sam's. */
function syncGuardrails(s: State): State {
  const names = s.listening.watch.filter(w => w.tracking).map(w => w.name).join(', ')
  const value = (id: string, text: (cap: string) => string) => <G extends { id: string; value: string }>(g: G): G => (g.id === id ? { ...g, value: text(g.value.match(/of (\d+)/)?.[1] ?? '') } : g)
  return { ...s, agents: s.agents.map(ag => ag.id !== 'echo' ? ag : { ...ag, guardrails: ag.guardrails
    .map(value('g2', cap => `${watchedCount(s)}${cap ? ` of ${cap}` : ''}: ${names || 'none'}`))
    .map(value('g3', cap => `${activeSearches(s)}${cap ? ` of ${cap}` : ''}`)) }) }
}

/* ---------- Creators ---------- */

declare module '../../app/types' {
  interface LogEntry {
    /** A creator Echo shortlisted on her own: Undo takes them off the list. */
    creator?: string
    /** A trend Echo handed to Atlas on her own: Undo withdraws Atlas's draft. */
    trend?: string
    /** A word Echo learned: Undo takes its Playbook rule out. */
    learned?: string
    /** A Listening report sent to Claire: Undo withdraws it from her lane. */
    reportCard?: string
    /** Mentions Echo liked on her own: Undo takes the likes back. */
    likedIds?: string[]
    /** A change of yours on many mentions: how they were, and the cards it raised. */
    mentionsBefore?: { ids: string[]; mentions: Record<string, 'replied' | 'hidden' | 'handed'>; tags: Record<string, string[]>; sentiment: Record<string, Sentiment>; cards: string[] }
  }
}

const CREATOR_EVENT = 'ev-creator-fit'
const CREATOR_FIT = '@jeanne.paris'

function setCreator(s: State, handle: string, st: ListeningState['creators'][string] | undefined): State {
  const creators = { ...s.listening.creators }
  if (st) creators[handle] = st; else delete creators[handle]
  return patch(s, { creators })
}

/** Nova drafts the collab DM; it waits on your Desk. Contacting a creator is always your call. */
function proposeCollab(s: State, handle: string, why: string): State {
  const c = creatorOf(s, handle)
  if (!c || s.handoffs.some(h => h.ref === `collab:${handle}`)) return s
  const first = c.name.split(' ')[0]
  const product = c.mentions.find(m => m.product)?.product ?? 'Ridge 28L'
  const next = pushHandoff(s, {
    agent: 'nova', kind: 'approval', urgency: 'week', topic: 'Creator collab', chain: ['echo', 'nova'], ref: `collab:${handle}`,
    title: `Collab DM to ${handle}`, context: `${c.followers.toLocaleString('en-GB')} people on ${c.network} · ${c.history[0] ?? `${c.mentions.length} mention${c.mentions.length > 1 ? 's' : ''} of Fernway`}`,
    why: `${why} ${c.fitWhy}`, confidence: 74, link: `/listening?kind=creators&c=${encodeURIComponent(handle)}`,
    preview: { type: 'reply', network: MENTION_NET[c.network] ?? 'instagram', author: handle, text: c.mentions[0].text, draft: [`Hi ${first}, it’s the Fernway team. We’ve loved seeing the ${product} on your trips. Would you like to try our winter range and tell your audience what you really think? No script, no obligation. Happy to talk if it sounds fun.`] },
  })
  return setCreator(next, handle, 'proposed')
}

/** Script event: a creator who fits. Suggest notes it, Draft asks, Act shortlists her (contacting stays Sam's call). */
export function creatorEvent(s: State, manual: boolean): State {
  if (!manual && agentOf(s, 'echo').status !== 'on') return s
  const c = creatorOf(s, CREATOR_FIT)
  if (!c || s.listening.creators[c.handle] || s.handoffs.some(h => h.ref === CREATOR_EVENT)) return s
  const level = actionOf(s, 'echo', 'echo-creators')?.autonomy ?? 'draft'
  const title = `${c.handle} keeps wearing the Storm Jacket: ${Math.round(c.followers / 1000)}k people`
  if (level === 'suggest') return pushLog(s, { agent: 'echo', text: `Spotted a creator: ${title}`, status: 'done', reason: 'Creators, set to Suggest', link: '/listening?kind=creators' })
  if (level === 'act') return pushLog(setCreator(s, c.handle, 'listed'), { agent: 'echo', text: `Shortlisted ${c.handle} for a collab`, status: 'done', reason: 'Creators, set to Act', link: '/listening?kind=creators', undoMinutes: 30, creator: c.handle })
  return pushHandoff(s, {
    agent: 'echo', kind: 'decision', urgency: 'week', topic: 'Creator', action: 'echo-creators', ref: CREATOR_EVENT,
    title, context: c.history.join(' · '), why: c.fitWhy, confidence: 72, link: `/listening?kind=creators&c=${encodeURIComponent(c.handle)}`,
    options: [{ label: 'Nova drafts a collab DM', recommended: true }, { label: 'Shortlist only' }, { label: 'Not a fit' }],
  })
}

/* ---------- Benchmark per network ---------- */

/** Atlas drafts a post in the rival's best format on that network. Answering a competitor stays locked to Suggest: you publish. */
function testFormat(s: State, n: Network, id: string): State {
  const ref = `format:${n}:${id}`
  if (s.handoffs.some(h => h.ref === ref)) return s
  const top = theirTop(n, id)
  const name = competitorName(s, id)
  const format = top?.format.toLowerCase() ?? 'format'
  const next = pushHandoff(s, {
    agent: 'atlas', kind: 'approval', urgency: 'week', topic: 'Lesson test', action: 'atlas-competitor', chain: ['echo', 'atlas'], ref,
    title: `Test ${name}’s ${format} on ${netLabel(n)}`, context: top ? `Their best on ${netLabel(n)}: “${top.title}”, ${top.views} views. ${top.takeaway}` : `What works for ${name} on ${netLabel(n)}.`,
    why: 'You asked from Listening › Competitors. Anything that answers a competitor is locked to Suggest: you publish it.', confidence: 64, link: `/listening/competitors?net=${n}`,
    rules: ['Never name a competitor in a post'],
    preview: { type: 'post', network: n, slot: 'This week', text: [top ? `Our take on “${top.title.toLowerCase()}”, with the Ridge 28L and a real customer. Draft v1.` : `Our version of what works on ${netLabel(n)} right now. Draft v1.`] },
  })
  return notify(next, `Atlas is drafting a ${format} for ${netLabel(n)}. It’s on your Desk.`, { link: { to: '/', label: 'Review on Desk' } })
}

/* ---------- Trends to Atlas, by Echo's level on “Hand a trend to Atlas” ---------- */

function unhandTrend(s: State, id: string): State {
  const trends = { ...s.listening.trends }
  delete trends[id]
  return patch({ ...s, handoffs: s.handoffs.filter(h => h.ref !== `trend:${id}`) }, { trends })
}

/** Act: Echo hands a high-fit trend to Atlas herself, one per check, with an Undo. Suggest and Draft wait for Sam. */
function trendTick(s: State): State {
  if (agentOf(s, 'echo').status !== 'on' || actionOf(s, 'echo', 'echo-trend')?.autonomy !== 'act') return s
  const t = trendsOf(s).find(x => x.fit === 'High' && !s.listening.trends[x.id] && !trendWithAtlas(s, x.id))
  return t ? autoTrend(s, t.id) : s
}

function autoTrend(s: State, id: string): State {
  const t = trendOf(s, id)!
  const next = handTrend(s, id, 'Trends are set to Act: Echo handed it to Atlas. You still approve the post.')
  return next === s ? s : pushLog(next, { agent: 'echo', text: `Handed “${t.name}” to Atlas`, status: 'done', reason: 'Trends, set to Act', link: '/listening?kind=trends&show=done', undoMinutes: 30, trend: id })
}

/**
 * Script event: “repair over replace” is rising. Suggest notes it for the digest (the trend waits in Needs you),
 * Draft asks on the Desk, Act hands it to Atlas.
 */
export function trendEvent(s: State, manual: boolean): State {
  if (!manual && agentOf(s, 'echo').status !== 'on') return s
  if (trendWithAtlas(s, 't3') || s.listening.trends.t3 || s.handoffs.some(h => h.ref === 'ev-trend-repair')) return s
  const level = actionOf(s, 'echo', 'echo-trend')?.autonomy ?? 'draft'
  if (level === 'act') return autoTrend(s, 't3')
  if (level === 'suggest') return pushLog(s, { agent: 'echo', text: '“Repair over replace” is up 60% this month: worth a post. In tonight’s digest.', status: 'done', reason: 'Trends, set to Suggest', link: '/listening?kind=trends' })
  return pushHandoff(s, {
    agent: 'echo', kind: 'approval', urgency: 'week', topic: 'Trend', action: 'echo-trend', chain: ['echo'], ref: 'ev-trend-repair',
    title: 'Hand “repair over replace” to Atlas?', context: '+60% this month on LinkedIn and Instagram. Matches your repair pillar.',
    why: 'Handing trends to Atlas is set to Draft.', confidence: 82, link: '/listening?kind=trends',
  })
}

/* ---------- Learning from your sentiment corrections (echo-learn) ---------- */

/**
 * After a correction: if you corrected the same word the same way 3 times, Echo acts on her level.
 * Suggest: the proposal shows on Mentions. Draft: it also waits on your Desk. Act: she adds the rule herself, with Undo.
 */
function offerLearning(s: State): State {
  const c = learnCandidate(s)
  if (!c || s.handoffs.some(h => h.ref === `learn:${c.word}`)) return s
  const level = actionOf(s, 'echo', 'echo-learn')?.autonomy ?? 'draft'
  if (level === 'act') return learn(s, c.word, c.sentiment, 'Learning from corrections, set to Act', true)
  if (level === 'suggest') return s
  const n = relearned(s, c.word, c.sentiment).length
  return pushHandoff(s, {
    agent: 'echo', kind: 'approval', urgency: 'week', topic: 'Learning', action: 'echo-learn', ref: `learn:${c.word}`,
    title: `Read “${c.word}” as ${c.sentiment} from now on?`,
    context: `You corrected ${c.ids.length} mentions with “${c.word}” to ${c.sentiment}.${n ? ` ${n} more would be re-read.` : ''}`,
    why: 'Learning from your corrections is set to Draft: Echo asks before adding a Playbook rule.', confidence: 85, link: '/listening/mentions',
    preview: { type: 'text', label: 'Playbook rule', body: ruleTextFor(c.word, c.sentiment) },
  })
}

export function learn(s: State, word: string, mood: Sentiment, reason: string, alone = false): State {
  if (s.listening.learned?.some(l => l.word === word)) return s
  const n = relearned(s, word, mood).length
  let next = addRule({ ...s, handoffs: s.handoffs.filter(h => h.ref !== `learn:${word}`) }, { kind: 'do', text: ruleTextFor(word, mood), agents: ['echo'], origin: 'Your sentiment corrections in Listening' })
  next = patch(next, { learned: [...(next.listening.learned ?? []), { word, sentiment: mood, rule: next.playbook.rules[0].id }] })
  const text = `${alone ? 'Learned' : 'Added a rule'}: “${word}” reads as ${mood}. ${n ? `Re-read ${n} more mention${n > 1 ? 's' : ''}.` : 'It applies to new mentions.'}`
  next = pushLog(next, { agent: 'echo', text, status: 'done', reason, link: '/playbook', undoMinutes: 30, learned: word })
  return notify(next, `Echo ${alone ? 'learned' : 'will read'} “${word}” as ${mood}. Rule added to the Playbook.`, { undo: next.log[0].id, link: { to: '/playbook', label: 'See the rule' } })
}

function unlearn(s: State, word: string): State {
  const l = s.listening.learned?.find(x => x.word === word)
  if (!l) return s
  return patch({ ...s, playbook: { ...s.playbook, rules: s.playbook.rules.filter(r => r.id !== l.rule) } }, { learned: s.listening.learned!.filter(x => x.word !== word) })
}

/**
 * Script event: four mentions about layering the Ember Fleece arrive in the Brand search and the topic is born.
 * Suggest notes it (the topic waits in Needs you), Draft asks on the Desk, Act hands it to Atlas.
 */
export function topicEvent(s: State, manual: boolean): State {
  if (!manual && agentOf(s, 'echo').status !== 'on') return s
  if (s.listening.live.some(m => m.id.startsWith('layer-'))) return s
  const t0 = now(s)
  const live = LAYER_MENTIONS.map(([author, network, text], i) => ({ id: `layer-${i + 1}`, author, network, text, sentiment: 'positive' as const, product: 'Ember Fleece', reach: 1800 + i * 950, at: t0 - (i * 7 + 2) * MIN, search: 's1' }))
  const next = patch(s, { live: [...live, ...s.listening.live] })
  const t = trendOf(next, 'tp-layer')
  if (!t) return next
  const level = actionOf(next, 'echo', 'echo-trend')?.autonomy ?? 'draft'
  if (level === 'act') return autoTrend(next, t.id)
  if (level === 'suggest') return pushLog(next, { agent: 'echo', text: `New topic in your Brand search: “${t.name}”, ${t.growth}. In tonight’s digest.`, status: 'done', reason: 'Trends, set to Suggest', link: '/listening?kind=trends' })
  return pushHandoff(next, {
    agent: 'echo', kind: 'approval', urgency: 'week', topic: 'Trend', action: 'echo-trend', chain: ['echo'], ref: `topic:${t.id}`,
    title: `Hand “${t.name}” to Atlas?`, context: `${t.growth} on ${t.networks}. ${t.fitWhy}`,
    why: 'A new topic was born in your searches. Handing trends to Atlas is set to Draft.', confidence: 78, link: '/listening?kind=trends',
    sources: [{ label: t.growth, from: 'Listening › Mentions · “Brand”' }],
  })
}

/* ---------- Export search: Echo's report, sent to Claire ---------- */

/** The report goes to Claire's lane; she answers like any card sent to her. Undo withdraws it while she hasn't. */
function reportToClaire(s: State, searchId: string, sections: ReportSection[]): State {
  const x = s.listening.searches.find(y => y.id === searchId)
  if (!x || !sections.length) return s
  const r = listeningReport(s, x, sections)
  const t = now(s), id = uid('h')
  let next = pushHandoff(s, {
    id, agent: 'echo', kind: 'approval', urgency: 'week', topic: 'Listening report', ref: `report:${x.id}`, lane: 'claire', claire: { askedAt: t, dueAt: t + 90_000 },
    title: r.title, context: `${sections.length} section${sections.length > 1 ? 's' : ''}, written by Echo from the “${x.name}” search.`,
    why: 'You sent it to Claire from Listening.', confidence: 90, link: `/listening/mentions?search=${x.id}`,
    preview: { type: 'text', label: r.title, body: r.text },
  })
  next = pushLog(next, { agent: 'echo', text: `Sent the “${x.name}” Listening report to Claire`, status: 'done', reason: 'Your call from Listening', link: `/listening/mentions?search=${x.id}`, undoMinutes: 10, reportCard: id })
  return notify(next, `Echo sent the “${x.name}” report to Claire.`, { undo: next.log[0].id })
}

/* ---------- Likes and reposts on X (echo-like) ---------- */

const LIKE_BATCH = 'like-batch'
/** Positive X mentions you can still like: visible, not liked yet. */
export const likeable = (s: State) => allMentions(s).filter(m => m.network === 'X' && sentimentOf(s, m) === 'positive' && !s.listening.liked?.[m.id] && s.listening.mentions[m.id] !== 'hidden')

function setLiked(s: State, ids: string[], on: boolean): State {
  const liked = { ...s.listening.liked }
  for (const id of ids) { if (on) liked[id] = true; else delete liked[id] }
  return patch(s, { liked })
}

function likeAlone(s: State, reason: string): State {
  const ms = likeable(s)
  if (!ms.length) return s
  const next = setLiked({ ...s, handoffs: s.handoffs.filter(h => h.ref !== LIKE_BATCH) }, ms.map(m => m.id), true)
  return pushLog(next, { agent: 'echo', text: `Liked ${ms.length} positive mention${ms.length > 1 ? 's' : ''} on X: ${ms.slice(0, 2).map(m => m.author).join(', ')}${ms.length > 2 ? '…' : ''}`, status: 'done', reason, link: '/listening/mentions?sentiment=positive', undoMinutes: 30, likedIds: ms.map(m => m.id) })
}

/** Each check: Act likes the new positive X mentions, Draft asks once for the batch, Suggest leaves them to you. */
function likeTick(s: State): State {
  if (agentOf(s, 'echo').status !== 'on') return s
  const level = actionOf(s, 'echo', 'echo-like')?.autonomy ?? 'act'
  if (level === 'act') return likeAlone(s, 'Likes on X, set to Act')
  const ms = likeable(s)
  if (level !== 'draft' || !ms.length || s.handoffs.some(h => h.ref === LIKE_BATCH) || s.listening.skipLike) return s
  return pushHandoff(s, {
    agent: 'echo', kind: 'approval', urgency: 'week', topic: 'Likes', action: 'echo-like', ref: LIKE_BATCH,
    title: `Like ${ms.length} positive mention${ms.length > 1 ? 's' : ''} on X?`, context: ms.slice(0, 3).map(m => `${m.author}: “${m.text}”`).join(' · '),
    why: 'Likes on X are set to Draft: Echo asks before liking.', confidence: 93, link: '/listening/mentions?sentiment=positive',
  })
}

/** A repost is public: Echo prepares it, you approve it on the Desk. */
function proposeRepost(s: State, id: string): State {
  const m = mentionOf(s, id)
  if (!m || m.network !== 'X' || s.listening.reposted?.[id] || s.handoffs.some(h => h.ref === `repost:${id}`)) return s
  const next = pushHandoff(s, {
    agent: 'echo', kind: 'approval', urgency: 'week', topic: 'Repost', action: 'echo-like', ref: `repost:${id}`,
    title: `Repost ${m.author} on X`, context: `Reach ${m.reach.toLocaleString('en-GB')}. Once reposted, it’s public: no Undo.`,
    why: 'You asked from Listening. Reposts are always your call.', confidence: 88, link: '/listening/mentions',
    preview: { type: 'post', network: 'x', slot: 'As soon as you approve', text: [`Repost · ${m.author}: “${m.text}”`] },
  })
  return notify(next, `Echo prepared the repost of ${m.author}. It’s on your Desk.`, { link: { to: '/', label: 'Review on Desk' } })
}
