import { useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Focus as FocusIcon, Sunrise, Undo2 } from 'lucide-react'
import type { AgentId } from '../../app/types'
import { groupOf } from '../../app/reducer'
import { useNow, useStore } from '../../app/store'
import { ago, hhmm, left, MIN } from '../../app/time'
import { Btn, BtnLink, Delta, Filters, Mark, Metrics, PageHead, SectionHead } from '../../ui'
import { MoreInfo } from '../../ui/More'
import { BriefScene } from '../../ui/Illustrations'
import { change, fmt, kpi } from '../insights/metrics'
import { shareOfVoice, sovTrend, visibleMentions } from '../listening/model'

type S = ReturnType<typeof useStore>['s']

/** What each agent did since the brief: one line each, in the « More info » panel of the Desk header. */
export const AGENT_LINE: Record<AgentId, (s: S) => string> = {
  nova: s => `${(s.phase === 'day1' ? 0 : 142) + s.log.filter(l => l.agent === 'nova' && l.at > s.brief.since && l.status === 'done').length} conversations handled alone`,
  atlas: s => s.handoffs.some(h => h.id === 'h-plan') ? 'Next week’s plan is ready for you' : s.phase === 'day1' ? `${s.publishing.ideas.filter(i => i.status === 'new' || i.status === 'ready').length} post ideas in Publishing` : 'Next week is planned and scheduled',
  iris: s => { const n = s.handoffs.filter(h => h.agent === 'iris' && h.kind === 'alert' && !h.lane).length; return `${n || 'No'} ${n === 1 ? 'anomaly' : 'anomalies'}${s.phase === 'day1' ? '' : ' · weekly report written'}` },
  echo: s => { const n = s.handoffs.filter(h => h.topic === 'Competitor' && !h.lane).length; const m = visibleMentions(s).filter(x => x.at > s.brief.since).length; return `${n || 'No'} competitor ${n === 1 ? 'move' : 'moves'}${s.phase === 'day1' ? '' : ` · ${m} new mention${m === 1 ? '' : 's'}`}` },
  sage: s => (s.phase === 'day1' ? 'Pillars and cadence proposed' : 'Trail Week is at 128% of its trajectory'),
  juno: s => (s.phase === 'day1' ? 'Watching your YouTube channel for the next video' : s.handoffs.some(h => h.agent === 'juno' && !h.lane) ? 'New clips are ready for you' : 'No new video since yesterday'),
}

/** What needs you on the Desk, for one agent or all. */
export const needCount = (s: S, agent?: AgentId) => s.handoffs.filter(h => !h.lane && groupOf(h) === 'need' && (!agent || h.agent === agent)).length

/**
 * The Desk's page header (matrix §2): hello and the moment's scene, one line of named facts (each a link), Focus on
 * the right. The agents' night in detail (each one's line, the 24 h Shift board, the latest actions with Undo) is the
 * last link of the line. Day 1 and Day 30 differ only by their facts.
 */
function DeskHead({ title, facts, panel, line }: { title: string; facts: ReactNode[]; panel: { label: string; title: string }; line: (id: AgentId) => string }) {
  const { s } = useStore()
  const nav = useNavigate()
  const now = useNow()
  const need = needCount(s)
  return (
    <PageHead title={title} lead={<span className="desk-scene"><BriefScene hour={new Date(now).getHours()} /></span>}
      meta={[...facts, <MoreInfo key="panel" label={panel.label} title={panel.title}><AgentsPanel line={line} /></MoreInfo>]}>
      <Btn onClick={() => nav('/focus')} disabled={!need} kbd="F" title={need ? 'Process Needs you one at a time, full screen' : 'Nothing needs you'}><FocusIcon size={14} aria-hidden />Focus</Btn>
    </PageHead>
  )
}

/** Day 1, until the first brief is written: who started and when the brief lands. */
export function WelcomeHead({ started, briefAt, first, line }: { started: number; briefAt: number; first?: string; line: (id: AgentId) => string }) {
  return <DeskHead title={`Welcome aboard${first ? `, ${first}` : ''}.`} line={line}
    facts={[`Team started at ${hhmm(started)}`, <span key="brief" className="desk-fact"><Sunrise size={14} aria-hidden />First morning brief tomorrow at {hhmm(briefAt)}</span>]}
    panel={{ label: 'What they did', title: `Your agents since ${hhmm(started)}` }} />
}

