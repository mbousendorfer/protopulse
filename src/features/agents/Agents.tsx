import { Fragment, useEffect, useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronDown, MoreHorizontal, Pause, Pencil, Play, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import type { Agent, AgentId } from '../../app/types'
import { useNow, useStore } from '../../app/store'
import { ago, DAY } from '../../app/time'
import { PRESET_LABEL, weeklyLoad } from '../../data/agents'
import { Btn, BtnLink, Empty, Mark, Menu, Meta, Metric, Metrics, PageHead, Pill, SectionHead, Seg, Tabs, type MenuItem } from '../../ui'
import { AutonomyList, AutonomySummary, PRESET_SAYS, presetDelta, presetOf } from './autonomy'
import { profileTab, proposalsFor, rulesFor } from './rules'
import { Bars } from '../../ui/charts'
import { Requests } from './AgentDecisions'
import { autonomyRequests, pausedLabel, ruleProposals, spread, trustOf } from './needs'
import './agents.css'
import { registry } from '../../app/agents-registry'

/* ---------- Agents: Team · Shared rules · Escalation · Activity ---------- */
type Section = 'team' | 'rules' | 'escalation' | 'activity'
const SECTION_PATH: Record<Section, string> = { team: '/agents', rules: '/agents/rules', escalation: '/agents/escalation', activity: '/agents/activity' }

export function AgentsLayout() {
  const { s } = useStore()
  const nav = useNavigate()
  const seg = useLocation().pathname.split('/')[2]
  const section: Section = seg === 'rules' || seg === 'escalation' || seg === 'activity' ? seg : 'team'
  // A count on a tab means "needs you": autonomy requests on Team, rule proposals on Shared rules.
  const requests = autonomyRequests(s.handoffs).length
  const proposals = ruleProposals(s.handoffs).length
  // At 375 the tab strip scrolls: bring the current tab into view.
  useEffect(() => {
    const t = document.querySelector<HTMLElement>('.ag-layout .tab.active'), strip = t?.parentElement
    if (!t || !strip) return
    const tr = t.getBoundingClientRect(), sr = strip.getBoundingClientRect()
    strip.scrollLeft += tr.right > sr.right ? tr.right - sr.right : tr.left < sr.left ? tr.left - sr.left : 0
  }, [section])
  return (
    <div className="page ag-layout">
      <PageHead title="Agents" />
      <Tabs value={section} onChange={v => nav(SECTION_PATH[v])} items={[
        { value: 'team', label: 'Team', count: requests || undefined },
        { value: 'rules', label: 'Shared rules', count: proposals || undefined },
        { value: 'escalation', label: 'Escalation' },
        { value: 'activity', label: 'Activity' },
      ]} />
      <Outlet />
    </div>
  )
}

/** The roster, with the autonomy requests above it. What waits in each department badges its own rail entry. */
export function Team() {
  const { s } = useStore()
  return (
    <div className="stack lg">
      <Requests />
      {/* One card per agent (matrix §15): who, on shift or not, what now, how free, how trusted. */}
      <ul className="team-grid" aria-label="Your team">
        {s.agents.map(a => <AgentCard key={a.id} a={a} asks={autonomyRequests(s.handoffs, a.id).length} />)}
      </ul>
    </div>
  )
}

function AgentCard({ a, asks }: { a: Agent; asks: number }) {
  const nav = useNavigate()
  const preset = presetOf(a)
  const load = weeklyLoad(a.actions, x => x.autonomy)
  const trust = trustOf(a)
  const pause = usePauseItems(a)
  const on = a.status === 'on'
  // The pill is the way to the request it announces, right above the grid (the featured card first).
  const toRequest = () => {
    const el = document.querySelector<HTMLElement>(`[data-req="${a.id}"]`)
    el?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    el?.focus({ preventScroll: true })
  }
  return (
    <li className={`card agent-card ${on ? '' : 'paused'}`}>
      <div className="agent-card-head">
        <Mark agent={a.id} size="md" state={on ? 'on' : 'paused'} />
        <div className="grow">
          <Link to={`/agents/${a.id}`} className="agent-link">{a.name}</Link>
          <span className="team-sub">{a.dept}</span>
        </div>
        <Menu align="end" trigger={<Btn size="sm" variant="ghost" icon aria-label={`${a.name}: more`}><MoreHorizontal size={16} /></Btn>} items={[
          { label: 'See track record', onSelect: () => nav(`/agents/${a.id}?tab=record`) },
          'sep',
          ...pause,
        ]} />
      </div>
      <div className="agent-card-state">
        {on ? <Pill tone="ok" dot>On shift</Pill> : <Pill tone="caution" dot>{pausedLabel(a)}</Pill>}
        {asks > 0 && <button type="button" className="ag-ask" onClick={toRequest} aria-label={`${a.name} asks for more autonomy: go to the request`}><Pill tone="caution">Asks for more autonomy</Pill></button>}
      </div>
      <p className="agent-now">{on ? a.now : 'Nothing new starts until you resume.'}</p>
      <dl className="metrics agent-facts">
        <Metric label={<span title={PRESET_SAYS[preset]}>Autonomy</span>} value={load.act.toLocaleString('en-GB')} note={`of ${(load.act + load.draft + load.suggest).toLocaleString('en-GB')} ${a.unit} a week alone`} />
        <Metric label="Reliability · 30 days" value={a.record.handled ? `${a.record.approvedUnchanged}%` : '–'} note={a.record.handled ? 'approved unchanged' : trust.head} />
      </dl>
    </li>
  )
}

/* ---------- Profile ---------- */
/** Core tabs, plus the ones an agent adds from its registry module (`profileTabs`). */
type Tab = string

const HISTORY: Record<AgentId, { at: number; text: string; kind: 'up' | 'down' | 'declined' }[]> = {
  nova: [
    { at: Date.UTC(2025, 10, 12), text: 'Shipping refunds up to €15 moved to Act (trial week, then kept)', kind: 'up' },
    { at: Date.UTC(2025, 10, 5), text: 'Asked to answer reviews alone. You said not yet.', kind: 'declined' },
    { at: Date.UTC(2025, 9, 29), text: 'Product and shipping questions moved to Act', kind: 'up' },
  ],
  atlas: [
    { at: Date.UTC(2025, 10, 14), text: 'Slot moves moved to Act', kind: 'up' },
    { at: Date.UTC(2025, 10, 7), text: 'Recycling went back to Draft after a post you undid', kind: 'down' },
  ],
  iris: [{ at: Date.UTC(2025, 9, 30), text: 'Anomaly alerts moved to Act', kind: 'up' }],
  echo: [{ at: Date.UTC(2025, 10, 3), text: 'Mention filing moved to Act', kind: 'up' }],
  sage: [],
  juno: [{ at: Date.UTC(2025, 10, 10), text: 'Caption fixes moved to Act', kind: 'up' }],
}

export function AgentProfile() {
  const { id } = useParams()
  const { s, d } = useStore()
  const a = s.agents.find(x => x.id === id)
  const [params] = useSearchParams()
  const [tab, setTab] = useState<Tab>(profileTab(params.get('tab')))
  // Same component for every agent: going from Echo's Alerts to Nova must not keep Echo's tab.
  // A link to another tab of the same agent (a Desk card to ?tab=record) moves the tab too.
  useEffect(() => { setTab(profileTab(params.get('tab'))) }, [id, params.get('tab')]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!a) return <div className="page"><Empty title="This agent doesn’t exist" action={<BtnLink to="/agents">Back to the team</BtnLink>} /></div>
  if (tab === 'rules') return <Navigate to={`/agents/rules?agent=${a.id}`} replace />
  const requests = autonomyRequests(s.handoffs, a.id).length
  const extra = registry().find(m => m.id === a.id)?.profileTabs ?? []

  return (
    <div className="page">
      {/* An object page (matrix §2): back to the team, the agent's mark (its signature plays once), one status, Pause where the card has it. */}
      <PageHead title={a.name} back={{ to: '/agents', label: 'Team' }} lead={<Mark agent={a.id} size="lg" signature />}
        meta={[a.dept]} lede={a.status === 'on' ? `${a.role} On shift: ${a.shift}.` : a.role}
        status={a.status === 'on' ? <Pill tone="ok" dot>Active</Pill> : <Pill tone="caution" dot>{pausedLabel(a)}</Pill>}>
        {a.status === 'on' ? <PauseMenu a={a} /> : <Btn variant="primary" onClick={() => d({ type: 'core/agentStatus', agent: a.id, status: 'on' })}><Play size={14} />Resume</Btn>}
      </PageHead>

      <Tabs value={tab} onChange={setTab} items={[
        { value: 'how', label: 'How it works', count: requests || undefined },
        { value: 'record', label: 'Track record' },
        ...extra.map(t => ({ value: t.id, label: t.label, count: t.count?.(s) })),
      ]} />

      {tab === 'how' && <HowItWorks agent={a} />}
      {extra.map(t => tab === t.id && <Fragment key={t.id}>{t.render()}</Fragment>)}
      {tab === 'record' && <Record agent={a} />}
    </div>
  )
}

/** Everything that decides what the agent does alone: its requests, its autonomy (and how it moved), its limits, the rules it follows. */
function HowItWorks({ agent: a }: { agent: Agent }) {
  const { s, d } = useStore()
  const preset = presetOf(a)
  const mine = rulesFor(s.playbook.rules, a.id)
  const proposals = proposalsFor(s.handoffs, a.id).length
  return (
    <div className="stack lg">
      <Requests agent={a.id} />
      <section className="card pad-lg aset" aria-labelledby="ag-autonomy">
        {/* The preset leads: it moves every action below at once. The rows are the fine tuning. */}
        <SectionHead id="ag-autonomy" title="Autonomy" />
        <div className="ag-preset">
          <Seg name="preset" label="Autonomy preset" value={preset} onChange={p => { if (p === 'custom') return; d({ type: 'core/do', agent: a.id, do: { type: 'core/preset', agent: a.id, preset: p }, undo: a.actions.map(x => ({ type: 'core/autonomy', agent: a.id, action: x.id, level: x.autonomy })), text: `${a.name} is now ${PRESET_LABEL[p]}. ${presetDelta(a, p)}`, link: `/agents/${a.id}` }) }}
            options={[{ value: 'cautious', label: 'Cautious' }, { value: 'balanced', label: 'Balanced' }, { value: 'autonomous', label: 'Autonomous' }, { value: 'custom', label: 'Custom', disabled: preset !== 'custom' }]} />
          <div>
            <p className="preset-says">{PRESET_SAYS[preset]}</p>
            <AutonomySummary agent={a} />
          </div>
        </div>
        <AutonomyList key={a.id} agent={a} onChange={(x, level) => d({ type: 'core/autonomy', agent: a.id, action: x.id, level })} />
        <History agent={a} />
      </section>
      {/* The limits around that autonomy: what it never crosses, what it always hands over. */}
      <div className="how-grid">
        <Guardrails agent={a} />
        <Escalation agent={a} />
      </div>
      <section className="card pad" aria-labelledby="ag-play">
        <SectionHead id="ag-play" title="Playbook" action={<BtnLink to={`/agents/rules?agent=${a.id}`} size="sm" variant="ghost">Open in Shared rules</BtnLink>} />
        <Meta items={[
          `${mine.rules.length} rule${mine.rules.length === 1 ? '' : 's'}`,
          `${mine.facts.length} fact${mine.facts.length === 1 ? '' : 's'}`,
          'plus the voice and words every agent shares',
          proposals > 0 && <Link to={`/agents/rules?agent=${a.id}`}>{proposals} proposed rule{proposals > 1 ? 's' : ''} need{proposals > 1 ? '' : 's'} you</Link>,
        ]} />
      </section>
    </div>
  )
}

/** How the agent's autonomy moved: folded under the control it explains. */
function History({ agent }: { agent: Agent }) {
  const { s } = useStore()
  const now = useNow()
  const [open, setOpen] = useState(false)
  const fromLog = s.log.filter(l => l.agent === agent.id && /moved .* to |trial for a week|Autonomy request|wants to/i.test(l.text)).slice(0, 5)
  const hist = HISTORY[agent.id]
  const n = fromLog.length + hist.length
  return (
    <div className="ag-history">
      <Btn size="sm" variant="ghost" aria-expanded={open} aria-controls={`ag-hist-${agent.id}`} onClick={() => setOpen(!open)}>
        <ChevronDown size={14} className="ag-chev" aria-hidden />Autonomy history{n > 0 && <span className="num">· {n}</span>}
      </Btn>
      <ul className="rows hist" id={`ag-hist-${agent.id}`} hidden={!open}>
        {fromLog.map(l => <li key={l.id}><ShieldCheck size={14} /><span>{l.text}</span><span className="mono faint">{ago(l.at, now)}</span></li>)}
        {hist.map(h => (
          <li key={h.text}><ShieldCheck size={14} className={h.kind} /><span>{h.text}</span><span className="mono faint">{new Date(h.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span></li>
        ))}
        {!n && <li><Empty inline title="No change yet." body={`${agent.name} will ask when its approval rate earns it.`} /></li>}
      </ul>
    </div>
  )
}

function Guardrails({ agent }: { agent: Agent }) {
  const { d } = useStore()
  const [editing, setEditing] = useState<string | null>(null)
  const [v, setV] = useState('')
  const [adding, setAdding] = useState(false)
  const [label, setLabel] = useState('')
  const [value, setValue] = useState('')
  return (
    <section className="card pad" aria-labelledby={`ag-guard-${agent.id}`}>
      <SectionHead id={`ag-guard-${agent.id}`} title="Guardrails" count={agent.guardrails.length}
        action={!adding && <Btn size="sm" variant="ghost" onClick={() => setAdding(true)}><Plus size={14} />Add a guardrail</Btn>} />
      <p className="ag-sub">Limits {agent.name} never crosses, whatever its autonomy.</p>
      {adding && (
        <form className="ag-add" onSubmit={e => { e.preventDefault(); if (!label.trim() || !value.trim()) return; d({ type: 'core/guardrailAdd', agent: agent.id, label: label.trim(), value: value.trim() }); setAdding(false); setLabel(''); setValue('') }}>
          <input className="input" autoFocus placeholder="What it limits (e.g. Replies per hour)" value={label} onChange={e => setLabel(e.target.value)} aria-label="Guardrail" />
          <input className="input" placeholder="The limit (e.g. 30 max)" value={value} onChange={e => setValue(e.target.value)} aria-label="Limit" />
          <span className="row tight"><Btn size="sm" variant="ghost" onClick={() => setAdding(false)}>Cancel</Btn><Btn type="submit" size="sm" variant="primary" disabled={!label.trim() || !value.trim()}>Add</Btn></span>
        </form>
      )}
      <ul className="rows">
        {agent.guardrails.map(g => (
          <li key={g.id} className="guard">
            <span className="muted">{g.label}</span>
            {editing === g.id ? (
              <form className="row nowrap" onSubmit={e => { e.preventDefault(); if (!v.trim()) return; d({ type: 'core/guardrail', agent: agent.id, id: g.id, value: v.trim() }); setEditing(null) }}>
                <input className="input" autoFocus value={v} onChange={e => setV(e.target.value)} aria-label={g.label} />
                <Btn size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn><Btn type="submit" size="sm" variant="primary" disabled={!v.trim()}>Save</Btn>
              </form>
            ) : (
              <>
                <b>{g.value}</b>
                <Btn size="xs" variant="ghost" onClick={() => { setEditing(g.id); setV(g.value) }} aria-label={`Edit ${g.label}`}><Pencil size={12} />Edit</Btn>
                <Btn size="xs" variant="ghost" icon title="Remove" onClick={() => d({ type: 'core/do', agent: agent.id, do: { type: 'core/guardrailDelete', agent: agent.id, id: g.id }, undo: [{ type: 'core/guardrailAdd', agent: agent.id, label: g.label, value: g.value }], text: `Removed the guardrail “${g.label}: ${g.value}”`, link: `/agents/${agent.id}` })} aria-label={`Remove ${g.label}`}><Trash2 size={12} /></Btn>
              </>
            )}
          </li>
        ))}
        {!agent.guardrails.length && <li><Empty inline title="No guardrail yet." body={`${agent.name} stays within its autonomy and escalation.`} /></li>}
      </ul>
    </section>
  )
}

/** Read-only here: escalation is edited in Agents › Escalation, one place for every agent. */
function Escalation({ agent }: { agent: Agent }) {
  const { s } = useStore()
  const rules = s.playbook.escalate.filter(e => e.agents.includes(agent.id))
  return (
    <section className="card pad" aria-labelledby={`ag-esc-${agent.id}`}>
      <SectionHead id={`ag-esc-${agent.id}`} title="Escalation" count={rules.length}
        action={<BtnLink to={`/agents/escalation?agent=${agent.id}`} size="sm" variant="ghost" aria-label={`Edit ${agent.name}’s escalation in Agents › Escalation`}>Edit in Escalation</BtnLink>} />
      <p className="ag-sub">What {agent.name} always hands to a person.</p>
      <ul className="rows">
        {rules.map(e => (
          <li key={e.id} className="guard">
            <span className="grow">{e.label}</span>
            <span className="muted">{!e.on ? 'Off' : e.to === 'claire' ? 'Goes to Claire' : 'Goes to you'}</span>
          </li>
        ))}
        {!rules.length && <li><Empty inline title="No escalation rule yet." body={`${agent.name} decides within its autonomy and guardrails.`} /></li>}
      </ul>
    </section>
  )
}

const RAISED = 'color-mix(in srgb, var(--ink-3) 55%, transparent)'

/** How far the agent is trusted: the last 30 days, its totals as the chart's key, what it did lately. */
function Record({ agent }: { agent: Agent }) {
  const { s } = useStore()
  const now = useNow(60_000)
  // Dated ticks every 5 days, ending today: a bare “25” didn't say whether it was a date or days ago.
  const n = agent.record.series.length
  const days = agent.record.series.map((_, i) => ((n - 1 - i) % 5 === 0 ? (i === n - 1 ? 'Today' : new Date(now - (n - 1 - i) * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })) : ''))
  const items = s.log.filter(l => l.agent === agent.id).slice(0, 10)
  const r = agent.record
  const raised = spread(r.escalated, r.series), undone = spread(r.undone, r.series)
  return (
    <div className="stack lg">
      {/* One chart, its totals as the key (named metrics, each with its swatch): alone, raised, undone. */}
      <section className="card pad record-chart" style={{ ['--ag-c' as string]: `var(--a-${agent.id})` }} aria-labelledby="ag-days">
        <SectionHead id="ag-days" title="Day by day" count="last 30 days" />
        <Bars data={r.series} labels={days} label={`${agent.name}: actions handled alone, raised to you and undone, per day`} h={160} color={`var(--a-${agent.id})`}
          stack={[{ name: 'Raised to you', data: raised, color: RAISED }, { name: 'Undone by you', data: undone, color: 'var(--caution)' }]} />
        <Metrics items={[
          { label: <><i className="ag-sw alone" aria-hidden />Handled alone</>, value: r.handled.toLocaleString('en-GB') },
          { label: <><i className="ag-sw raised" aria-hidden />Raised to you</>, value: r.escalated },
          { label: <><i className="ag-sw undone" aria-hidden />Undone by you</>, value: r.undone },
          { label: 'Approved unchanged', value: r.handled ? `${r.approvedUnchanged}%` : '–' },
        ]} />
      </section>
      <section className="card pad" aria-labelledby="ag-last">
        <SectionHead id="ag-last" title="Last actions" count={items.length || undefined} action={<BtnLink to={`/agents/activity?agent=${agent.id}`} size="sm" variant="ghost">Full journal</BtnLink>} />
        <p className="ov-now">{agent.status === 'on' ? `Now: ${agent.now}` : `${pausedLabel(agent)}. Nothing new starts until you resume.`}</p>
        <ul className="rows hist">
          {!items.length && <li><Empty inline title="No activity yet." /></li>}
          {items.map(l => <li key={l.id}><span className={l.status === 'undone' ? 'struck' : undefined}>{l.text}{l.reason && <span className="faint"> · {l.reason}</span>}</span>{l.status === 'undone' && <Pill tone="caution">Undone</Pill>}<span className="mono faint">{ago(l.at, now)}</span></li>)}
        </ul>
      </section>
    </div>
  )
}

/** Same pause choices on the team list and the profile. A paused agent has one: Resume. */
function usePauseItems(a: Agent): MenuItem[] {
  const { d } = useStore()
  if (a.status !== 'on') return [{ label: 'Resume', icon: <Play size={14} />, onSelect: () => d({ type: 'core/agentStatus', agent: a.id, status: 'on' }) }]
  const pause = (until?: string) => d({ type: 'core/agentStatus', agent: a.id, status: 'paused', until })
  return [
    { heading: 'Pause' },
    { label: 'For 1 hour', onSelect: () => pause('in 1 hour') },
    { label: 'Until tomorrow 08:00', onSelect: () => pause('tomorrow 08:00') },
    { label: 'Until Monday', onSelect: () => pause('Monday') },
    { label: 'Until I resume', onSelect: () => pause() },
  ]
}

function PauseMenu({ a }: { a: Agent }) {
  const items = usePauseItems(a)
  return <Menu align="end" trigger={<Btn><Pause size={14} />Pause<ChevronDown size={12} /></Btn>} items={items} />
}
