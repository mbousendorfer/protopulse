import { useMemo, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpDown, ArrowUpRight, CalendarClock, Check, ChevronDown, Clock, Download, Eye, Heart, MessageCircle, MousePointerClick, Pause, Play, RotateCcw, Send, Settings2, Smile, Timer, Trash2, Users } from 'lucide-react'
import { BulkBar, SelectAll, SelectBox, useSelection } from '../../ui/Selection'
import { downloadFile, toCSV } from './alerts'
import { gist } from '../../ui/gist'
import { useNow, useStore } from '../../app/store'
import { ago, dayLabel, hhmm, DAY } from '../../app/time'
import { NETWORK_LABEL } from '../../data/agents'
import {
  DAILY_REACH, HEAT_COLS, HEAT_ROWS, NETWORKS_SOCIAL, NET_SHARE, PILLAR_PERF, TIKTOK_VIEWS, dayLabels,
  type Cited, type Kpi, type NetFilter, type Report,
} from '../../data/insights'
import { Btn, Confidence, Empty, Filters, Mark, Menu, Net, PageHead, Pill, Tabs, Tip } from '../../ui'
import { AgentBrief, NeedCard, NeedsStack } from '../../ui/AgentPage'
import { DecisionRow, useHandoffTray } from '../../ui/Decisions'
import { PreviewBlock } from '../desk/parts'
import type { AgentId, Handoff } from '../../app/types'
import { PERF_POSTS as POSTS, type PostRow } from '../../data/publishing'
// One post, one sheet: Explore opens the same post sheet as Publishing (UI refactor 30/11).
import { PostPreview, useOpenPost } from '../publishing/Bulk'
import { actionOf } from '../../app/core'
import { nextRun } from './reports'
import type { Schedule } from './slice'
import '../listening/list.css'
import { Why } from '../../ui/More'
import { HBars, Heatmap, LineChart, Spark } from '../../ui/charts'
import { bestTime, calendarRange, heat, rangeKpis, reachSeries, type Range } from './metrics'
import { anomalyList, boostBudget } from './slice'
import { InlineConfirm } from '../../ui/Feedback'
import { insightsNeeds } from './needs'
import type { Anomaly } from '../../data/insights'
import { reportList } from './reports'
import { roiByNetwork, roiTotals } from './roi'
import type { State } from '../../app/state'
import Roi, { DataBar } from './RoiTab'
import { benchmarkRows } from './benchmark'
import AudienceTab from './AudienceTab'
import { ReportOut, ReportTitle, ScheduleMenu, SaveTemplate, SectionTools, StudioAsk, StudioEdit } from './StudioPanels'
import { sectionRecipe } from './studio'
import { teamRows } from './team'
import type { Recipe } from '../../data/insights'
import './insights.css'

type Tab = 'reports' | 'explore' | 'audience' | 'roi'

export default function InsightsPage() {
  const loc = useLocation()
  const nav = useNavigate()
  const seg = loc.pathname.split('/')[2] ?? ''
  const tab: Tab = seg === 'explore' ? 'explore' : seg === 'roi' ? 'roi' : seg === 'audience' ? 'audience' : 'reports'
  // An opened report is the item's own view: the brief and the queue stay on the landing tabs.
  const opened = seg === 'reports' && !!loc.pathname.split('/')[3]

  return (
    <div className="page insights">
      <PageHead agent="iris" title="Insights">
        <Menu align="end" trigger={<Btn variant="ghost"><Settings2 size={14} />Settings<ChevronDown size={12} /></Btn>} items={[
          { label: 'Alert rules', onSelect: () => nav('/agents/iris?tab=alerts') },
          { label: 'Closed anomalies', onSelect: () => nav('/insights?show=closed') },
        ]} />
      </PageHead>
      {!opened && <><IrisBrief /><IrisNeeds /></>}
      <Tabs value={tab} onChange={v => nav(v === 'reports' ? '/insights' : `/insights/${v}`)} items={[
        { value: 'reports', label: 'Reports' },
        { value: 'explore', label: 'Explore' },
        { value: 'audience', label: 'Audience' },
        { value: 'roi', label: 'ROI' },
      ]} />
      <Routes>
        <Route index element={<Reports />} />
        <Route path="reports" element={<Reports />} />
        <Route path="reports/:id" element={<ReportView />} />
        <Route path="explore" element={<Explore />} />
        <Route path="audience" element={<AudienceTab />} />
        <Route path="roi" element={<Roi />} />
        <Route path="anomalies" element={<Navigate to="/insights?show=closed" replace />} />
        <Route path="*" element={<Reports />} />
      </Routes>
    </div>
  )
}

/* ---------- Sourced numbers ---------- */
export function CitedText({ parts }: { parts: Cited[] }) {
  return <>{parts.map((p, i) => typeof p === 'string' ? <span key={i}>{p}</span> : (
    <Tip key={i} label={<><b>Source</b><br />{p.source}</>}><span className="cite" tabIndex={0}>{p.n}</span></Tip>
  ))}</>
}

