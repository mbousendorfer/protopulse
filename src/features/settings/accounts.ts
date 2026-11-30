// Connected profiles, one list for every screen: the Day 30 seed, or on Day 1 every page of the Connect grid.
// What changed since (a reconnect, a resync) lives in `s.admin.accounts`, so it survives navigation.
import type { State } from '../../app/state'
import { now } from '../../app/core'
import { MIN } from '../../app/time'
import { ALL_PAGES, netOf, pageOf, type NetId } from '../onboarding/model'
import type { Network } from '../../app/types'
import type { AccountState } from './slice'

export type Account = {
  id: string; name: string; handle: string; net?: NetId; followers?: string
  state: AccountState; syncedAt: number; note?: string
  /** Day 1: shown so it can be connected here, not connected yet. */
  off?: boolean
}

type Seed = { id: string; name: string; handle: string; net?: NetId; followers?: string; state: AccountState; syncedMin: number; note?: string }
const NOTE: Partial<Record<AccountState, string>> = { expiring: 'Access expires in 5 days' }

// Day 30. X is connected: Atlas publishes there (a single refused post is a post problem, not a lost token).
const SEED: Seed[] = [
  { id: 'ig', name: 'Instagram', handle: '@fernway', net: 'instagram', followers: '48k followers', state: 'ok', syncedMin: 2 },
  { id: 'tt', name: 'TikTok', handle: '@fernway.co', net: 'tiktok', followers: '31k followers', state: 'ok', syncedMin: 3 },
  { id: 'li', name: 'LinkedIn', handle: 'Fernway', net: 'linkedin', followers: '9k followers', state: 'expiring', syncedMin: 6 },
  { id: 'fb', name: 'Facebook', handle: 'Fernway Outdoor', net: 'facebook', followers: '22k followers', state: 'ok', syncedMin: 2 },
  { id: 'yt', name: 'YouTube', handle: 'Fernway', net: 'youtube', followers: '6k subscribers', state: 'ok', syncedMin: 14 },
  { id: 'x', name: 'X', handle: '@fernwayco', net: 'x', followers: '4k followers', state: 'ok', syncedMin: 4 },
  { id: 'gr', name: 'Google Reviews', handle: 'Fernway Annecy', net: 'google', state: 'ok', syncedMin: 30 },
  { id: 'tp', name: 'Trustpilot', handle: 'fernway.co', state: 'ok', syncedMin: 25 },
  { id: 'shop', name: 'Shopify', handle: 'fernway.myshopify.com', state: 'ok', syncedMin: 1, note: 'Orders, products and refunds for Nova' },
]

const NET_NAME: Record<NetId, string> = {
  facebook: 'Facebook', instagram: 'Instagram', threads: 'Threads', x: 'X', linkedin: 'LinkedIn', tiktok: 'TikTok',
  youtube: 'YouTube', google: 'Google Reviews', pinterest: 'Pinterest', bluesky: 'Bluesky',
}

export function accountsOf(s: State): Account[] {
  const t = now(s)
  const base: (Seed & { off?: boolean })[] = s.phase === 'day1'
    // Day 1: connected minutes ago, so nothing expires yet; a page whose permission is missing says so until it is granted.
    ? ALL_PAGES.map(p => ({
      id: p.id, name: NET_NAME[p.net], handle: p.name, net: p.net, followers: p.size, syncedMin: 1, off: !s.setup.connected.includes(p.id),
      state: p.issue && !s.setup.fixed.includes(p.id) ? 'error' as const : 'ok' as const,
      note: p.issue && !s.setup.fixed.includes(p.id) ? 'Some permissions are missing: agents can read it, not reply or publish' : undefined,
    }))
    // Day 30: the seed, plus any page connected since.
    : [...SEED, ...s.setup.connected.filter(id => !SEED.some(x => x.id === id)).flatMap(id => {
      const p = pageOf(id)
      return p ? [{ id, name: NET_NAME[p.net], handle: p.name, net: p.net, followers: p.size, state: 'ok' as const, syncedMin: 1 }] : []
    })]
  // A removed profile leaves the list on Day 30; on Day 1 it goes back to "Not connected yet".
  return base.filter(a => s.phase === 'day1' || !s.admin.accounts[a.id]?.removed).map(a => {
    const o = s.admin.accounts[a.id] ?? {}
    const state = o.state ?? a.state
    return {
      id: a.id, name: a.name, handle: a.handle, net: a.net, followers: a.followers, off: a.off,
      state, syncedAt: o.syncedAt ?? t - a.syncedMin * MIN,
      note: o.state ? (a.id === 'shop' ? a.note : NOTE[state]) : (a.note ?? NOTE[state]),
    }
  })
}

/** What each agent stops doing when a profile goes: one sentence, shown before removing it. */
export function removalImpact(a: Account): string {
  if (a.id === 'shop') return 'Nova can no longer look up orders, products or refunds when she answers.'
  if (a.net === 'google' || a.id === 'tp') return `Nova stops answering reviews on ${a.name}, and Iris drops it from your reports.`
  return `Nova stops replying on ${a.name}, Atlas stops publishing there, and Iris drops it from your reports.`
}

const netFor = (id: string): Network | undefined => (id === 'tp' ? 'trustpilot' : netOf(id))

/** Networks with no connected profile left: agents leave them alone (Inbox, Publishing, Insights read this). */
export function removedNets(s: State): Network[] {
  const live = accountsOf(s).filter(a => !a.off).map(a => netFor(a.id))
  const gone = Object.entries(s.admin.accounts).filter(([, o]) => o.removed).map(([id]) => netFor(id))
  return [...new Set(gone.filter((n): n is Network => !!n))].filter(n => !live.includes(n))
}
