// Community management, from Nova's Inbox: the mix of what came in, the share Nova settled alone, and what waits for a person.
import type { State } from '../../app/state'
import type { Network } from '../../app/types'
import type { ConvType } from '../../data/inbox'
import { NETWORKS_SOCIAL, type Recipe } from '../../data/insights'

export const TYPE_LABEL: Record<ConvType, string> = { comment: 'Comments', dm: 'Messages', mention: 'Mentions', review: 'Reviews', ad: 'Ad comments' }

/**
 * Read in `s.inbox` on the report's networks (Google and Trustpilot reviews count when no network is named).
 * Totals stay Explore's (the Inbox holds a sample); the mix, Nova's share and what waits are live: they move as Nova and Sam work.
 */
export function communityOf(s: State, r: Pick<Recipe, 'networks'>) {
  const nets: Network[] = r.networks.length ? r.networks : [...NETWORKS_SOCIAL, 'google', 'trustpilot']
  const convs = s.inbox.convs.filter(c => nets.includes(c.network) && !c.removed)
  const types = (Object.keys(TYPE_LABEL) as ConvType[]).map(type => ({ type, label: TYPE_LABEL[type], n: convs.filter(c => c.type === type).length })).filter(x => x.n).sort((a, b) => b.n - a.n)
  // Settled alone: Nova answered (or hid it) and no person stepped in.
  const alone = convs.filter(c => c.status === 'auto' || (c.status === 'hidden' && c.reviewedBy === 'nova')).length
  const waiting = convs.filter(c => c.status === 'escalated' || c.status === 'draft' || c.status === 'new').length
  const pct = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0)
  return { total: convs.length, types: types.map(x => ({ ...x, pct: pct(x.n, convs.length) })), alonePct: pct(alone, convs.length), waiting }
}