/* ---------- Insights landing: the week, what Iris needs, then the reports (matrix §15) ---------- */
const KIND_LABEL: Record<Report['kind'], string> = { brief: 'Brief', weekly: 'Weekly report', campaign: 'Campaign recap', custom: 'Asked by you' }
/** The title says what's in it; the type sits in the meta. Out of context (journal, file name) it gets its type back. */
const reportMeta = (r: Report) => (r.kind === 'weekly' ? KIND_LABEL.weekly : `${KIND_LABEL[r.kind]} · ${r.period}`)
const fullTitle = (r: Report) => (r.kind === 'brief' ? r.title : `${KIND_LABEL[r.kind]} · ${r.title}`)
const EVERY: Record<Schedule['every'], string> = { week: 'Every Monday', month: 'On the 1st of each month' }
const eur = (v: number) => `€${Math.round(v).toLocaleString('en-GB')}`

/** Change against the previous period, worded per format, and whether it's good news. */
function kpiDelta(k: Kpi) {
  const diff = k.fmt === 'pct' || k.fmt === 'min' ? k.value - k.prev : ((k.value - k.prev) / k.prev) * 100
  const txt = k.fmt === 'pct' ? `${diff > 0 ? '+' : ''}${diff.toFixed(1)} pt` : k.fmt === 'min' ? `${diff > 0 ? '+' : '−'}${Math.abs(diff)} min` : `${diff > 0 ? '+' : '−'}${Math.abs(Math.round(diff))}%`
  return { diff, txt, good: k.lowerBetter ? diff < 0 : diff > 0 }
}

/** A drop is more urgent than a spike; then Iris's confidence. */
const urgency = (a: Anomaly) => (a.down ? 1000 : 0) + a.confidence
const openAnomalies = (s: State) => [...insightsNeeds(s).anomalies].sort((a, b) => urgency(b) - urgency(a))

/** Iris's day: what to look at first, then the three numbers that tell the week (reach, engagement, sales). */
function IrisBrief() {
  const { s } = useStore()
  const week = rangeKpis({ days: 7, offset: 0 }, 'all')
  const pick = (key: string) => week.find(k => k.key === key)!
  const sales: Kpi = { key: 'sales', label: 'Sales from social', value: roiTotals(roiByNetwork(7)).revenue, prev: roiTotals(roiByNetwork(7, undefined, true)).revenue, fmt: 'int' }
  const tiles = [pick('reach'), pick('er'), sales]
  const [first] = openAnomalies(s)
  const weekly = reportList(s).find(r => r.kind === 'weekly')
  return (
    <AgentBrief agent="iris"
      say={<>{first ? <>I’d look at this first: {first.title}.</> : <>Nothing odd on your networks today.</>}{' '}
        {weekly && <>The rest of the week is in the <Link to={`/insights/reports/${weekly.id}`}>weekly report</Link>.</>}</>}
      stats={tiles.map(k => ({
        label: k.label,
        value: k.key === 'sales' ? eur(k.value) : fmtKpi(k, k.value),
        sub: `${kpiDelta(k).txt} on the week before`,
        viz: k.key === 'reach' ? <Spark data={reachSeries({ days: 28, offset: 0 })} w={96} h={28} color="var(--a-iris)" label="Daily reach, last 4 weeks" /> : undefined,
      }))} />
  )
}

/** Everything Iris waits on Sam for, as the shared pile: the open anomalies (most urgent first), then her other Desk cards. */
function IrisNeeds() {
  const { s } = useStore()
  const { cards } = insightsNeeds(s)
  return <NeedsStack empty="Nothing needs you. Iris checks every network every hour." items={[
    ...openAnomalies(s).map(a => ({ key: a.id, card: <AnomalyCard a={a} /> })),
    ...cards.map(h => ({ key: h.id, card: <DeskNeedCard h={h} /> })),
  ]} />
}

