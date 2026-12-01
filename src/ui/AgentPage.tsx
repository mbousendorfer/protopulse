import { useState, type ReactNode } from 'react'
import type { AgentId } from '../app/types'
import { Mark } from './index'
import './agent-page.css'

/*
 * The one layout every agent page shares (01/12):
 *   PageHead → AgentBrief (the agent's day: one sentence + up to 3 figures) → NeedsYou (DecisionRow per item, act on the row)
 *   → the module's own workspace (Tabs + content).
 * One brief, one list, one row type: no featured card, no pile, no second overview.
 */

export type BriefStat = {
  label: string
  value: ReactNode
  /** Short word after the value: « on target », « scheduled ». */
  unit?: ReactNode
  /** One line under the value. `late` turns it red: it is the line that says something is overdue. */
  sub?: ReactNode
  late?: boolean
  /** A spark or a small chart, right of the value. */
  viz?: ReactNode
}

/** The agent's day at a glance: its own sentence, then at most three figures, each named in text. */
export function AgentBrief({ agent, say, stats }: { agent: AgentId; say: ReactNode; stats: BriefStat[] }) {
  return (
    <section className="card agent-brief" aria-label="Today" style={{ ['--brief-cols' as string]: stats.length }}>
      <div className="agent-brief-say"><Mark agent={agent} size="lg" /><p>{say}</p></div>
      {stats.slice(0, 3).map(st => (
        <div key={st.label} className="agent-brief-stat">
          <span className="agent-brief-k">{st.label}</span>
          <span className="agent-brief-v"><b className="num">{st.value}</b>{st.unit && <span className="agent-brief-unit">{st.unit}</span>}{st.viz && <span className="agent-brief-viz">{st.viz}</span>}</span>
          {st.sub && <span className={`agent-brief-sub ${st.late ? 'late' : ''}`}>{st.sub}</span>}
        </div>
      ))}
    </section>
  )
}

/**
 * What waits on you, decided on the spot. Each child is a `DecisionRow` (ui/Decisions). The first `limit` show, the rest
 * behind « Show all ». `action` is the one bulk action of the head (e.g. « Approve 6 ready »). Nothing waiting: one line.
 */
export function NeedsYou({ rows, action, limit = 5, empty = 'Nothing needs you right now.', title = 'Needs you' }: {
  rows: ReactNode[]; action?: ReactNode; limit?: number; empty?: ReactNode; title?: ReactNode
}) {
  const [all, setAll] = useState(false)
  const shown = all ? rows : rows.slice(0, limit)
  return (
    <section className="card agent-needs" aria-label="Needs you">
      <header className="agent-needs-head">
        <h2>{title}</h2><span className="num agent-needs-n">{rows.length}</span>
        <span className="spacer" />
        {rows.length > 0 && action}
      </header>
      {rows.length
        ? <ul className="agent-needs-rows">{shown}</ul>
        : <p className="agent-needs-empty">{empty}</p>}
      {rows.length > limit && (
        <button type="button" className="link-btn agent-needs-more" onClick={() => setAll(a => !a)}>
          {all ? 'Show less' : `Show all ${rows.length}`}
        </button>
      )}
    </section>
  )
}
