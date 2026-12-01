// Vega · Ads: paid boosts and ads. Every euro of paid spend goes through this slice (Desk, Insights, Chat, /ads).
import type { State } from '../../app/state'
import type { Decision, Handoff, LogEntry } from '../../app/types'
import { now, pushHandoff, pushLog, uid } from '../../app/core'
import { T } from '../../app/time'
import { AD_CAMPAIGNS, ADS, cpa, type Ad } from '../../data/ads'
export { cpa }
import { setAnomaly } from '../insights/slice'

/** A paid boost Sam decided. `card`: the Desk card it was decided on, so undoing that decision gives the money back. */
export type Boost = { id: string; post: string; budget: number; days: number; at: number; card?: string }

declare module '../../app/types' {
  interface LogEntry {
    /** The boost this journal line set up: undoing the line cancels it. */
    boost?: string
    /** Ads as they were before this line changed them: undoing the line puts them back. */
    adsBefore?: Ad[]
  }
  interface Handoff {
    /** A change Vega proposes on her ads: applied on approval (or Act), reversed by Undo. */
    vega?: { ad: string; set?: Partial<Ad>; was?: Partial<Ad>; add?: Ad; also?: { ad: string; set: Partial<Ad>; was: Partial<Ad> } }
  }
}

export type AdsState = { boosts: Boost[]; ads: Ad[] }

export const initialAds = (): AdsState => ({
  boosts: [
    { id: 'b-teaser', post: 'Trail Week teaser', budget: 280, days: 4, at: T(10, 0, -7) },
    { id: 'b-bottle', post: 'Summit Bottle: one year later', budget: 300, days: 5, at: T(9, 30, -19) },
  ],
  ads: structuredClone(ADS),
})

export type AdsAction =
  | { type: 'ads/pause'; id: string }
  | { type: 'ads/resume'; id: string }
  | { type: 'ads/daily'; id: string; daily: number }
  | { type: 'ads/boost'; post: string; amount: number; days: number; via: string }

const patch = (s: State, p: Partial<AdsState>): State => ({ ...s, ads: { ...s.ads, ...p } })
const setAds = (s: State, f: (a: Ad) => Ad): State => patch(s, { ads: s.ads.ads.map(f) })

/** A guardrail's last euro amount, as Sam wrote it (“€580 of €1,500 used” → 1,500). */
function euros(s: State, id: string) {
  const g = s.agents.find(a => a.id === 'vega')?.guardrails.find(x => x.id === id)
  const amounts = g?.value.match(/€\s?[\d,.]+/g)
  return amounts ? +amounts[amounts.length - 1].replace(/[€,\s]/g, '') : undefined
}

/** The monthly cap is Vega's guardrail g1; the spend is this month's boosts. */
export function boostBudget(s: State) {
  const cap = euros(s, 'g1')
  const month = new Date(now(s)).getMonth()
  const used = s.ads.boosts.filter(b => new Date(b.at).getMonth() === month).reduce((t, b) => t + b.budget, 0)
  return { cap, used, left: cap === undefined ? Infinity : cap - used }
}

/** Vega's cost-per-result cap (guardrail g2). */
export const cpaCap = (s: State) => euros(s, 'g2') ?? Infinity

/** The guardrail line shows what is really spent. */
function syncBudget(s: State): State {
  const { cap, used } = boostBudget(s)
  if (cap === undefined) return s
  const value = `€${used.toLocaleString('en-GB')} of €${cap.toLocaleString('en-GB')} used`
  return { ...s, agents: s.agents.map(a => (a.id !== 'vega' ? a : { ...a, guardrails: a.guardrails.map(g => (g.id === 'g1' ? { ...g, value } : g)) })) }
}

/**
 * Set up a boost if the monthly cap allows it. Every boost goes through here: Desk, Insights and Chat.
 * Refused: the state is unchanged and `refused` says why, in Sam's words.
 */
export function recordBoost(s: State, b: Omit<Boost, 'id' | 'at'>): { s: State; id?: string; refused?: string } {
  const { cap, used, left } = boostBudget(s)
  if (b.budget > left) return { s, refused: `€${b.budget} would take this month to €${(used + b.budget).toLocaleString('en-GB')}, over the €${cap!.toLocaleString('en-GB')} cap in Vega’s guardrails.` }
  const id = uid('b')
  return { s: syncBudget(patch(s, { boosts: [...s.ads.boosts, { ...b, id, at: now(s) }] })), id }
}

const dropBoosts = (s: State, keep: (b: Boost) => boolean) => syncBudget(patch(s, { boosts: s.ads.boosts.filter(keep) }))

/** Live ads over the CPA cap, launched more than 48 hours ago (younger ads are still learning): worst first. */
export function wasting(s: State): Ad[] {
  const cap = cpaCap(s)
  return s.ads.ads.filter(a => a.status === 'live' && a.age >= 2 && cpa(a) > cap).sort((x, y) => cpa(y) - cpa(x))
}

/** Totals for this month: ads plus boosts. */
export function adTotals(s: State) {
  const ads = s.ads.ads
  const adSpend = ads.reduce((t, a) => t + a.spend, 0)
  const live = ads.filter(a => a.status === 'live')
  return { spend: adSpend + boostBudget(s).used, adSpend, live: live.length, daily: live.reduce((t, a) => t + a.daily, 0), results: ads.reduce((t, a) => t + a.results, 0) }
}

