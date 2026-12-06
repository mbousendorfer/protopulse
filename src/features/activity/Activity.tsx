import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowUpRight, ChevronDown, ChevronRight, Redo2, Undo2 } from 'lucide-react'
import type { AgentId, LogEntry, LogStatus } from '../../app/types'
import { useNow, useStore } from '../../app/store'
import { dayLabel, hhmm, left } from '../../app/time'
import { AGENTS, agentName } from '../../data/agents'
import { Btn, BtnLink, Empty, Filters, Mark, Pill, SectionHead, Select } from '../../ui'
import './activity.css'

const STATUS: Record<LogStatus, { label: string; tone?: 'ok' | 'caution' | 'alert' }> = {
  done: { label: 'Done' }, approved: { label: 'Approved by you', tone: 'ok' }, edited: { label: 'Edited by you' },
  rejected: { label: 'Rejected', tone: 'alert' }, undone: { label: 'Undone', tone: 'caution' }, redone: { label: 'Redone' }, dismissed: { label: 'Dismissed' },
}

type StatusFilter = 'all' | 'undo' | 'alone' | 'you' | 'undone'
const FILTER_LABEL: Record<StatusFilter, string> = { all: 'Everything', undo: 'Can undo', alone: 'Done alone', you: 'Your decisions', undone: 'Undone' }
const FILTERS = Object.keys(FILTER_LABEL) as StatusFilter[]

/** Which state filter an entry falls in. */
export function inFilter(l: LogEntry, f: StatusFilter, now: number) {
  if (f === 'all') return true
  if (f === 'undo') return !!l.undoUntil && l.undoUntil > now && l.status !== 'undone'
  if (f === 'alone') return l.status === 'done' || l.status === 'redone'
  if (f === 'you') return ['approved', 'edited', 'rejected', 'dismissed'].includes(l.status)
  return l.status === 'undone'
}

/** A day shows its latest entries; the rest wait behind “Show N more”, like the Inbox groups. */
export const DAY_CAP = 8
export const visibleRows = <T,>(rows: T[], open: boolean) => (open || rows.length <= DAY_CAP + 2 ? rows : rows.slice(0, DAY_CAP))

/** Who worked in a day's entries, most active first. */
export function whoWorked(rows: LogEntry[]): [LogEntry['agent'], number][] {
  const by = new Map<LogEntry['agent'], number>()
  for (const l of rows) by.set(l.agent, (by.get(l.agent) ?? 0) + 1)
  return [...by].sort((a, b) => b[1] - a[1])
}