function Reports() {
  const { s, d } = useStore()
  const now = useNow()
  const [params] = useSearchParams()
  const reports = reportList(s)
  const closed = anomalyList(s).filter(a => !a.open)
  const showClosed = params.get('show') === 'closed' && closed.length > 0
  // Closed anomalies are the volume case: select them to reopen several at once.
  const ids = useMemo(() => closed.map(a => a.id), [closed.map(a => a.id).join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const sel = useSelection(ids, 'closed')
  const lvl = actionOf(s, 'iris', 'iris-report')?.autonomy
  const does = (sc: Schedule) => (sc.to === 'sam' ? 'Iris writes it for you' : lvl === 'act' ? 'Iris sends it to Claire' : lvl === 'draft' ? 'Waits for you, then goes to Claire' : 'Iris writes it, you send it')

  return (
    <div className="reports">
      {showClosed && (
        <section className="stack" aria-labelledby="in-closed">
          <div className="row in-sec">
            <h2 id="in-closed" className="section-title flush">Closed anomalies <span className="faint num">{closed.length}</span></h2>
            <span className="spacer" />
            <Link to="/insights" className="link-btn t-sm">Hide</Link>
          </div>
          <section className="card sl-list" aria-label="Closed anomalies">
            {/* Reopen is routine list work, not an agent's: the blue primary. */}
            <BulkBar count={sel.count} noun={sel.count > 1 ? 'anomalies selected' : 'anomaly selected'} onClear={sel.clear} actions={[{ label: 'Reopen', icon: <RotateCcw size={14} />, primary: true, blue: true, onRun: () => { d({ type: 'insights/anomalies', ids: [...sel.selected], op: 'reopen' }); sel.clear() } }]} />
            {closed.length > 1 && <div className="sl-head"><SelectAll sel={sel} label="Select every closed anomaly" /></div>}
            <ul className="rows">{closed.map(a => <DecisionRow key={a.id}
              lead={<SelectBox checked={sel.has(a.id)} visible={sel.count > 0} onToggle={shift => sel.toggle(a.id, shift)} label={`Select: ${a.title}`} />}
              title={<><Net n={a.network} size={14} /> {a.title}</>}
              line={<><span className="sl-gist">{a.resolution}</span><span>{ago(a.detectedAt, now)}</span></>}
              acts={<Btn size="sm" variant="ghost" onClick={() => d({ type: 'insights/reopen', id: a.id })}>Reopen</Btn>} />)}</ul>
          </section>
        </section>
      )}

      <section className="stack" aria-labelledby="in-reports">
        <h2 id="in-reports" className="section-title flush">Reports <span className="faint num">{reports.length}</span></h2>
        <StudioAsk />
        {/* The report waiting for Sam first, then what's scheduled, then the rest, newest first. */}
        <ul className="in-report-grid">
          {reports.filter(r => r.draft).map(r => <li key={r.id} className="wide"><ReportCard r={r} now={now} /></li>)}
          {s.insights.schedules.map(sc => (
            <li key={sc.id} className="card in-report in-sched">
              <div className="row tight"><span className="kpi-icon" aria-hidden><CalendarClock size={14} /></span><span className="spacer" />{sc.paused ? <Pill>Paused</Pill> : <Pill>Scheduled</Pill>}</div>
              <h3>{sc.name}</h3>
              <span className="t-sm">{EVERY[sc.every]} at 08:00 to {sc.to === 'claire' ? 'Claire' : 'you'}, as a {(sc.format ?? 'pdf').toUpperCase()}{!sc.paused && <> · next {dayLabel(nextRun(sc, now), now)}</>}</span>
              {!sc.paused && <span className="faint t-sm">{does(sc)}</span>}
              <div className="row tight in-sched-acts">
                <Btn size="sm" onClick={() => d({ type: 'insights/schedulePause', id: sc.id })}>{sc.paused ? <><Play size={14} />Resume</> : <><Pause size={14} />Pause</>}</Btn>
                <ScheduleMenu sc={sc} />
                <Btn size="sm" variant="ghost" icon aria-label={`Delete schedule ${sc.name}`} onClick={() => d({ type: 'insights/scheduleDelete', id: sc.id })}><Trash2 size={14} /></Btn>
              </div>
            </li>
          ))}
          {reports.filter(r => !r.draft).map(r => <li key={r.id}><ReportCard r={r} now={now} /></li>)}
        </ul>
      </section>
    </div>
  )
}

/** What a report's card draws: its own chart when it has one (TikTok, a campaign), else reach over its period. */
function reportTrend(s: State, r: Report, now: number): { label: string; data: number[] } {
  const chart = r.sections.find(x => x.chart)?.chart
  if (chart === 'tiktok') return { label: 'TikTok views per video', data: TIKTOK_VIEWS }
  const c = s.strategy.campaigns.find(x => x.reportId === r.id || x.id === r.recipe?.campaign)
  if (c?.actual.length && (chart === 'campaign' || r.kind === 'campaign')) return { label: c.goal.label.replace(' (€)', ''), data: c.actual }
  const days = r.recipe?.days ?? 7
  const offset = Math.min(90 - days, Math.max(0, Math.floor((now - r.writtenAt) / DAY) + (r.recipe?.offset ?? 0)))
  return { label: 'Daily reach', data: reachSeries({ days, offset }) }
}

/** A report: what it charts, its period, and a status only when it differs (waits for you, sent to Claire). */
function ReportCard({ r, now }: { r: Report; now: number }) {
  const { s } = useStore()
  const shared = s.insights.shared[r.id]
  const trend = reportTrend(s, r, now)
  return (
    <Link to={`/insights/reports/${r.id}`} className={`card in-report ${r.draft ? 'draft' : ''}`}>
      <div className="row tight">
        <span className="t-sm">{r.kind === 'brief' ? r.title : KIND_LABEL[r.kind]}</span><span className="spacer" />
        {r.draft ? <Pill tone="caution">To approve</Pill> : shared ? <Pill tone="ok"><Check size={12} />Sent to Claire</Pill> : null}
      </div>
      {/* A brief comes every day: its day is what tells one from the next (weekly reports already show their period). */}
      <h3>{r.kind === 'brief' ? dayLabel(r.writtenAt, now) : r.title}</h3>
      <Spark data={trend.data} w={480} h={r.draft ? 64 : 44} color="var(--a-iris)" label={`${trend.label}, ${r.period}`} />
      <span className="faint t-sm ellipsis">{trend.label} · {r.period}</span>
    </Link>
  )
}

/** Iris's actions on an anomaly: a paid boost (an action with €) waits behind an inline confirmation; paid spend never goes out on one click. */
function useAnomalyAct(a: Anomaly) {
  const { s, d } = useStore()
  const [confirm, setConfirm] = useState<string | null>(null)
  const budget = boostBudget(s)
  const run = (x: string) => d({ type: 'insights/anomaly', id: a.id, title: a.title, action: x })
  const act = (x: string) => (/€/.test(x) ? setConfirm(x) : run(x))
  const detail = confirm && (
    <InlineConfirm confirm="Confirm boost" onCancel={() => setConfirm(null)} onConfirm={() => { run(confirm); setConfirm(null) }}>
      {confirm}? This is paid ad spend, billed to Fernway’s ad account. {budget.cap !== undefined && <>€{budget.left.toLocaleString('en-GB')} of the €{budget.cap.toLocaleString('en-GB')} monthly cap is left.</>}
    </InlineConfirm>
  )
  return { act, detail }
}

/** KPI tiles: the number, its trend, and the previous period, always named. */
function KpiTiles({ kpis, label }: { kpis: ReturnType<typeof rangeKpis>; /** The period, when no heading around the tiles names it. */ label?: string }) {
  return (
    <dl className="kpi-grid">
      {kpis.map(k => {
        const { txt, good } = kpiDelta(k)
        return (
          <div key={k.key} className="kpi">
            <dt><span className="kpi-icon" aria-hidden>{kpiIcon(k.label)}</span>{k.label}</dt>
            <dd><b className="num">{fmtKpi(k, k.value)}</b><span className={`delta ${good ? 'up' : 'down'}`}>{txt}</span></dd>
            <span className="faint kpi-prev">vs {fmtKpi(k, k.prev)}{label ? ` the previous ${label}` : ''}</span>
          </div>
        )
      })}
    </dl>
  )
}

const ASK_SUGGEST = ['Why did TikTok drop?', 'Best time to post on LinkedIn?', 'Reels or carousels?', 'How are we doing against Peakline?']

function ReportView() {
  const { id } = useParams()
  const { s, d } = useStore()
  const now = useNow(5000)
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [params] = useSearchParams()
  // The read-only link: the report alone, without tools or side panels.
  const readOnly = params.get('view') === 'read'
  const r = reportList(s).find(x => x.id === id)
  if (!r) return <Empty title="This report doesn’t exist" action={<Btn onClick={() => nav('/insights')}>All reports</Btn>} />
  const shared = s.insights.shared[r.id]
  // A card in Claire's lane means she hasn't read it yet; her engine answers on the Desk.
  const reading = s.handoffs.find(h => h.agent === 'iris' && h.lane === 'claire' && (h.ref === r.id || (h.id === 'h-report' && r.id === 'w47')))
  const deskCard = s.handoffs.find(h => h.agent === 'iris' && !h.lane && h.ref === r.id)
  const follow = s.insights.followUps.filter(f => f.report === r.id)
  const ask = (text: string) => { if (text.trim()) { d({ type: 'insights/ask', report: r.id, q: text.trim() }); setQ('') } }

  return (
    <div className="report-layout">
      <article className="card report">
        {readOnly ? <p className="faint">Read-only view of a report by Iris for Fernway.</p> : <Btn variant="ghost" size="sm" onClick={() => nav('/insights')}><ArrowLeft size={14} />All reports</Btn>}
        <div className="row tight report-by"><Mark agent="iris" /><span className="mono faint">{reportMeta(r)} · written by Iris · {dayLabel(r.writtenAt, now)} {hhmm(r.writtenAt)}</span></div>
        {r.recipe && !readOnly && s.insights.reports.some(x => x.id === r.id) ? <ReportTitle r={r} /> : <h1>{r.title}</h1>}
        <p className="lede">{r.summary}</p>
        {r.sections.map((sec, i) => (
          <section key={`${sec.heading}-${i}`}>
            {r.recipe && !readOnly ? <div className="row nowrap in-sec-head"><h2>{sec.heading}</h2>{sec.scope && <span className="faint">{sec.scope}</span>}<span className="spacer" /><SectionTools r={r} i={i} sec={sec} /></div> : <h2>{sec.heading}{sec.scope && <span className="faint"> · {sec.scope}</span>}</h2>}
            {sec.paras.map((p, i) => <p key={i}><CitedText parts={p} /></p>)}
            {sec.chart === 'reach' && (r.recipe ? <ReachChart {...sectionRecipe(r.recipe, sec.kind ?? 'summary')} />
              : <div className="report-chart"><LineChart label="Daily reach, last 14 days" labels={dayLabels(14)} series={[{ name: 'Reach (k)', data: DAILY_REACH.slice(-14), color: 'var(--a-iris)' }]} h={160} format={v => `${Math.round(v)}k`} /></div>)}
            {sec.chart === 'benchmark' && <BenchTable />}
            {sec.chart === 'team' && r.recipe && <TeamTable recipe={sectionRecipe(r.recipe, 'team')} />}
            {sec.chart === 'campaign' && <CampaignChart id={r.recipe?.campaign} />}
            {sec.chart === 'pillars' && <div className="report-chart"><HBars items={PILLAR_PERF.map(p => ({ label: p.pillar, value: p.er }))} format={v => `${v.toFixed(1)}%`} color="var(--a-iris)" /></div>}
            {sec.chart === 'tiktok' && <div className="report-chart"><LineChart label="TikTok views per video" labels={['#1', '#2', '#3', '#4', '#5', '#6', '#7', '#8', '#9', '#10', '#11']} series={[{ name: 'Views per video (k)', data: TIKTOK_VIEWS, color: 'var(--a-iris)' }]} h={140} format={v => `${v.toFixed(1)}k`} /></div>}
          </section>
        ))}
        {r.recipe && !r.sections.length && <p className="muted">Every section is gone. Add one back, or undo.</p>}
        <p className="faint hint-cite">Point at an underlined number to see where it comes from.</p>
        {r.recipe && !readOnly && <StudioEdit r={r} />}
      </article>

      {!readOnly && <aside className="report-side">
        <section className="card pad stack">
          <h2 className="side-title">Share</h2>
          {r.draft && deskCard ? (
            <>
              <p className="muted">Iris wrote this on Draft. It waits for you on the Desk.</p>
              <Link to={`/?card=${deskCard.id}`} className="btn sm self-start">Review on Desk</Link>
            </>
          ) : shared || reading ? (
            <>
              <div className="row tight"><Check size={14} className="ok" /><span>Shared with Claire{shared ? ` ${dayLabel(shared.at, now)} at ${hhmm(shared.at)}` : ''}</span></div>
              {shared?.reply ? <div className="claire-seen"><Mark agent="claire" /><p>“{shared.reply}”</p></div>
                : reading ? <span className="faint">Claire hasn’t read it yet. Her answer will show here and on your Desk.</span> : null}
            </>
          ) : (
            <>
              <p className="muted">Claire hasn’t seen this one.</p>
              <Btn variant="primary" onClick={() => d({ type: 'insights/share', id: r.id, title: fullTitle(r) })}><Send size={14} />Share with Claire</Btn>
            </>
          )}
          <Btn variant="ghost" onClick={() => { downloadFile(`${r.id}-${fullTitle(r).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`, reportMarkdown(r), 'text/markdown'); d({ type: 'insights/export', title: fullTitle(r) }) }}><Download size={14} />Download (.md)</Btn>
          <ReportOut r={r} />
        </section>
        {r.recipe && <section className="card pad stack"><h2 className="side-title">Template</h2><SaveTemplate r={r} /></section>}
        <section className="card pad stack">
          <h2 className="side-title">Ask Iris a follow-up</h2>
          {follow.map(f => (
            <div key={f.id} className="qa">
              <p className="q">{f.q}</p>
              <div className="a"><Mark agent="iris" /><p>{f.a}</p></div>
            </div>
          ))}
          <form onSubmit={e => { e.preventDefault(); ask(q) }} className="stack gap-2">
            <label htmlFor="ask-iris" className="sr-only">Question for Iris</label>
            <input id="ask-iris" className="input" placeholder="Why did TikTok drop?" value={q} onChange={e => setQ(e.target.value)} />
            <div className="row tight">{ASK_SUGGEST.map(x => <button key={x} type="button" className="filter" onClick={() => ask(x)}>{x}</button>)}</div>
          </form>
        </section>
      </aside>}
    </div>
  )
}

/** Fernway against the competitors Echo tracks, read now. */
function BenchTable() {
  const { s } = useStore()
  return (
    <div className="table-wrap report-chart"><table className="table">
      <thead><tr><th>Brand</th><th className="r">Followers</th><th className="r">Growth a week</th><th className="r">Engagement</th><th className="r">Posts a week</th><th className="r">Share of voice</th></tr></thead>
      <tbody>{benchmarkRows(s).map(r => <tr key={r.id}><td>{r.us ? <b>{r.name}</b> : r.name}</td><td className="r">{Math.round(r.followers / 1000)}k</td><td className="r">+{r.growth}%</td><td className="r">{r.er}%</td><td className="r">{r.cadence}</td><td className="r">{r.sov}%</td></tr>)}</tbody>
    </table></div>
  )
}

/** Team performance: Sam, the teammates and each agent over the section's window. */
function TeamTable({ recipe }: { recipe: Recipe }) {
  const { s } = useStore()
  const n = (v: number) => (v ? Math.round(v).toLocaleString('en-GB') : '–')
  return (
    <div className="table-wrap report-chart"><table className="table">
      <thead><tr><th>Who</th><th className="r">Posts</th><th className="r">Reach</th><th className="r">Replies</th><th className="r">Done alone</th><th className="r">Decisions</th></tr></thead>
      <tbody>{teamRows(s, recipe).map(r => <tr key={r.who}><td><span className="row tight nowrap">{r.agent && <Mark agent={r.who as AgentId} />}{r.who === 'sam' ? <b>{r.name}</b> : r.name}</span></td><td className="r">{n(r.posts)}</td><td className="r">{r.reach ? `${Math.round(r.reach / 1000)}k` : '–'}</td><td className="r">{n(r.replies)}</td><td className="r">{n(r.alone)}</td><td className="r">{n(r.decisions)}</td></tr>)}</tbody>
    </table></div>
  )
}

/** A campaign's planned against actual progress, as Sage tracks it. */
function CampaignChart({ id }: { id?: string }) {
  const { s } = useStore()
  const c = s.strategy.campaigns.find(x => x.id === id)
  if (!c?.planned.length) return null
  const labels = c.planned.map((_, i) => `Day ${i + 1}`)
  return <div className="report-chart"><LineChart label={`${c.name}: ${c.goal.label}, planned and actual`} labels={labels} h={160}
    series={[{ name: 'Actual', data: c.actual, color: 'var(--a-iris)' }, { name: 'Planned', data: c.planned, dashed: true, tone: 'faint' }]} /></div>
}

/** A requested report's reach: its own window and networks. */
function ReachChart({ days, networks, offset = 0, period }: Recipe) {
  const share = networks.length ? networks.reduce((t, n) => t + NET_SHARE[n].share, 0) : 1
  const data = reachSeries({ days, offset }).map(v => +(v * share).toFixed(1))
  const end = useNow() - offset * DAY
  const labels = data.map((_, i) => new Date(end - (days - 1 - i) * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }))
  return <div className="report-chart"><LineChart label={`Daily reach, ${period ?? `last ${days} days`}`} labels={labels} series={[{ name: 'Reach (k)', data, color: 'var(--a-iris)' }]} h={160} format={v => `${Math.round(v)}k`} /></div>
}

/* ---------- Explore ---------- */
const fmtKpi = (k: Kpi, v: number) => k.fmt === 'k' ? (v >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : `${Math.round(v / 1000)}k`) : k.fmt === 'pct' ? `${v.toFixed(1)}%` : k.fmt === 'min' ? `${v} min` : Math.round(v).toLocaleString('en-GB')

type SortKey = 'date' | 'reach' | 'er' | 'clicks' | 'network' | 'pillar' | 'author'
type PeriodChoice = '7' | '30' | '90' | 'custom' | 'yesterday' | 'this-month' | 'previous-month'
const PERIOD_LABEL: Record<PeriodChoice, string> = { yesterday: 'Yesterday', 7: 'Last 7 days', 30: 'Last 30 days', 90: 'Last 90 days', 'this-month': 'This month', 'previous-month': 'Previous month', custom: 'Custom range' }

const iso = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const startOf = (t: number) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() }
const fromIso = (v: string) => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d).getTime() }

