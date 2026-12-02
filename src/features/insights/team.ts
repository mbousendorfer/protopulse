// Team performance: what Sam, the teammates and each agent did over a report's window, read in the state.
import type { State } from '../../app/state'
import type { AgentId } from '../../app/types'
import { now } from '../../app/core'
import { DAY } from '../../app/time'
import { ROSTER, type Assignee } from '../../data/inbox'
import type { Recipe } from '../../data/insights'
import { NETWORKS_SOCIAL } from '../../data/insights'
import { postPerf } from './metrics'

export type TeamRow = { who: Assignee | AgentId; name: string; agent: boolean; posts: number; reach: number; replies: number; alone: number; decisions: number }

const AGENT_NAME: Record<AgentId, string> = { nova: 'Nova', atlas: 'Atlas', iris: 'Iris', echo: 'Echo', sage: 'Sage', juno: 'Juno', vega: 'Vega' }

/**
 * One row per person or agent with something to show over the last `days` days, on the report's networks:
 * posts published and their reach (Atlas's posts), replies sent (Inbox), things done alone (journal) and,
 * for Sam, decisions taken (approved, edited or rejected in the journal). Most active first, Sam on top.
 */
export function teamRows(s: State, r: Pick<Recipe, 'days' | 'networks' | 'offset'>): TeamRow[] {
  const t = now(s) - (r.offset ?? 0) * DAY, since = t - r.days * DAY
  const nets = r.networks.length ? r.networks : NETWORKS_SOCIAL
  const rows = new Map<TeamRow['who'], TeamRow>()
  const row = (who: TeamRow['who']) => {
    if (!rows.has(who)) rows.set(who, { who, name: who in AGENT_NAME ? AGENT_NAME[who as AgentId] : who === 'sam' ? 'Sam (you)' : ROSTER[who as Assignee].short, agent: who in AGENT_NAME, posts: 0, reach: 0, replies: 0, alone: 0, decisions: 0 })
    return rows.get(who)!
  }
  for (const p of s.publishing.posts) {
    if (!nets.includes(p.network) || p.at < since || p.at > t) continue
    const perf = postPerf(s, p.id)
    if (!perf) continue
    const x = row(p.author === 'you' ? 'sam' : 'atlas')
    x.posts++; x.reach += perf.reach
  }
  for (const c of s.inbox.convs) {
    if (!nets.includes(c.network) && r.networks.length) continue
    for (const m of c.messages) {
      if (m.at < since || m.at > t || m.undone || m.from === 'them') continue
      row(m.from === 'nova' ? 'nova' : m.by ?? 'sam').replies++
    }
  }
  for (const l of s.log) {
    // Writing or editing the report itself isn't team work (and would change the count once the report is written).
    if (l.at < since || l.at > t || l.report) continue
    // ponytail: a line Sam caused says so in its reason or text (“Your call…”, “You replied…”); a new wording slips through.
    const bySam = /^(you|your)\b/i.test(l.reason ?? '') || /^you\b/i.test(l.text)
    if (bySam || l.status === 'approved' || l.status === 'edited' || l.status === 'rejected') row('sam').decisions++
    else if (l.status === 'done' || l.status === 'redone') row(l.agent).alone++
  }
  const score = (x: TeamRow) => x.posts * 10 + x.replies + x.alone + x.decisions
  return [...rows.values()].filter(x => score(x) > 0).sort((a, b) => (a.who === 'sam' ? -1 : b.who === 'sam' ? 1 : score(b) - score(a)))
}