/** Agents › Activity: the journal of every agent action (PROMPT §6.8). State filters with counts, the agent in a menu. */
export default function Activity() {
  const { s, d } = useStore()
  const now = useNow(10000)
  const [params, setParams] = useSearchParams()
  const qa = params.get('agent') as AgentId
  const agent: 'all' | AgentId = AGENTS.some(a => a.id === qa) ? qa : 'all'
  const qs = params.get('status') as StatusFilter
  const status: StatusFilter = FILTERS.includes(qs) ? qs : 'all'
  const set = (k: string, v: string) => { const next = new URLSearchParams(params); if (v === 'all') next.delete(k); else next.set(k, v); setParams(next, { replace: true }) }
  const [open, setOpen] = useState<string | null>(null)
  const [full, setFull] = useState<string[]>([])

  const canUndo = (l: LogEntry) => inFilter(l, 'undo', now)
  const mine = s.log.filter(l => agent === 'all' || l.agent === agent)
  const counts = Object.fromEntries(FILTERS.map(f => [f, mine.filter(l => inFilter(l, f, now)).length])) as Record<StatusFilter, number>
  const items = mine.filter(l => inFilter(l, status, now)).sort((a, b) => b.at - a.at)

  const groups = useMemo(() => {
    const m = new Map<string, LogEntry[]>()
    for (const l of items) { const k = dayLabel(l.at, now); m.set(k, [...(m.get(k) ?? []), l]) }
    return [...m.entries()]
  }, [items, now])

  return (
    <div>
      <div className="act-filters">
        <Filters label="Show" value={status} onChange={v => set('status', v)}
          items={FILTERS.filter(f => f === 'all' || f === status || counts[f] > 0).map(f => ({ value: f, label: FILTER_LABEL[f], count: f === 'all' ? undefined : counts[f] }))} />
        <Select label="Agent" align="end" value={agent} onChange={v => set('agent', v)}
          options={[{ value: 'all' as const, label: 'All agents' }, ...AGENTS.map(a => ({ value: a.id, label: <span className="act-agent-opt"><Mark agent={a.id} />{a.name}</span>, hint: a.dept }))]} />
      </div>

      {!items.length && <Empty title="Nothing matches" action={<Btn onClick={() => setParams({}, { replace: true })}>Clear filters</Btn>} />}

      {groups.map(([day, rows]) => (
        <section key={day} className="act-day">
          {/* The day, its count, and who worked that day: each agent's mark with its count. */}
          <SectionHead title={day} count={rows.length}
            action={<span className="act-who">{whoWorked(rows).map(([a, n]) => <span key={a} title={`${agentName(a)}: ${n}`}><Mark agent={a} /><span className="num">{n}</span></span>)}</span>} />
          <ul className="card ledger">
            {visibleRows(rows, full.includes(day)).map(l => {
              const isOpen = open === l.id
              const st = STATUS[l.status]
              return (
                <li key={l.id} className={`${l.status === 'undone' ? 'undone' : ''}`}>
                  <div className="lrow">
                    <span className="mono faint">{hhmm(l.at)}</span>
                    <Mark agent={l.agent} />
                    <button className="ltext" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : l.id)}>
                      {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      <span><b className="lagent" style={{ color: `var(--a-${l.agent}-ink)` }}>{agentName(l.agent)}</b>{l.text}</span>
                    </button>
                    {/* Done is what agents do all day: only what differs (your decisions, undos) gets a status. */}
                    {l.status === 'done' ? <span aria-hidden /> : <Pill tone={st.tone}>{st.label}</Pill>}
                    {/* The reverse action is tertiary: the sentence leads, Undo or Redo follows, Open goes to the object. */}
                    <span className="lact">
                      {canUndo(l) && <Btn size="sm" variant="ghost" onClick={() => d({ type: 'core/undo', id: l.id })}><Undo2 size={14} aria-hidden />Undo · {left(l.undoUntil!, now)}</Btn>}
                      {l.status === 'undone' && <Btn size="sm" variant="ghost" onClick={() => d({ type: 'core/redo', id: l.id })}><Redo2 size={14} aria-hidden />Redo</Btn>}
                      {l.link && <BtnLink size="sm" variant="ghost" className="act-open" to={l.link}><ArrowUpRight size={14} aria-hidden />Open</BtnLink>}
                    </span>
                  </div>
                  {isOpen && (
                    <div className="ldetail">
                      {l.reason && <p><span className="faint">Why:</span> {l.reason}</p>}
                      {l.rule && <p><span className="faint">Playbook rule:</span> {l.rule}</p>}
                      {l.detail && <div className="beforeafter"><div><span className="faint">Before</span><p>{l.detail.before}</p></div><div><span className="faint">After</span><p>{l.detail.after}</p></div></div>}
                      {/* Undo on the row already says it's reversible; only say so when it isn't. */}
                      {!canUndo(l) && l.status !== 'undone' ? <p className="faint">{l.undoUntil ? 'The undo window has closed.' : 'This action can’t be undone.'}</p>
                        : !l.reason && !l.rule && !l.detail && <p className="faint">{canUndo(l) ? `Reversible for ${left(l.undoUntil!, now)}.` : 'You undid this action.'}</p>}
                    </div>
                  )}
                </li>
              )
            })}
            {visibleRows(rows, full.includes(day)).length < rows.length && (
              <li className="act-more"><Btn size="sm" variant="ghost" onClick={() => setFull(f => [...f, day])}>Show {rows.length - DAY_CAP} more</Btn></li>
            )}
          </ul>
        </section>
      ))}
    </div>
  )
}