/**
 * Day 30: the morning brief, always above the Desk. The numbers that matter stay in sight and each does something:
 * Need you and Urgent filter the list, Handled alone and the facts open their module, and « For you » breaks Need you
 * down by agent (a click filters the list by that agent, a second click shows all agents again).
 */
export function Brief({ agent, urgentOnly, onNeed, onUrgent, onAgent }: {
  agent: 'all' | AgentId
  urgentOnly: boolean
  onNeed: () => void
  onUrgent: () => void
  onAgent: (a: 'all' | AgentId) => void
}) {
  const { s } = useStore()
  const since = s.brief.since
  const handled = (s.phase === 'day1' ? 0 : 214) + s.log.filter(l => l.at > since && l.status === 'done').length
  const need = needCount(s)
  const urgent = s.handoffs.filter(h => !h.lane && groupOf(h) === 'need' && h.urgency === 'urgent').length
  const hour = new Date(useNow()).getHours()
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  // Iris's reach and Echo's share of voice: the facts the Insights and Listening bands lead with.
  const reach = kpi('reach'), dReach = change(reach)
  const trend = sovTrend(s).fernway, dSov = trend[trend.length - 1] - trend[0]
  return (<>
    <DeskHead title={`${hello}, Sam.`} line={id => AGENT_LINE[id](s)} facts={[`Since ${hhmm(since)} yesterday`]}
      panel={{ label: 'Latest actions · Undo', title: `What your agents did since ${hhmm(since)} yesterday` }} />
    <section className="card desk-band" aria-label="Your morning in numbers">
      <Metrics size="lg" items={[
        { label: 'Need you', value: <button type="button" className="desk-stat" aria-label={`Need you: ${need}. Show everything that needs you`} onClick={onNeed} title="Show everything that needs you">{need || 'None'}</button> },
        ...(urgent > 0 ? [{ label: 'Urgent', value: <button type="button" className="desk-stat alert" aria-label={`Urgent: ${urgent}. Show only what is urgent`} aria-pressed={urgentOnly} onClick={onUrgent} title="Show only what is urgent">{urgent}</button> }] : []),
        { label: 'Handled alone', value: <Link className="desk-stat" to="/agents/activity">{handled}</Link> },
        { label: <span className="desk-for-agent"><Mark agent="iris" />Reach · 7 days</span>, value: <Link className="desk-stat" to="/insights">{fmt.k(reach.value)}</Link>, delta: <Delta v={fmt.signed(dReach)} down={dReach < 0} /> },
        { label: <span className="desk-for-agent"><Mark agent="echo" />Share of voice</span>, value: <Link className="desk-stat" to="/listening">{shareOfVoice(s).fernway}%</Link>, delta: <Delta v={`${dSov > 0 ? '+' : ''}${dSov} pts`} down={dSov < 0} /> },
      ]} />
      <div className="desk-for">
        <span className="desk-for-k">For you</span>
        <Filters label="Need you, by agent" value={agent} onChange={a => onAgent(a === agent ? 'all' : a)}
          items={s.agents.map(a => ({ value: a.id, label: <span className="desk-for-agent" title={a.status === 'on' ? AGENT_LINE[a.id](s) : 'Paused'}><Mark agent={a.id} state={a.status === 'on' ? 'on' : 'paused'} />{a.name}{a.status !== 'on' && <span className="faint">Paused</span>}</span>, count: a.status === 'on' ? needCount(s, a.id) : undefined }))} />
      </div>
    </section>
  </>)
}

