// Echo's mention stream and the numbers read from it. Every count Echo cites (screen, ⌘K, Chat, Desk) comes from here.
import type { State } from '../../app/state'
import { now } from '../../app/core'
import { DAY, MIN } from '../../app/time'
import { CANDIDATES, type Candidate, BRAND_DAYS, COMP_MOOD, SOV_WEEKS, COMP_NETWORKS, COMPETITORS, CREATOR_INFO, TOP_POSTS, TRENDS, TOPIC_SEEDS, type Trend, type NetStat, EVENTS, FERNWAY_ROW, LESSONS, MENTIONS, type CompEvent, type Competitor, type Mention, type Search, type Sentiment } from '../../data/listening'
import type { Network } from '../../app/types'
import { NET_SHARE } from '../../data/insights'
import { PERF_POSTS as POSTS } from '../../data/publishing'
import { lastWeekOf } from '../strategy/slice'
import type { Watched } from './slice'
import type { Alert } from '../insights/alerts'

/** Every mention Echo has filed: the ones that arrived during the session first, then the seeded ones. */
export const allMentions = (s: State): Mention[] => [...s.listening.live, ...MENTIONS]
export const mentionOf = (s: State, id: string) => allMentions(s).find(m => m.id === id)

/** The sentiment you see: your correction if you made one, else a word Echo learned (its Playbook rule on), else Echo's. */
export const sentimentOf = (s: State, m: Mention): Sentiment => s.listening.sentiment[m.id] ?? learnedFor(s, m)?.sentiment ?? m.sentiment

/* ---------- What Echo learns from your corrections ---------- */

const wordsOf = (t: string) => new Set(t.toLowerCase().split(/[^a-zà-ÿ]+/).filter(w => w.length > 3))
/** A learned word applies while its Playbook rule exists and isn't paused: pausing the rule in the Playbook stops it. */
export const learnedFor = (s: State, m: Mention) => {
  const ls = s.listening.learned ?? []
  if (!ls.length) return undefined
  const ws = wordsOf(m.text)
  return ls.find(l => ws.has(l.word) && s.playbook.rules.some(r => r.id === l.rule && !r.paused))
}
/** Product and brand words never become a sentiment word: “jacket” isn't negative because the Storm Jacket leaks. */
const OWN = new Set(['fernway', ...MENTIONS.flatMap(m => (m.product ?? '').toLowerCase().split(/\s+/))])
export const LEARN_AFTER = 3
export const ruleTextFor = (word: string, mood: Sentiment) => `In a mention, “${word}” reads as ${mood}.`

/** The word you corrected the same way on 3 mentions or more, that Echo had read otherwise. One candidate at a time. */
export function learnCandidate(s: State): { word: string; sentiment: Sentiment; ids: string[] } | undefined {
  const by = new Map<string, { sentiment: Sentiment; ids: string[] } | null>()
  for (const [id, mood] of Object.entries(s.listening.sentiment)) {
    const m = mentionOf(s, id)
    if (!m || m.sentiment === mood) continue
    for (const w of wordsOf(m.text)) {
      if (OWN.has(w) || STOP.has(w)) continue
      const cur = by.get(w)
      if (cur === null) continue
      by.set(w, cur && cur.sentiment !== mood ? null : { sentiment: mood, ids: [...(cur?.ids ?? []), id] })
    }
  }
  const known = new Set([...(s.listening.learned ?? []).map(l => l.word), ...Object.keys(s.listening.skipLearn ?? {})])
  const best = [...by].filter((e): e is [string, { sentiment: Sentiment; ids: string[] }] => !!e[1] && e[1].ids.length >= LEARN_AFTER && !known.has(e[0]))
    .sort((a, b) => b[1].ids.length - a[1].ids.length)[0]
  return best && { word: best[0], ...best[1] }
}
/** Mentions a new word would re-read: Echo read them otherwise and you haven't corrected them. */
export const relearned = (s: State, word: string, mood: Sentiment) => allMentions(s).filter(m => !s.listening.sentiment[m.id] && m.sentiment !== mood && wordsOf(m.text).has(word))

/** Mentions you haven't hidden. */
export const visibleMentions = (s: State) => allMentions(s).filter(m => s.listening.mentions[m.id] !== 'hidden')

/** Visible mentions in the last `ms`, as of now. */
export const recent = (s: State, ms: number) => { const t = now(s); return visibleMentions(s).filter(m => m.at > t - ms && m.at <= t) }

export type MoodCount = Record<Sentiment, number> & { total: number }
export function moodCount(s: State, ms: Mention[]): MoodCount {
  const c: MoodCount = { positive: 0, neutral: 0, negative: 0, undefined: 0, total: ms.length }
  for (const m of ms) c[sentimentOf(s, m)]++
  return c
}

/** The products negative mentions are about, most mentioned first. */
export function topComplaints(s: State, ms: Mention[]) {
  const by = new Map<string, number>()
  for (const m of ms) if (sentimentOf(s, m) === 'negative' && m.product) by.set(m.product, (by.get(m.product) ?? 0) + 1)
  return [...by].sort((a, b) => b[1] - a[1])
}

export const pct = (n: number, of: number) => (of ? `${((n / of) * 100).toFixed(1).replace(/\.0$/, '')}%` : '0%')
/** A share as people read it: counts for a handful (“2 of 3”), a percentage from 10 up. */
export const share = (n: number, of: number) => (of < 10 ? `${n} of ${of}` : pct(n, of))
export const WEEK = 7 * DAY

/* ---------- The Storm Jacket seams spike ---------- */