function Explore() {
  // Pillars: the top engagement rate is the one to read. Their targets live in Strategy.
  const topPillar = PILLAR_PERF.reduce((a, b) => (b.er > a.er ? b : a))
  const now = useNow()
  const today = startOf(now)
  const [choice, setChoice] = useState<PeriodChoice>('7')
  const [custom, setCustom] = useState({ from: iso(today - 13 * DAY), to: iso(today) })
  const [net, setNet] = useState<NetFilter>('all')
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'reach', desc: true })
  const openPost = useOpenPost()

  // A custom range is clamped to the 90 days Iris keeps, and never ends in the future.
  const lo = today - 89 * DAY
  const cal = choice === 'yesterday' || choice === 'this-month' || choice === 'previous-month' ? calendarRange(now, choice) : undefined
  const fromT = cal ? today - (cal.offset + cal.days - 1) * DAY : choice === 'custom' ? Math.min(Math.max(fromIso(custom.from) || lo, lo), today) : today - (+choice - 1) * DAY
  const toT = cal ? today - cal.offset * DAY : choice === 'custom' ? Math.min(Math.max(fromIso(custom.to) || today, fromT), today) : today
  const range: Range = { days: Math.round((toT - fromT) / DAY) + 1, offset: Math.round((today - toT) / DAY) }
  const label = cal ? cal.period : choice === 'custom' ? `${range.days} days` : `${choice} days`

  const kpis = rangeKpis(range, net)
  const share = net === 'all' ? 1 : NET_SHARE[net].share
  const cur = reachSeries(range).map(v => +(v * share).toFixed(1))
  const before = { days: range.days, offset: range.offset + range.days }
  const prev = before.offset + before.days <= 90 ? reachSeries(before).map(v => +(v * share).toFixed(1)) : []
  const labels = cur.map((_, i) => new Date(fromT + i * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }))
  const rows = useMemo(() => POSTS.filter(p => (net === 'all' || p.network === net) && p.date >= fromT && p.date < toT + DAY)
    .sort((a, b) => (sort.desc ? -1 : 1) * (typeof a[sort.key] === 'string' ? String(a[sort.key]).localeCompare(String(b[sort.key])) : (a[sort.key] as number) - (b[sort.key] as number))), [net, fromT, toT, sort])
  const best = bestTime(net)
  const ig = bestTime('instagram')
  const allReach = rangeKpis(range, 'all').find(k => k.key === 'reach')!.value
  const byNet = NETWORKS_SOCIAL.map(n => ({ label: NETWORK_LABEL[n], value: Math.round((allReach * NET_SHARE[n].share) / 1000) })).sort((a, b) => b.value - a.value)
  const topReach = Math.max(1, ...rows.map(p => p.reach))

  const th = (key: SortKey, label: string) => (
    <th className={['date', 'network', 'pillar', 'author'].includes(key) ? '' : 'r'} aria-sort={sort.key === key ? (sort.desc ? 'descending' : 'ascending') : 'none'}>
      <button onClick={() => setSort(s => ({ key, desc: s.key === key ? !s.desc : !['network', 'pillar', 'author'].includes(key) }))}>{label}<ArrowUpDown size={12} /></button>
    </th>
  )

  return (
    <div className="stack lg">
      <div className="row explore-bar">
        <Menu align="start" trigger={<Btn aria-label={`Period: ${PERIOD_LABEL[choice]}`}><CalendarClock size={14} />{PERIOD_LABEL[choice]}<ChevronDown size={12} /></Btn>} items={[
          ...(['yesterday', '7', '30', '90'] as PeriodChoice[]).map(v => ({ label: PERIOD_LABEL[v], icon: choice === v ? <Check size={14} /> : undefined, onSelect: () => setChoice(v) })),
          'sep', ...(['this-month', 'previous-month'] as PeriodChoice[]).map(v => ({ label: PERIOD_LABEL[v], hint: calendarRange(now, v as 'this-month')?.period, icon: choice === v ? <Check size={14} /> : undefined, onSelect: () => setChoice(v) })),
          'sep', { label: PERIOD_LABEL.custom, icon: choice === 'custom' ? <Check size={14} /> : undefined, onSelect: () => setChoice('custom') },
        ]} />
        {choice === 'custom' && (
          <div className="row tight in-range">
            <label htmlFor="ex-from" className="sr-only">From</label>
            <input id="ex-from" type="date" className="input" min={iso(lo)} max={iso(today)} value={custom.from} onChange={e => setCustom(c => ({ ...c, from: e.target.value }))} />
            <span className="faint" aria-hidden>to</span>
            <label htmlFor="ex-to" className="sr-only">To</label>
            <input id="ex-to" type="date" className="input" min={custom.from} max={iso(today)} value={custom.to} onChange={e => setCustom(c => ({ ...c, to: e.target.value }))} />
          </div>
        )}
        <Filters label="Network" value={net} onChange={setNet} items={[{ value: 'all', label: 'All networks' }, ...NETWORKS_SOCIAL.map(n => ({ value: n as NetFilter, label: NETWORK_LABEL[n] }))]} />
      </div>

      <KpiTiles kpis={kpis} label={label} />

      <div className="in-reach">
        <section className="card pad">
          <div className="section-title">Daily reach <span className="faint">· {net === 'all' ? 'all networks' : NETWORK_LABEL[net]}, thousands</span></div>
          <LineChart label="Daily reach" labels={labels} h={220} format={v => `${Math.round(v)}k`}
            series={[{ name: choice === 'custom' ? 'This range' : cal ? cal.period : `Last ${label}`, data: cur, color: 'var(--a-iris)' }, ...(prev.length ? [{ name: cal ? 'Period before' : `Previous ${label}`, data: prev, dashed: true, tone: 'faint' as const }] : [])]} />
        </section>
        <section className="card pad">
          <div className="section-title">Reach by network <span className="faint">· {label}</span></div>
          <HBars items={byNet} format={v => `${v}k`} highlight={net === 'all' ? undefined : NETWORK_LABEL[net]} color="var(--a-iris)" />
        </section>
      </div>

      <div className="grid-2">
        <section className="card pad">
          <div className="section-title">Best times to post <span className="faint">· reach by day and hour, 30 days</span></div>
          <Heatmap values={heat(net)} rows={HEAT_ROWS} cols={HEAT_COLS} label={`Reach by day and hour, ${net === 'all' ? 'all networks' : NETWORK_LABEL[net]}`} best={[best.day, best.col]} />
          <p className="muted heat-note">Best window{net === 'all' ? '' : ` on ${NETWORK_LABEL[net]}`}: <b>{best.dayName} {best.window}</b>, {best.lift}× the median reach. {net === 'all' ? `Instagram brings most of your reach; Atlas posts there at ${ig.time}.` : `Atlas posts at ${best.time}, inside it.`}</p>
        </section>
        <section className="card pad pillar-card">
          <div className="section-title">By pillar <span className="faint">· 30 days</span><Link to="/strategy/pillars" className="link-btn t-sm push-end">Targets in Strategy</Link></div>
          <table className="table pillar-table">
            <thead><tr><th>Pillar</th><th>Engagement rate</th><th className="r">Saves rate</th></tr></thead>
            <tbody>{PILLAR_PERF.map(p => {
              return (
                <tr key={p.pillar} className={p === topPillar ? 'best' : undefined}>
                  <td>{p.pillar}</td>
                  <td><span className="pillar-er"><span className="track"><i style={{ width: `${(p.er / topPillar.er) * 100}%` }} /></span><b className="num">{p.er.toFixed(1)}%</b></span></td>
                  <td className="r num">{p.saves}%</td>
                </tr>
              )
            })}</tbody>
          </table>
        </section>
      </div>

      <section className="card">
        <div className="card-head"><h2>Posts <span className="faint num">{rows.length}</span></h2>
          <Btn size="sm" disabled={!rows.length} onClick={() => downloadFile(`fernway-posts-${iso(fromT)}-${iso(toT)}.csv`, toCSV([['Date', 'Network', 'Post', 'Pillar', 'Author', 'Reach', 'Engagement rate %', 'Clicks'], ...rows.map(p => [iso(p.date), NETWORK_LABEL[p.network], p.title, p.pillar, p.author, p.reach, p.er, p.clicks])]))}><Download size={14} />Export CSV</Btn></div>
        {rows.length ? (
          <div className="table-wrap">
            <table className="table in-posts">
              <thead><tr><th>Post</th>{th('network', 'Network')}{th('date', 'Date')}{th('pillar', 'Pillar')}{th('author', 'Author')}{th('reach', 'Reach')}{th('er', 'Engagement')}{th('clicks', 'Clicks')}</tr></thead>
              <tbody>{rows.map(p => <PostTr key={p.id} p={p} now={now} top={topReach} onOpen={() => openPost(p.id)} />)}</tbody>
            </table>
          </div>
        ) : <Empty title="No posts in this period" body="Try a longer period or another network." />}
      </section>
      <PostPreview />
    </div>
  )
}