function AgentsPanel({ line }: { line: (id: AgentId) => string }) {
  const { s } = useStore()
  return (
    <div className="stack lg">
      <ul className="team" aria-label="Your team">
        {s.agents.map(a => (
          <li key={a.id}>
            <Link to={`/agents/${a.id}`}>
              <Mark agent={a.id} state={a.status === 'on' ? 'on' : 'paused'} />
              <span><b>{a.name}</b><br /><span className="muted now">{a.status === 'on' ? line(a.id) : 'Paused'}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      <ShiftBoard />
      <LiveFeed />
    </div>
  )
}

/* ---------- Shift board: 24 h of agent signals ---------- */
function ShiftBoard() {
  const { s } = useStore()
  const nav = useNavigate()
  const now = useNow(30000)
  const from = now - 24 * 60 * MIN
  const W = 460, rowH = 22, padL = 64
  const x = (t: number) => padL + ((t - from) / (now - from)) * (W - padL - 16)
  const rows = s.agents
  const hours = [0, 6, 12, 18, 24].map(i => from + i * 60 * MIN)
  const [hover, setHover] = useState<string | null>(null)
  const counts = useMemo(() => Object.fromEntries(rows.map(a => [a.id, s.log.filter(l => l.agent === a.id && l.at >= from).length])), [s.log, rows, from])

  return (
    <section className="shift" aria-label="Shift board, last 24 hours">
      <SectionHead as="h3" title={<>Shift board <span className="faint">· last 24 h</span></>} />
      <span className="legend m-0">
        <span><i className="legend-tick" />Acted alone</span>
        <span><i className="legend-dot" />Raised to you</span>
      </span>
      <svg viewBox={`0 0 ${W} ${rows.length * rowH + 22}`} width="100%" role="img" aria-label="Agent activity over the last 24 hours">
        {rows.map((a, i) => {
          const y = i * rowH + 11
          return (
            <g key={a.id}>
              <text x={0} y={y + 4} fontSize="12" fill={`var(--a-${a.id}-ink)`} fontWeight="600" fontFamily="var(--font)">{a.name}</text>
              <text x={padL - 10} y={y + 4} fontSize="10" fill="var(--ink-3)" fontFamily="var(--mono)" textAnchor="end">{counts[a.id]}</text>
              <line x1={padL} x2={W - 16} y1={y} y2={y} stroke="var(--line)" />
              {s.log.filter(l => l.agent === a.id && l.at >= from && l.at <= now).map(l => (
                <line className="pointer" key={l.id} x1={x(l.at)} x2={x(l.at)} y1={y - 6} y2={y + 6} stroke={hover === l.id ? 'var(--ink)' : l.status === 'undone' ? 'var(--ink-off)' : `var(--a-${a.id})`} strokeWidth={3} strokeLinecap="round"
                  onMouseEnter={() => setHover(l.id)} onMouseLeave={() => setHover(null)} onClick={() => nav('/agents/activity')}>
                  <title>{`${hhmm(l.at)} · ${l.text}`}</title>
                </line>
              ))}
              {s.handoffs.filter(h => h.agent === a.id && h.at >= from).map(h => (
                <circle key={h.id} cx={x(h.at)} cy={y} r={4} fill={h.urgency === 'urgent' ? 'var(--alert)' : h.urgency === 'today' ? 'var(--caution)' : 'var(--ink-3)'} stroke="var(--panel)" strokeWidth={2}>
                  <title>{`${hhmm(h.at)} · raised: ${h.title}`}</title>
                </circle>
              ))}
            </g>
          )
        })}
        <line x1={x(now)} x2={x(now)} y1={0} y2={rows.length * rowH} stroke="var(--signal)" />
        {hours.map((t, i) => <text key={i} x={x(t)} y={rows.length * rowH + 16} fontSize="10" fill="var(--ink-3)" fontFamily="var(--mono)" textAnchor={i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}>{i === 4 ? 'now' : hhmm(t)}</text>)}
      </svg>
    </section>
  )
}

/* ---------- The last actions, with Undo ---------- */
function LiveFeed() {
  const { s, d } = useStore()
  const now = useNow(10000)
  const items = s.log.slice(0, 9)
  return (
    <section aria-label="Latest actions">
      <SectionHead as="h3" title="Latest actions" action={<BtnLink size="sm" variant="ghost" to="/agents/activity">See all activity</BtnLink>} />
      <ul className="feed">
        {items.map(l => {
          const canUndo = l.undoUntil && l.undoUntil > now && l.status !== 'undone'
          return (
            <li key={l.id} className={l.status === 'undone' ? 'undone' : ''}>
              <Mark agent={l.agent} />
              <div>
                <p title={l.text}>{l.text}</p>
                <span className="mono faint">{ago(l.at, now)}{l.status === 'undone' ? ' · undone' : ''}</span>
              </div>
              {/* The same tertiary Undo as Activity (matrix §7): the verb and the time left. */}
              {canUndo && <Btn size="sm" variant="ghost" aria-label={`Undo: ${l.text}`} onClick={() => d({ type: 'core/undo', id: l.id })}><Undo2 size={14} aria-hidden />Undo · {left(l.undoUntil!, now)}</Btn>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