/** Echo's 30-day baseline for negative brand mentions per hour. Her spike guardrail is 3× this. */
export const USUAL_NEGATIVE_PER_HOUR = 8
export const SPIKE_FACTOR = 3
/** The spike threshold Sam sees in Echo's guardrails is the one she applies: “3× usual…” → 3. */
export const spikeFactor = (s: State) => parseFloat(s.agents.find(a => a.id === 'echo')?.guardrails.find(g => g.id === 'g1')?.value ?? '') || SPIKE_FACTOR

const SPIKE_AUTHORS = ['r/ultralight', '@leo_alpes', '@anna.trails', '@marc_bivouac', 'r/CampingGear', '@juliette.hikes', '@tom_gr5', '@elise.rando', '@quentin.peaks', '@sara.outdoor', '@bastien_k', '@camille.r', '@florian.alps', '@mila.trek', '@nathan.ski', '@oceane.v', '@paulin.gr20', '@ruben.mtb', '@salome.trail', '@theo.camp', '@ugo.alpes', '@valentin.r', '@wendy.hike', '@yann.peaks', '@zelie.bv', '@adrien.m', '@berenice.k']
const SPIKE_TEXTS = [
  'Storm Jacket seams leak after 3 washes. Thread with photos inside.',
  'Same here, my Storm Jacket seams let water in at the shoulders.',
  'Seams on my Storm are peeling after one season. €220 jacket.',
  'Is anyone else seeing the Storm Jacket seam tape come off?',
  'Wet back after 2 hours of rain. Seams again. @fernway?',
  'Read the Reddit thread about the Storm Jacket seams. Glad I didn’t buy it yet.',
]
const SPIKE_NETS = ['Reddit', 'X', 'Instagram', 'X', 'Reddit', 'TikTok']

/** The 27 negative mentions behind the spike, spread over the last 40 minutes. Ids are stable: firing twice adds nothing. */
export function spikeMentions(at: number): Mention[] {
  return SPIKE_AUTHORS.map((author, i) => ({
    id: `spike-${i + 1}`, author, network: author.startsWith('r/') ? 'Reddit' : SPIKE_NETS[i % SPIKE_NETS.length], text: SPIKE_TEXTS[i % SPIKE_TEXTS.length],
    sentiment: 'negative' as const, reach: author.startsWith('r/') ? 12000 - i * 300 : 300 + ((i * 523) % 3800), at: at - Math.round((i * 40) / SPIKE_AUTHORS.length) * MIN,
    product: 'Storm Jacket', risk: true, search: 's3',
  }))
}

/** Negative brand mentions in the last hour, and per hour over the last 10 hours (oldest first). */
export function negativeLastHour(s: State) {
  const t = now(s)
  const neg = visibleMentions(s).filter(m => sentimentOf(s, m) === 'negative')
  const series = Array.from({ length: 10 }, (_, i) => {
    const end = t - (9 - i) * 60 * MIN
    return neg.filter(m => m.at > end - 60 * MIN && m.at <= end).length
  })
  return { count: series[9], series, ratio: series[9] / USUAL_NEGATIVE_PER_HOUR }
}

/* ---------- Guardrails: counts and caps ---------- */

/** “11 of 15” → 15. The cap is whatever Sam typed in the guardrail. */
const capOf = (s: State, id: string, fallback: number) => Number(s.agents.find(a => a.id === 'echo')?.guardrails.find(g => g.id === id)?.value.match(/of (\d+)/)?.[1]) || fallback
export const searchCap = (s: State) => capOf(s, 'g3', 15)
export const competitorCap = (s: State) => capOf(s, 'g2', 6)
export const activeSearches = (s: State) => s.listening.searches.filter(x => !x.paused).length
export const watchedCount = (s: State) => s.listening.watch.filter(w => w.tracking).length

/* ---------- Searches ---------- */

/** A new search takes 10 minutes to collect its first week. */
export const FILL_MS = 10 * MIN
const hash = (t: string) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
/** How many mentions a new search finds in a week, from its keywords: the same answer every time. */
export const searchTarget = (x: Search) => 120 + (hash(x.keywords.toLowerCase()) % 780)
/** The search's 7-day volume as of `t`, and whether Echo is still collecting it. */
export function searchVolume(x: Search, t: number, live = 0) {
  if (!x.startedAt) return { volume: x.volume + live, collecting: false, progress: 1 }
  const progress = Math.min(1, Math.max(0, (t - x.startedAt) / FILL_MS))
  return { volume: Math.round(searchTarget(x) * progress), collecting: progress < 1, progress }
}

/* ---------- Alert rules ---------- */

/** How long a rule stays quiet after it fired. */
export const alertWindow = (a: Alert) => (/1 h/.test(a.unit) ? 60 * MIN : DAY)

/**
 * What a rule measures right now, and the mentions behind it. A search rule reads the same mentions as the search
 * page (inSearch). “gets more than” counts the window; “grows faster than” counts how many more than the window before.
 */