function PostTr({ p, now, top, onOpen }: { p: PostRow; now: number; top: number; onOpen: () => void }) {
  return (
    <tr onClick={onOpen}>
      <td><button type="button" className="in-post-open ellipsis mw-320" onClick={e => { e.stopPropagation(); onOpen() }}>{p.title}</button></td>
      <td><Net n={p.network} /></td>
      <td className="mono faint">{dayLabel(p.date, now)}</td>
      <td className="muted">{p.pillar}</td>
      <td className="muted">{p.author}</td>
      <td className="r"><DataBar value={p.reach} max={top}>{p.reach.toLocaleString('en-GB')}</DataBar></td>
      <td className="r">{p.er.toFixed(1)}%</td>
      <td className="r">{p.clicks.toLocaleString('en-GB')}</td>
    </tr>
  )
}

/** Behind « Why? » on an anomaly card: the full cause, how sure Iris is, when and by which rule it was raised. */
function AnomalyWhy({ a, now }: { a: Anomaly; now: number }) {
  return (
    <div className="stack">
      <div className="row tight"><Net n={a.network} /><span>{a.metric} <b className="num">{a.value}</b> <span className={`delta ${a.down ? 'down' : 'up'}`}>{a.delta}</span></span></div>
      <Spark data={a.series} w={320} h={56} tone={a.down ? 'alert' : 'ink'} color="var(--a-iris)" label={a.metric} />
      <div className="anomaly-cause"><Mark agent="iris" /><p><span className="faint">Likely cause:</span> {a.cause}</p></div>
      <Confidence v={a.confidence} />
      <p className="faint">Detected {ago(a.detectedAt, now)}{a.rule ? <> by your alert rule “{a.rule}”. <Link to="/agents/iris?tab=alerts">Edit</Link></> : '.'} The handled ones are in <Link to="/insights?show=closed">Closed anomalies</Link>.</p>
    </div>
  )
}

