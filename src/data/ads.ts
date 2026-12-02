// Vega · Ads: Fernway's paid campaigns (mocked Ads Manager data). Spend and results are this month's, in euros.
import type { Network } from '../app/types'

export type AdStatus = 'live' | 'paused' | 'ended'
export type Ad = {
  id: string
  campaign: string
  name: string
  network: Network
  status: AdStatus
  /** Daily budget. */
  daily: number
  spend: number
  results: number
  /** What a result is for this ad. */
  result: 'sign-ups' | 'orders' | 'link clicks' | 'repair requests'
  revenue: number
  audience: string
  /** Days since launch. */
  age: number
  /** Results per day over the last 14 days, oldest first. */
  trend: number[]
}
export type AdCampaign = {
  id: string
  name: string
  /** Sage's campaign it belongs to, if any: its spend counts against that campaign's boost budget. */
  sage?: string
  status: 'live' | 'review' | 'ended'
  budget: number
}

export const AD_CAMPAIGNS: AdCampaign[] = [
  { id: 'ac-trail', name: 'Trail Week', sage: 'trail-week', status: 'live', budget: 600 },
  { id: 'ac-gift', name: 'Gift guide', sage: 'gift-guide', status: 'review', budget: 400 },
  { id: 'ac-repair', name: 'Repair Friday', sage: 'repair-friday', status: 'ended', budget: 500 },
]

export const ADS: Ad[] = [
  { id: 'ad-reel', campaign: 'ac-trail', name: 'Trail Week reel: 3 days on the GR20', network: 'instagram', status: 'live', daily: 25, spend: 212, results: 96, result: 'sign-ups', revenue: 0, audience: 'Hikers 25–44, France and Switzerland', age: 9,
    trend: [4, 5, 6, 6, 7, 7, 8, 7, 8, 9, 8, 9, 9, 10] },
  { id: 'ad-summit', campaign: 'ac-trail', name: 'Summit Bottle: one year later', network: 'facebook', status: 'live', daily: 20, spend: 188, results: 11, result: 'sign-ups', revenue: 0, audience: 'Outdoor interests, 35–65, France', age: 12,
    trend: [2, 2, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 0, 0] },
  { id: 'ad-tiktok', campaign: 'ac-trail', name: 'Pack in 30 seconds', network: 'tiktok', status: 'live', daily: 15, spend: 96, results: 41, result: 'sign-ups', revenue: 0, audience: 'Lookalike of Trail Week sign-ups, 18–34', age: 5,
    trend: [0, 0, 0, 0, 0, 0, 0, 0, 0, 6, 7, 8, 9, 11] },
  { id: 'ad-gift', campaign: 'ac-gift', name: 'Gift guide: 6 things that last', network: 'instagram', status: 'paused', daily: 20, spend: 0, results: 0, result: 'orders', revenue: 0, audience: 'Past buyers excluded, 25–54', age: 0,
    trend: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'ad-repair', campaign: 'ac-repair', name: 'Repair Friday: bring it back', network: 'linkedin', status: 'ended', daily: 0, spend: 84, results: 210, result: 'repair requests', revenue: 0, audience: 'Fernway followers and their network', age: 30,
    trend: [12, 14, 16, 18, 20, 22, 21, 19, 17, 15, 14, 13, 12, 7] },
]

/** Cost per result: what "wasting money" is measured against (Vega's CPA cap). */
export const cpa = (a: Pick<Ad, 'spend' | 'results'>) => (a.results ? a.spend / a.results : Infinity)