export function alertValue(s: State, a: Alert): { value: number; ms: Mention[] } {
  const t = now(s)
  const x = s.listening.searches.find(y => y.id === a.subject)
  const scope = (m: Mention) => a.subject === 'brand' || (x ? inSearch(x, m) : m.search === a.subject)
  const between = (from: number, to: number) => visibleMentions(s).filter(m => scope(m) && m.at > t - from && m.at <= t - to)
  if (a.subject === 'competitors') {
    // Competitor searches only report weekly volumes: Echo reads them per hour, with no hour-to-hour growth.
    const week = s.listening.searches.filter(x => ['s5', 's6', 's7', 's8'].includes(x.id) && !x.paused).reduce((n, x) => n + x.volume, 0)
    return { value: /1 h/.test(a.unit) && !/negative/.test(a.unit) && a.condition !== 'grows faster than' ? Math.round(week / 168) : 0, ms: [] }
  }
  if (/% in a day/.test(a.unit)) {
    const day = between(DAY, 0), before = between(2 * DAY, DAY).length
    return { value: before ? Math.round(((day.length - before) / before) * 100) : day.length ? 100 : 0, ms: day }
  }
  const win = /press/.test(a.unit) ? DAY : 60 * MIN
  const keep = (ms: Mention[]) => (/negative/.test(a.unit) ? ms.filter(m => sentimentOf(s, m) === 'negative') : /positive/.test(a.unit) ? ms.filter(m => sentimentOf(s, m) === 'positive') : /press/.test(a.unit) ? ms.filter(m => m.network === 'Web') : ms)
  const ms = keep(between(win, 0))
  return { value: a.condition === 'grows faster than' ? ms.length - keep(between(2 * win, win)).length : ms.length, ms }
}

/* ---------- Alert sensitivity: thresholds from Echo's usual volume ---------- */

export type Sensitivity = 'small' | 'medium' | 'large'
export const SENSITIVITY: Record<Sensitivity, { label: string; factor: number }> = { small: { label: 'Small', factor: 1.5 }, medium: { label: 'Medium', factor: 2 }, large: { label: 'Large', factor: 3 } }

/**
 * What a rule usually measures, per its window (an hour, or a day for press). Weekly search volumes spread over 168 hours,
 * split by the sentiment share Echo files; brand negatives use her spike baseline (8 an hour) so the guardrail and the rule agree.
 */
export function usualOf(s: State, a: Alert): number | undefined {
  // Growth in % and press (one article is news) have no “usual” to multiply.
  if (/% in a day|press/.test(a.unit)) return undefined
  const x = a.subject === 'brand' ? s.listening.searches.find(y => y.id === 's1') : s.listening.searches.find(y => y.id === a.subject)
  const weekly = a.subject === 'competitors' ? s.listening.searches.filter(y => ['s5', 's6', 's7', 's8'].includes(y.id) && !y.paused).reduce((n, y) => n + y.volume, 0) : x?.volume ?? 0
  if (a.subject === 'brand' && /negative/.test(a.unit)) return USUAL_NEGATIVE_PER_HOUR
  const sample = a.subject === 'competitors' || !x ? [] : searchMentions(s, x)
  const c = moodCount(s, sample)
  const part = /negative/.test(a.unit) ? c.negative / (c.total || 1) : /positive/.test(a.unit) ? c.positive / (c.total || 1) : 1
  return (weekly / 168) * part
}
/** The threshold each sensitivity gives: “large” is 3× usual. For “grows faster than”, the increase over usual. */
export function sensitivityThresholds(s: State, a: Alert): Record<Sensitivity, number> | undefined {
  const u = usualOf(s, a)
  if (u === undefined) return undefined
  const f = (k: Sensitivity) => Math.max(1, Math.ceil(u * (a.condition === 'grows faster than' ? SENSITIVITY[k].factor - 1 : SENSITIVITY[k].factor)))
  return { small: f('small'), medium: f('medium'), large: f('large') }
}
export const sensitivityOf = (s: State, a: Alert): Sensitivity | undefined => {
  const t = sensitivityThresholds(s, a)
  return t ? (Object.keys(t) as Sensitivity[]).find(k => t[k] === a.threshold) : undefined
}

/** What an Echo alert rule can watch, as the rule editor lists it. */
export const alertSubjects = (s: State) => [{ value: 'brand', label: 'Fernway mentions' }, { value: 'competitors', label: 'Competitor mentions' }, ...s.listening.searches.map(x => ({ value: x.id, label: `“${x.name}”` }))]
export const alertSentence = (s: State, a: Alert) => `${alertSubjects(s).find(x => x.value === a.subject)?.label ?? a.subject} ${a.condition} ${a.threshold.toLocaleString('en-GB')}${a.unit}`

/* ---------- Competitors, seeded or added ---------- */

/** Echo reads an added competitor's last 30 days in 10 minutes; the first event comes within the hour. */
export const BACKFILL_MS = 10 * MIN
export const FIRST_EVENT_MS = 25 * MIN

const FORMATS: Partial<Record<Network, string>> = { instagram: 'Reels, carousels', tiktok: 'Short video', linkedin: 'Text posts, carousels', youtube: 'Films, Shorts', facebook: 'Catalogue posts', x: 'Threads' }
const pick = (n: number, lo: number, hi: number, step = 1) => lo + Math.round(((n % 1000) / 1000) * (hi - lo) / step) * step

/** Credible public numbers for a competitor Sam added, the same every time for the same name. */
export function generatedCompetitor(w: Watched): Competitor {
  const h = hash(w.name.toLowerCase())
  const main = w.accounts[0]?.network ?? 'instagram'
  return {
    id: w.id, name: w.name, handle: w.accounts[0]?.handle ?? w.name, positioning: `Added by you. Echo has read ${w.name}’s last 30 days on ${w.accounts.length} account${w.accounts.length > 1 ? 's' : ''}.`,
    price: '€€', followers: pick(h, 20, 300) * 1000, growth: pick(h >> 3, 5, 40) / 10, cadence: pick(h >> 5, 4, 22), er: pick(h >> 7, 8, 48) / 10,
    formats: FORMATS[main] ?? 'Posts', sov: pick(h >> 9, 3, 9), hero: 'Not known yet',
  }
}