/**
 * An open anomaly as a card of the pile: the metric named with its value, change and curve; Iris's cause; her
 * recommended action in the tray (a paid boost asks first, in place), the others, « not now », and the Desk card.
 */
function AnomalyCard({ a }: { a: Anomaly }) {
  const { s, d } = useStore()
  const now = useNow(30_000)
  const nav = useNavigate()
  const { act, detail } = useAnomalyAct(a)
  const desk = a.handoff && s.handoffs.some(h => h.id === a.handoff)
  // « Snooze a week » and « No action » are the tray's own Snooze and Mark handled: not listed twice.
  const [first, ...others] = a.actions.filter(x => x !== 'Snooze a week' && x !== 'No action')
  const op = (o: 'handle' | 'snooze') => d({ type: 'insights/anomalies', ids: [a.id], op: o })
  return (
    <NeedCard
      lead={<Net n={a.network} size={44} />}
      title={a.title}
      meta={<><span>{NETWORK_LABEL[a.network]}</span><span>{ago(a.detectedAt, now)}</span><span>{a.confidence}% confident</span></>}
      why={<span>{gist(a.cause)} <Why agent="iris" title={`Why Iris raised “${a.title}”`}><AnomalyWhy a={a} now={now} /></Why></span>}
      agent={!detail && first ? 'iris' : undefined}
      main={detail || (first
        ? <><Btn variant="primary" onClick={() => act(first)}>{first}</Btn>{others.map(x => <Btn key={x} size="sm" onClick={() => act(x)}>{x}</Btn>)}</>
        : <Btn variant="primary" onClick={() => op('handle')}><Check size={14} />Mark handled</Btn>)}
      alt={<>
        <Btn size="sm" onClick={() => op('snooze')}><Clock size={14} />Snooze a week</Btn>
        {first && <Btn size="sm" onClick={() => op('handle')}><Check size={14} />Mark handled</Btn>}
      </>}
      open={desk && <Btn size="sm" variant="ghost" onClick={() => nav(`/?card=${a.handoff}`)}><ArrowUpRight size={14} aria-hidden />Review on Desk</Btn>}>
      <div className="in-need-fig">
        <dl><dt>{a.metric}</dt><dd><b className="num">{a.value}</b><span className={`delta ${a.down ? 'down' : 'up'}`}>{a.delta}</span></dd></dl>
        <Spark data={a.series} w={640} h={72} color="var(--a-iris)" label={`${a.metric}, ${a.network}`} />
      </div>
    </NeedCard>
  )
}