/** What Vega says about the budget, in one sentence: the same numbers as /ads. */
export function budgetLine(s: State) {
  const b = boostBudget(s), t = adTotals(s), w = wasting(s)
  return `Boosts: €${b.used.toLocaleString('en-GB')} of €${(b.cap ?? 0).toLocaleString('en-GB')} used this month. Ads: €${t.adSpend.toLocaleString('en-GB')} spent, ${t.live} live at €${t.daily} a day.` +
    (w.length ? ` ${w[0].name} costs €${cpa(w[0]).toFixed(2)} per ${w[0].result.replace(/s$/, '')}, over the €${cpaCap(s)} cap.` : ' Every live ad is under the cost cap.')
}

/** The ad a sentence names (“the Summit ad”), or the worst one. */
export const findAd = (s: State, name?: string) =>
  (name && s.ads.ads.find(a => a.name.toLowerCase().includes(name.toLowerCase()) || a.id.includes(name.toLowerCase()))) || undefined

/** Vega proposes pausing the worst ad over the cap: a Desk card (Draft), done by Act. */
export function raiseWaste(s: State): State {
  const a = wasting(s)[0]
  if (!a || s.handoffs.some(h => h.vega?.ad === a.id && h.action === 'vega-pause')) return s
  return pushHandoff(s, {
    agent: 'vega', kind: 'approval', urgency: 'today', topic: 'Ad spend', action: 'vega-pause', ref: a.id,
    title: `Pause “${a.name}”?`, context: `€${a.spend} spent for ${a.results} ${a.result}: €${cpa(a).toFixed(2)} each, over the €${cpaCap(s)} cap. Results fell from ${a.trend[0]} to ${a.trend[a.trend.length - 1]} a day.`,
    why: `Pausing saves €${a.daily} a day. Pauses are set to Draft.`, confidence: 84, link: '/ads',
    vega: { ad: a.id, set: { status: 'paused' }, was: { status: a.status } },
  })
}

/** Apply a card's change to the ads. */
function applyCard(s: State, h: Handoff): State {
  const v = h.vega!
  if (v.add) return patch(s, { ads: [...s.ads.ads, v.add] })
  return setAds(s, a => (a.id === v.ad ? { ...a, ...v.set } : a.id === v.also?.ad ? { ...a, ...v.also.set } : a))
}

export function onResolveAds(s: State, h: Handoff, d: Decision): State {
  if (h.id === 'h-boost' && d.kind === 'option') {
    if (d.index === 2) return setAnomaly(s, 'an-storm', 'No boost. Organic only.')
    const budget = d.index === 0 ? 150 : 300, days = d.index === 0 ? 5 : 7
    const r = recordBoost(s, { post: 'Storm Jacket carousel', budget, days, card: h.id })
    // Over the cap: the card comes back with the reason, and nothing is spent.
    if (r.refused) return pushHandoff(s, { ...h, why: `Not boosted: ${r.refused} Raise the cap or pick a smaller boost.`, urgency: 'today' })
    return setAnomaly(r.s, 'an-storm', `Boosted €${budget} for ${days} days`)
  }
  if (h.vega && (d.kind === 'approve' || (d.kind === 'option' && d.index === 0))) return applyCard(s, h)
  return s
}

export function onUndoAds(s: State, entry: LogEntry): State {
  let next = s
  if (entry.adsBefore) next = patch(next, { ads: entry.adsBefore })
  const cards = (entry.restore ?? []).filter(h => h.vega)
  for (const h of cards) {
    const v = h.vega!
    if (v.add) next = patch(next, { ads: next.ads.ads.filter(a => a.id !== v.add!.id) })
    else if (v.was) next = setAds(next, a => (a.id === v.ad ? { ...a, ...v.was } : a.id === v.also?.ad ? { ...a, ...v.also.was } : a))
  }
  const ids = new Set((entry.restore ?? []).map(h => h.id))
  if (entry.boost || ids.size) next = dropBoosts(next, b => b.id !== entry.boost && !(b.card && ids.has(b.card)))
  return next
}

export function reduceAds(s: State, a: AdsAction): State {
  if (a.type === 'ads/boost') {
    const r = recordBoost(s, { post: a.post, budget: a.amount, days: a.days })
    if (r.refused) return pushLog(s, { agent: 'vega', text: `Boost on “${a.post}” not set up`, status: 'rejected', reason: r.refused, link: '/agents/vega?tab=guardrails' })
    return pushLog(r.s, { agent: 'vega', text: `Boosted “${a.post}” with €${a.amount} for ${a.days} days`, status: 'approved', reason: a.via, link: '/ads', undoMinutes: 30, boost: r.id })
  }
  const ad = s.ads.ads.find(x => x.id === a.id)
  if (!ad) return s
  const before = s.ads.ads
  const log = (next: State, text: string) => pushLog(next, { agent: 'vega', text, status: 'approved', reason: 'Your call from Ads', link: '/ads', undoMinutes: 10, adsBefore: before })
  switch (a.type) {
    case 'ads/pause': return log(setAds({ ...s, handoffs: s.handoffs.filter(h => !(h.vega?.ad === a.id && h.action === 'vega-pause')) }, x => (x.id === a.id ? { ...x, status: 'paused' } : x)), `Paused “${ad.name}”`)
    case 'ads/resume': return log(setAds(s, x => (x.id === a.id ? { ...x, status: 'live' } : x)), `Resumed “${ad.name}”`)
    case 'ads/daily': return log(setAds(s, x => (x.id === a.id ? { ...x, daily: a.daily } : x)), `Daily budget of “${ad.name}”: €${ad.daily} → €${a.daily}`)
  }
}

/** Waiting for Sam on /ads: Vega's Desk cards in Needs you. */
export const adsNeeds = (s: State) => s.handoffs.filter(h => h.agent === 'vega' && !h.lane).length

export const campaignOf = (id: string) => AD_CAMPAIGNS.find(c => c.id === id)