const seeded = (id: string) => COMPETITORS.find(c => c.id === id)
/** Data is ready once Echo has backfilled it (always, for the seeded four). */
export const competitorReady = (s: State, w: Watched) => !w.custom || now(s) >= w.since + BACKFILL_MS
/** Every competitor with data: the seeded ones, plus the ones Sam added once backfilled. Paused ones included. */
export const competitorsOf = (s: State): Competitor[] => s.listening.watch.filter(w => competitorReady(s, w)).map(w => seeded(w.id) ?? generatedCompetitor(w))
export const competitorOf = (s: State, id: string) => competitorsOf(s).find(c => c.id === id)
export const competitorName = (s: State, id: string) => s.listening.watch.find(w => w.id === id)?.name ?? seeded(id)?.name ?? id
export const eventsOf = (s: State): CompEvent[] => [...s.listening.customEvents, ...EVENTS]

/** Echo suggests a brand once this many mentions compare it with Fernway. */
export const SUGGEST_MIN = 3
export type Suggestion = Candidate & { mentions: Mention[]; product?: string; why: string }
/** Brands your audience names next to Fernway that Echo doesn't watch, most compared first. Same list on the page and in ⌘K. */
export function suggestedCompetitors(s: State): Suggestion[] {
  const watched = new Set(s.listening.watch.map(w => w.name.toLowerCase()))
  return CANDIDATES.filter(c => !watched.has(c.name.toLowerCase()) && !s.listening.skipSuggest?.[c.id]).map(c => {
    const ms = visibleMentions(s).filter(m => m.text.toLowerCase().includes(c.name.toLowerCase()))
    const by = new Map<string, number>()
    for (const m of ms) if (m.product) by.set(m.product, (by.get(m.product) ?? 0) + 1)
    const top = [...by].sort((a, b) => b[1] - a[1])[0]
    const product = top && top[1] >= 2 ? top[0] : undefined
    return { ...c, mentions: ms, product, why: `${ms.length} mentions compare ${c.name} with you${product ? `, mostly on the ${product}` : ''}.` }
  }).filter(x => x.mentions.length >= SUGGEST_MIN).sort((a, b) => b.mentions.length - a.mentions.length)
}

/** Share of voice among what Echo watches: each brand's share, Fernway included, summing to 100. */
export function shareOfVoice(s: State): Record<string, number> {
  const watched = competitorsOf(s).filter(c => s.listening.watch.find(w => w.id === c.id)?.tracking)
  const total = FERNWAY_ROW.sov + watched.reduce((n, c) => n + c.sov, 0)
  return Object.fromEntries([['fernway', FERNWAY_ROW.sov], ...watched.map(c => [c.id, c.sov])].map(([id, v]) => [id, Math.round(((v as number) / total) * 100)]))
}

/** The first event Echo raises for a competitor you added. */
export function firstEvent(w: Watched, at: number): CompEvent {
  const c = generatedCompetitor(w)
  const net = w.accounts[0]?.network ?? 'instagram'
  return {
    id: `e-${w.id}`, competitor: w.id, type: 'Viral post', at, title: `${w.name}’s best ${net === 'tiktok' || net === 'youtube' ? 'video' : 'post'} this month: ${(c.er * 2.4).toFixed(1)}% engagement`,
    proof: { network: net, text: `${c.formats.split(',')[0]} from ${c.handle}, twice their usual engagement.`, metric: `${(c.er * 2.4).toFixed(1)}% engagement vs ${c.er}% usual` },
    impact: 'Low', impactWhy: `${w.name} is smaller than you (${(c.followers / 1000).toFixed(0)}k followers). Worth knowing what works for them.`,
    read: 'One post doesn’t make a trend. Echo will tell you if they repeat it.',
    moves: [{ label: 'Add to Echo’s lessons only', agent: 'echo', kind: 'lesson' }, { label: 'Atlas tests the same format', agent: 'atlas', kind: 'counter' }, { label: 'Nothing to do', agent: 'echo', kind: 'none' }],
  }
}

/* ---------- What a search caught ---------- */