/** Iris's other Desk cards (a report to approve, an audience idea): the Desk's preview, her recommended answer first, same `core/resolve`. */
function DeskNeedCard({ h }: { h: Handoff }) {
  const now = useNow(30_000)
  const { main, alt, open } = useHandoffTray(h, { primary: h.topic === 'Weekly report' ? <><Send size={14} />Share with Claire</> : undefined })
  return (
    <NeedCard
      lead={<Mark agent="iris" size="lg" />}
      title={h.link ? <Link to={h.link}>{h.title}</Link> : h.title}
      meta={<><span>{h.topic}</span><span>{ago(h.at, now)}</span><span>{h.confidence}% confident</span></>}
      why={h.why && <span>{gist(h.why)} <Why agent="iris" title="Why Iris asks"><p>{h.why}</p><Confidence v={h.confidence} /></Why></span>}
      main={main} alt={alt} open={open}>
      {h.preview ? <PreviewBlock h={h} /> : <p>{h.context}</p>}
    </NeedCard>
  )
}

const plainCited = (parts: Cited[]) => parts.map(x => (typeof x === 'string' ? x : x.n)).join('')

/** The report as Markdown, for a real download. */
function reportMarkdown(r: Report) {
  return [`# ${fullTitle(r)}`, '', `_${r.period} · written by Iris_`, '', r.summary, '', ...r.sections.flatMap(sec => [`## ${sec.heading}`, '', ...sec.paras.map(plainCited), ''])].join('\n')
}

/** A small icon per metric, in Iris’s colour. The label stays in text next to it. */
function kpiIcon(label: string) {
  const l = label.toLowerCase()
  const I = /reach|views/.test(l) ? Eye : /engagement/.test(l) ? Heart : /follower/.test(l) ? Users : /click/.test(l) ? MousePointerClick
    : /time/.test(l) ? Timer : /repl/.test(l) ? MessageCircle : /sentiment/.test(l) ? Smile : Eye
  return <I size={14} />
}
