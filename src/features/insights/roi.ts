// Social Media ROI: what link clicks become on the website (GA4, mocked), per network, campaign and post.
import type { State } from '../../app/state'
import type { Network } from '../../app/types'
import { DAY } from '../../app/time'
import { GA4, GA4_CAMPAIGNS, NETWORKS_SOCIAL } from '../../data/insights'
import { PERF_POSTS as POSTS } from '../../data/publishing'
import { clicksOf, rangeKpis } from './metrics'

export type RoiRow = { network: Network; clicks: number; sessions: number; conversions: number; revenue: number }
type Ga4Net = keyof typeof GA4

const funnel = (network: Network, clicks: number): RoiRow => {
  const g = GA4[network as Ga4Net]
  const sessions = Math.round(clicks * g.land)
  const conversions = Math.round(sessions * g.cr)
  return { network, clicks: Math.round(clicks), sessions, conversions, revenue: Math.round(conversions * g.aov / 10) * 10 }
}

/** Per network over the last `days` days (or the `days` before, with `prev`): link clicks (Explore's) → sessions → conversions → revenue. Highest revenue first. */
export function roiByNetwork(days: number, nets: Network[] = NETWORKS_SOCIAL, prev = false, offset = 0): RoiRow[] {
  return nets.filter(n => n in GA4).map(n => { const k = rangeKpis({ days, offset }, n).find(k => k.key === 'clicks')!; return funnel(n, prev ? k.prev : k.value) }).sort((a, b) => b.revenue - a.revenue)
}

export function roiTotals(rows: RoiRow[]) {
  const t = rows.reduce((a, r) => ({ clicks: a.clicks + r.clicks, sessions: a.sessions + r.sessions, conversions: a.conversions + r.conversions, revenue: a.revenue + r.revenue }), { clicks: 0, sessions: 0, conversions: 0, revenue: 0 })
  return { ...t, perClick: t.clicks ? t.revenue / t.clicks : 0 }
}

/** Atlas's posts out this session with a tracked link (seeded posts carry none), through each network's GA4 funnel. */
const tracked = (s: State) => s.publishing.posts.flatMap(p => {
  const clicks = p.link ? clicksOf(s, p.id) : undefined
  return clicks === undefined ? [] : [{ p, ...funnel(p.network, clicks) }]
})

/**
 * Sage's campaigns with their GA4 results, plus what Atlas's tracked links in the campaign (utm_campaign) brought,
 * and their boost spend (this month's from Iris's boosts): revenue per boost euro.
 */
export function roiCampaigns(s: State) {
  const live = tracked(s)
  return s.strategy.campaigns.filter(c => GA4_CAMPAIGNS[c.id]).map(c => {
    const g = GA4_CAMPAIGNS[c.id]
    const mine = live.filter(x => x.p.link?.utm?.utm_campaign === c.id)
    const sessions = g.sessions + mine.reduce((t, x) => t + x.sessions, 0)
    const conversions = g.conversions + mine.reduce((t, x) => t + x.conversions, 0)
    const revenue = g.revenue + mine.reduce((t, x) => t + x.revenue, 0)
    const spend = g.spend + s.insights.boosts.filter(b => b.post.toLowerCase().includes(c.name.toLowerCase())).reduce((t, b) => t + b.budget, 0)
    return { id: c.id, name: c.name, ...g, sessions, conversions, revenue, spend, perEuro: spend ? revenue / spend : undefined }
  }).sort((a, b) => b.revenue - a.revenue)
}

/** The campaign that returns most per boost euro, as a fact Sage can plan with. */
export function bestReturn(s: State) {
  const best = roiCampaigns(s).filter(c => c.perEuro).sort((a, b) => b.perEuro! - a.perEuro!)[0]
  return best && { ...best, fact: `${best.name} returns €${best.perEuro!.toFixed(1)} per boost euro (€${best.revenue.toLocaleString('en-GB')} for €${best.spend} of boosts)` }
}

/** Posts by the revenue their link clicks brought over the last `days` days: the seeded history, and Atlas's tracked links out since. */
export function postsByRevenue(days: number, nets: Network[] = NETWORKS_SOCIAL, s?: State) {
  const since = Math.max(...POSTS.map(p => p.date)) - days * DAY
  const seeded = POSTS.filter(p => nets.includes(p.network) && p.date >= since && p.network in GA4).map(p => ({ p: { id: p.id, title: p.title }, ...funnel(p.network, p.clicks) }))
  const live = s ? tracked(s).filter(x => nets.includes(x.p.network) && x.p.network in GA4).map(x => ({ ...x, p: { id: x.p.id, title: x.p.text } })) : []
  return [...seeded, ...live].sort((a, b) => b.revenue - a.revenue)
}