const terms = (list: string) => list.split(',').map(x => x.trim().toLowerCase()).filter(Boolean)
/** The Brand search is the feed itself; the others match any keyword (all its words present) minus the exclusions, or were tagged by Echo. */
export function inSearch(x: Search, m: Mention) {
  if (x.id === 's1') return true
  const t = `${m.author} ${m.text} ${m.product ?? ''}`.toLowerCase()
  const has = (k: string) => k.replace(/^[@#]/, '').split(/\s+/).every(w => t.includes(w))
  return m.search === x.id || (terms(x.keywords).some(has) && !terms(x.exclude).some(has))
}
export const searchMentions = (s: State, x: Search) => visibleMentions(s).filter(m => inSearch(x, m))
/** Mentions filed during the session add to the search's weekly volume, so the table and the search page agree. */
export const searchLive = (s: State, x: Search) => (x.startedAt ? 0 : s.listening.live.filter(m => inSearch(x, m)).length)

/* ---------- Your searches: the 7-day numbers per search ---------- */

/** Likes, comments and shares on a mention: 1 to 6% of its reach, the same every time for the same mention. */
export const mentionEngagement = (m: Mention) => Math.round((m.reach * (10 + (hash(m.id) % 50))) / 1000)
/** Sentiment score, 0 to 100: positive counts 1, neutral half, negative 0; undefined mentions are left out. */
export function sentimentScore(c: MoodCount) {
  const n = c.positive + c.neutral + c.negative
  return n ? Math.round(((c.positive + c.neutral / 2) / n) * 100) : undefined
}
/** A search moves when its last 24 hours score 10 points or more away from the 6 days before, on 3 mentions or more. */
export const MOVE_POINTS = 10
export type SearchStats = { volume: number; collecting: boolean; engagement: number; score?: number; delta?: number; read?: string }
export function searchStats(s: State, x: Search): SearchStats {
  const t = now(s)
  const v = searchVolume(x, t, searchLive(s, x))
  const week = searchMentions(s, x).filter(m => m.at > t - WEEK && m.at <= t)
  const day = week.filter(m => m.at > t - DAY)
  const before = week.filter(m => m.at <= t - DAY)
  // Engagement scales the filed mentions' average to the search's volume: Echo files a sample, the volume is the whole week.
  const avg = week.length ? week.reduce((n, m) => n + mentionEngagement(m), 0) / week.length : 0
  const score = sentimentScore(moodCount(s, week))
  const now24 = sentimentScore(moodCount(s, day)), then = sentimentScore(moodCount(s, before))
  const negDay = day.filter(m => sentimentOf(s, m) === 'negative')
  // A drop needs 2 negative mentions or more: one grumpy review isn't a move.
  const moved = day.length >= 3 && now24 !== undefined && then !== undefined && Math.abs(now24 - then) >= MOVE_POINTS && (now24 > then || negDay.length >= 2)
  const delta = moved ? now24! - then! : undefined
  const word = delta !== undefined && delta < 0 ? topWord(negDay, `${x.name} ${x.keywords} ${[...OWN].join(' ')}`)?.[0] ?? topComplaints(s, day)[0]?.[0] : undefined
  return { volume: v.volume, collecting: v.collecting, engagement: week.length ? Math.round(avg * v.volume) : 0, score, delta,
    read: delta === undefined ? undefined : `${delta < 0 ? 'Down' : 'Up'} ${Math.abs(delta)} points in 24 hours (${now24} against ${then} the 6 days before)${word ? `, mostly “${word}”` : ''}.` }
}
/** Active searches, the ones that move first (biggest change), then those Echo files mentions from, by volume. Same order on the page and in ⌘K. */
export const yourSearches = (s: State) => s.listening.searches.filter(x => !x.paused).map(x => ({ x, st: searchStats(s, x) }))
  .sort((a, b) => Math.abs(b.st.delta ?? 0) - Math.abs(a.st.delta ?? 0) || Number(!!b.st.engagement) - Number(!!a.st.engagement) || b.st.volume - a.st.volume)

/* ---------- Export search: the Listening report Echo writes ---------- */

export type ReportSection = 'volume' | 'sentiment' | 'topics' | 'mentions'
export const REPORT_SECTIONS: { id: ReportSection; label: string }[] = [
  { id: 'volume', label: 'Volume and engagement' }, { id: 'sentiment', label: 'Sentiment' }, { id: 'topics', label: 'Conversation trends' }, { id: 'mentions', label: 'Mentions that went furthest' },
]
/** Echo's report on one search, last 7 days, with the numbers of the screen (searchStats, moodCount, conversationTrends). */
export function listeningReport(s: State, x: Search, sections: ReportSection[]) {
  const st = searchStats(s, x)
  const t0 = now(s)
  const week = searchMentions(s, x).filter(m => m.at > t0 - WEEK && m.at <= t0)
  const c = moodCount(s, week)
  const title = `Listening report · ${x.name} · last 7 days`
  const parts: string[] = [`# ${title}`, `Keywords: ${x.keywords}${x.exclude ? ` (excluding ${x.exclude})` : ''}.`]
  if (sections.includes('volume')) parts.push(`## Volume and engagement`, `${st.volume.toLocaleString('en-GB')} mentions${st.engagement ? `, ${st.engagement.toLocaleString('en-GB')} engagements (likes, comments, shares)` : ''}.`)
  if (sections.includes('sentiment')) parts.push(`## Sentiment`, `Sentiment score ${st.score ?? '–'} / 100: ${share(c.positive, c.total)} positive, ${share(c.neutral, c.total)} neutral, ${share(c.negative, c.total)} negative, on the ${c.total} mentions Echo filed.${st.read ? ` ${st.read}` : ''}`)
  if (sections.includes('topics')) { const ts = conversationTrends(s, x); parts.push(`## Conversation trends`, ts.length ? ts.map(t => `- ${t.name}: ${t.ids.length} mentions`).join('\n') : 'No topic stands out this week.') }
  if (sections.includes('mentions')) parts.push(`## Mentions that went furthest`, [...week].sort((a, b) => b.reach - a.reach).slice(0, 3).map(m => `- ${m.author} on ${m.network} (${m.reach.toLocaleString('en-GB')} reach, ${sentimentOf(s, m)}): “${m.text}”`).join('\n') || 'No mention this week.')
  parts.push(`Written by Echo from Listening › Mentions · “${x.name}”.`)
  return { title, text: parts.join('\n\n') }
}

/** Echo's one-paragraph read of a search: what dominates, what's rising, who's loudest, what's waiting. */
export function searchRead(s: State, x: Search) {
  const ms = searchMentions(s, x)
  if (!ms.length) return x.startedAt ? `I’m still reading the last 7 days for “${x.name}”.` : `Nothing new on “${x.name}” in the mentions I filed.`
  const c = moodCount(s, ms)
  const day = ms.filter(m => m.at > now(s) - DAY && sentimentOf(s, m) === 'negative')
  const top = topComplaints(s, day)[0]
  const loud = [...ms].sort((a, b) => b.reach - a.reach)[0]
  const open = (ref: string) => s.handoffs.some(h => h.ref === ref && !h.lane)
  const waiting = ms.filter(m => open(`mention:${m.id}`) || (m.id.startsWith('spike-') && open('spike-replies') && !s.listening.mentions[m.id])).length
  const word = topWord(day, `${x.name} ${x.keywords} ${top?.[0] ?? ''}`)
  const head = day.length >= 3
    ? `${day.length} negative mentions in the last 24 hours${top && !x.name.toLowerCase().includes(top[0].toLowerCase()) ? `, ${top[1]} about the ${top[0]}` : ''}${word ? `; ${word[1]} say “${word[0]}”` : ''}.`
    : c.total < 10
      ? `${c.positive >= c.negative ? `${c.positive} of the last ${c.total} are positive` : `${c.negative} of the last ${c.total} are negative`}.`
      : `Mostly ${c.positive >= c.negative ? 'positive' : 'negative'}: ${pct(c.positive, c.total)} positive, ${pct(c.negative, c.total)} negative.`
  return `${head} Loudest: ${loud.author} on ${loud.network} (${loud.reach.toLocaleString('en-GB')} reach).${waiting ? ` Nova has ${waiting} repl${waiting === 1 ? 'y' : 'ies'} waiting on your Desk.` : ''}`
}

const STOP = new Set('about after again anyone because before being from have here into just like more only other same some than that their them then there they this what when with your yours mine read thread photos inside after washes season glad didn’t yet'.split(' '))
/** The word most negative mentions share, leaving out the search's own words: “seams”. */
function topWord(ms: Mention[], own: string) {
  const skip = new Set(own.toLowerCase().split(/[^a-zà-ÿ]+/))
  const by = new Map<string, number>()
  for (const m of ms) for (const w of new Set(m.text.toLowerCase().split(/[^a-zà-ÿ’]+/))) if (w.length > 3 && !STOP.has(w) && !skip.has(w)) by.set(w, (by.get(w) ?? 0) + 1)
  const best = [...by].sort((a, b) => b[1] - a[1])[0]
  return best && best[1] >= 3 ? best : undefined
}

/* ---------- Creators ---------- */

/** Creators: authors with an @handle reaching 5,000 people or more. */
export const CREATOR_MIN_REACH = 5000
/** Echo proposes a collab to a creator who is mostly positive, reaches 10k or more and isn't signed with a rival. */
export const COLLAB_MIN_REACH = 10_000
export type Creator = { handle: string; name: string; network: string; followers: number; mentions: Mention[]; mood: Sentiment; fit: boolean; fitWhy: string; also: { competitor: string; n: number }[]; history: string[]; signed?: string }

export function creatorsOf(s: State): Creator[] {
  const by = new Map<string, Mention[]>()
  for (const m of allMentions(s)) if (m.author.startsWith('@') && (m.reach >= CREATOR_MIN_REACH || CREATOR_INFO[m.author])) by.set(m.author, [...(by.get(m.author) ?? []), m])
  return [...by].map(([handle, ms]) => {
    const info = CREATOR_INFO[handle]
    const c = moodCount(s, ms)
    const mood: Sentiment = c.negative > c.positive ? 'negative' : c.positive >= c.neutral ? 'positive' : 'neutral'
    const followers = Math.max(...ms.map(m => m.reach))
    const signed = info?.signed ? competitorName(s, info.signed) : undefined
    const fit = mood === 'positive' && followers >= COLLAB_MIN_REACH && !signed
    const fitWhy = signed ? `Signed with ${signed}: not now.` : mood !== 'positive' ? 'Not positive about Fernway yet.' : followers < COLLAB_MIN_REACH ? `Under ${COLLAB_MIN_REACH / 1000}k people: thank them, no collab yet.` : `Positive, unpaid, ${Math.round(followers / 1000)}k people: worth a collab.`
    return { handle, name: info?.name ?? handle.slice(1), network: ms[0].network, followers, mentions: ms, mood, fit, fitWhy, also: (info?.also ?? []).map(a => ({ competitor: competitorName(s, a.competitor), n: a.n })), history: info?.history ?? [], signed }
  }).sort((a, b) => Number(b.fit) - Number(a.fit) || b.followers - a.followers)
}
export const creatorOf = (s: State, handle: string) => creatorsOf(s).find(c => c.handle === handle)

/* ---------- Benchmark per network ---------- */

export type NetRow = NetStat & { id: string; name: string; us: boolean; rank: number }

/** One competitor's numbers on a network: seeded for the four, split across their accounts for one you added. */
function netStat(s: State, w: Watched, n: Network): NetStat | undefined {
  const seededNet = COMP_NETWORKS[w.id as keyof typeof COMP_NETWORKS]
  if (seededNet) return seededNet[n]
  if (!w.accounts.some(a => a.network === n) || !competitorReady(s, w)) return
  const c = generatedCompetitor(w)
  return { followers: Math.round(c.followers / w.accounts.length), perWeek: Math.max(1, Math.round(c.cadence / w.accounts.length)), er: c.er }
}

/** Fernway's own numbers come from Iris (followers share, engagement) and Atlas's posts (posts last 7 days). */
const ours = (s: State, n: Network): NetStat => ({ followers: Math.round(FERNWAY_ROW.followers * NET_SHARE[n].share), perWeek: lastWeekOf(s)[n] ?? 0, er: NET_SHARE[n].er })

/** Networks where at least one watched competitor posts. */
export const benchNetworks = (s: State): Network[] =>
  (['instagram', 'tiktok', 'linkedin', 'facebook', 'youtube', 'x'] as Network[]).filter(n => s.listening.watch.some(w => w.tracking && netStat(s, w, n)))

/** Fernway and the watched competitors on one network, ranked by engagement rate. */
export function networkRows(s: State, n: Network): NetRow[] {
  const rows = [{ id: 'fernway', name: 'Fernway', us: true, ...ours(s, n) }, ...s.listening.watch.filter(w => w.tracking).flatMap(w => { const x = netStat(s, w, n); return x ? [{ id: w.id, name: w.name, us: false, ...x }] : [] })]
  return rows.sort((a, b) => b.er - a.er).map((r, i) => ({ ...r, rank: i + 1 }))
}

/** Our best post and theirs on a network. */
export const ourTop = (n: Network) => POSTS.filter(p => p.network === n).sort((a, b) => b.er - a.er)[0]
export const theirTop = (n: Network, id: string) => TOP_POSTS.filter(p => p.network === n && p.competitor === id).sort((a, b) => b.er - a.er)[0]

/** Echo's reading of a network: who leads, why, what to do. Only numbers from networkRows. */
export function networkRead(s: State, n: Network, rival?: string) {
  const rows = networkRows(s, n)
  const us = rows.find(r => r.us)!
  const lead = rows[0]
  const them = rows.find(r => r.id === rival) ?? (lead.us ? rows[1] : lead)
  if (!them) return { text: `No competitor I watch posts on ${netLabel(n)}.`, them: undefined }
  const top = theirTop(n, them.id)
  const often = them.perWeek >= us.perWeek * 2 && us.perWeek > 0 ? ` They post ${Math.round(them.perWeek / us.perWeek)}× more often (${them.perWeek} a week, you ${us.perWeek}).` : ` They post ${them.perWeek} a week, you ${us.perWeek}.`
  const head = them.er > us.er
    ? `${them.name} beats you on ${netLabel(n)}: ${them.er}% engagement against your ${us.er}%, rank ${them.rank} to your ${us.rank}.`
    : `You beat ${them.name} on ${netLabel(n)}: ${us.er}% engagement against ${them.er}%, rank ${us.rank} to their ${them.rank}.`
  return { text: `${head}${often}${top ? ` Their best: “${top.title}” (${top.views} views, ${top.format.toLowerCase()}). ${top.takeaway}` : ''}`, them }
}
const NET_LABEL: Partial<Record<Network, string>> = { instagram: 'Instagram', tiktok: 'TikTok', linkedin: 'LinkedIn', facebook: 'Facebook', youtube: 'YouTube', x: 'X' }
export const netLabel = (n: Network) => NET_LABEL[n] ?? n

/* ---------- Seen / unseen ---------- */

/** What needs a human: negative, at risk or a question, and nobody answered it yet. Echo files the rest on her own. */
export const needsYou = (s: State, m: Mention) =>
  !s.listening.mentions[m.id] && (sentimentOf(s, m) === 'negative' || !!m.risk || m.text.includes('?'))
/** Seen: you opened it or marked it, it came before your last brief, or Echo handled it alone. */
export const seenOf = (s: State, m: Mention) => !!s.listening.seen[m.id] || m.at <= s.brief.since || !needsYou(s, m)
/** The Mentions badge: unseen mentions that need you. */
export const unseenNeeds = (s: State, ms = visibleMentions(s)) => ms.filter(m => !seenOf(s, m))

/* ---------- What waits for Sam (Listening › Needs you, the rail badge) ---------- */

/** An event's status: Sam's move, else seeded as already handled, else open (null). */
export function eventState(s: State, e: CompEvent): { status: 'handed' | 'done' | 'dismissed'; move: string; result: string } | null {
  return s.listening.events[e.id] ?? (e.done ? { status: 'done', ...e.done } : null)
}

/** Events on watched competitors that nobody answered yet, newest first. */
export const openEvents = (s: State) => {
  const watched = new Set(s.listening.watch.filter(w => w.tracking).map(w => w.id))
  return eventsOf(s).filter(e => watched.has(e.competitor) && !eventState(s, e)).sort((a, b) => b.at - a.at)
}

/* ---------- Topic Feed: topics born from your searches ---------- */

export const TOPIC_MIN = 3
/** The mentions of a topic: in its search, last 7 days, one of its words. */
export function topicMentions(s: State, id: string) {
  const t = TOPIC_SEEDS.find(x => x.id === id)
  const x = t && s.listening.searches.find(y => y.id === t.search && !y.paused)
  if (!t || !x) return []
  const from = now(s) - WEEK
  return searchMentions(s, x).filter(m => m.at > from && m.at <= now(s) && t.words.some(w => wordsOf(m.text).has(w)))
}
/** Conversation trends of a search: the topics its last 7 days talk about most (2 mentions or more), top 3. */
export function conversationTrends(s: State, x: Search) {
  const t0 = now(s)
  const week = searchMentions(s, x).filter(m => m.at > t0 - WEEK && m.at <= t0)
  return TOPIC_SEEDS.map(t => ({ id: t.id, name: t.name, ids: week.filter(m => t.words.some(w => wordsOf(m.text).has(w))).map(m => m.id) }))
    .filter(t => t.ids.length >= 2).sort((a, b) => b.ids.length - a.ids.length).slice(0, 3)
}

/** A topic is born at 3 mentions; positive ones are a high fit, the rest a medium one. Negative topics go to the spike, not to Atlas. */
export function searchTopics(s: State): Trend[] {
  return TOPIC_SEEDS.flatMap(t => {
    const ms = topicMentions(s, t.id)
    if (ms.length < TOPIC_MIN) return []
    const c = moodCount(s, ms)
    if (c.negative > c.positive) return []
    const x = s.listening.searches.find(y => y.id === t.search)!
    const nets = [...new Set(ms.map(m => m.network))].slice(0, 2).join(', ')
    const loud = [...ms].sort((a, b) => b.reach - a.reach).slice(0, 2)
    return [{ id: t.id, name: t.name, search: t.search, networks: nets, growth: `${ms.length} mentions in 7 days`, fit: c.positive * 2 >= c.total ? 'High' as const : 'Medium' as const,
      fitWhy: `Born from your “${x.name}” search: ${share(c.positive, c.total)} positive.`, examples: loud.map(m => `${m.author}: “${m.text}”`) }]
  })
}
/** Every trend Echo tracks: the ones born from your searches first, then the ones she saw outside them. */
export const trendsOf = (s: State): Trend[] => [...searchTopics(s), ...TRENDS]
export const trendOf = (s: State, id: string) => trendsOf(s).find(t => t.id === id)

export type TopicStatus = 'review' | 'used' | 'ignored'
/**
 * Contract for Atlas (Publishing › Ideas): Echo's Topic Feed, To review / Used / Ignored like Archie's.
 * Used = handed to Atlas (his Trend post card is on the Desk), Ignored = dismissed.
 */
export const topicsOf = (s: State): (Trend & { status: TopicStatus })[] =>
  trendsOf(s).map(t => ({ ...t, status: trendWithAtlas(s, t.id) ? 'used' : s.listening.trends[t.id] === 'dismissed' ? 'ignored' : 'review' }))

/** A trend already with Atlas: handed, or the seeded “packing my bag” post (h-trend) waiting on the Desk. */
export const trendWithAtlas = (s: State, id: string) => s.listening.trends[id] === 'handed' || s.handoffs.some(h => h.ref === `trend:${id}` || (id === 't1' && h.id === 'h-trend'))

/**
 * Everything in Listening that waits for a decision, grouped by gesture. The rail badge counts exactly this.
 * Urgent: Echo's open urgent cards (the negative spike). Trends: only the high-fit ones Echo recommends.
 */
export function listeningNeeds(s: State) {
  return {
    urgent: s.handoffs.filter(h => h.agent === 'echo' && !h.lane && h.urgency === 'urgent'),
    events: openEvents(s),
    mentions: unseenNeeds(s).sort((a, b) => b.at - a.at),
    creators: creatorsOf(s).filter(c => c.fit && !s.listening.creators[c.handle]),
    trends: trendsOf(s).filter(t => t.fit === 'High' && !s.listening.trends[t.id] && !trendWithAtlas(s, t.id)),
    // Decisions that used to sit on the tabs (matrix §14): the Playbook offer, Echo's lessons, the rivals she suggests.
    learn: [learnCandidate(s)].flatMap(c => (c ? [c] : [])),
    lessons: LESSONS.filter(l => !s.listening.lessons[l.id]),
    suggested: suggestedCompetitors(s),
  }
}
/** The rail badge counts the pile's cards (§3.9): many mentions to answer are one batch card. */
export const listeningNeedsCount = (s: State) => Object.entries(listeningNeeds(s)).reduce((n, [k, xs]) => n + (k === 'mentions' ? Math.min(1, xs.length) : xs.length), 0)

/* ---------- Overview and competitor cards (matrix §15) ---------- */

/** Brand mentions per day, the last 7 days: the seeded week, today's bar plus what arrived during the session. */
export function brandWeek(s: State) {
  const days = BRAND_DAYS.map((v, i) => (i === BRAND_DAYS.length - 1 ? v + s.listening.live.length : v))
  return { days, total: days.reduce((a, b) => a + b, 0) }
}

/** Share of voice per week, the last 6 weeks, among the brands Echo watches (same rule as shareOfVoice, week by week). */
export function sovTrend(s: State): Record<string, number[]> {
  const ids = ['fernway', ...competitorsOf(s).filter(c => s.listening.watch.find(w => w.id === c.id)?.tracking).map(c => c.id)]
  const raw: Record<string, number[]> = Object.fromEntries(ids.map(id => [id, SOV_WEEKS[id as keyof typeof SOV_WEEKS] ?? Array(6).fill(competitorOf(s, id)?.sov ?? 0)]))
  const weeks = raw.fernway.map((_, w) => ids.reduce((n, id) => n + raw[id][w], 0))
  return Object.fromEntries(ids.map(id => [id, raw[id].map((v, w) => Math.round((v / (weeks[w] || 1)) * 100))]))
}

/** How people talk about a competitor: % positive and % negative. One Sam added reads as average. */
export const competitorMood = (id: string) => COMP_MOOD[id as keyof typeof COMP_MOOD] ?? { positive: 45, negative: 15 }

const IMPACT_RANK = { High: 0, Medium: 1, Low: 2 } as const
/** The open competitor move to answer first: highest impact, then newest. */
export const byStrength = (a: CompEvent, b: CompEvent) => IMPACT_RANK[a.impact] - IMPACT_RANK[b.impact] || b.at - a.at
export const strongestEvent = (s: State): CompEvent | undefined => [...openEvents(s)].sort(byStrength)[0]

/** Echo's read of the week, in one sentence, from the same numbers as the overview. */
export function echoWeekRead(s: State) {
  const week = recent(s, WEEK)
  const top = topComplaints(s, week)[0]
  const ev = strongestEvent(s)
  const c = moodCount(s, week)
  const move = ev && `${competitorName(s, ev.competitor)}’s ${ev.type.toLowerCase()}`
  // The spike is the first row under this brief: the sentence says what it means for the week, not its title again.
  if (listeningNeeds(s).urgent.length) return `${top ? `Complaints about the ${top[0]}` : 'Negative mentions'} are spiking${move ? `; ${move} is the next move to answer` : ''}.`
  const about = top ? `most complaints are about the ${top[0]}` : `${pct(c.positive, c.total)} of mentions are positive`
  return move ? `${move} is the move to answer; ${about}.` : `A calm week: ${about}.`
}
