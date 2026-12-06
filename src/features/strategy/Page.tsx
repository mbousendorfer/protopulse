import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarPlus, Check, ChevronDown, ChevronRight, ClipboardCheck, Lock, Megaphone, Minus, Pencil, Plus, Send, SlidersHorizontal, Trash2 } from 'lucide-react'
import type { AgentId, Handoff, Network } from '../../app/types'
import { useNow, useStore } from '../../app/store'
import { uid } from '../../app/core'
import { DAY, ago } from '../../app/time'
import { AGENTS, NETWORK_LABEL } from '../../data/agents'
import { GOAL_UNITS, MOMENT_LEAD, PRODUCT_NAMES, readBrief, readGoal, readLaunch, type BriefGap, type BriefInput, type Adjustment, type Campaign, type CampaignStatus, type GoalUnit, type Moment, type Pillar, type Proposal } from '../../data/strategy'
import { PUBLISH_NETWORKS } from '../../data/publishing'
import { accountLastWeek, dayLabels, labelStats, labelWords, lastWeekOf, launchBlock, mixOf, pillarCheck, pillarStatus, slotOf, strategyNeeds, targetsOf } from './slice'
import { Btn, Empty, Mark, Menu, Modal, Net, PageHead, Pill, Suggests, Tabs, Thinking } from '../../ui'
import { Reopen } from '../../ui/Feedback'
import { DecisionRow, useHandoffTray } from '../../ui/Decisions'
import { PreviewBlock } from '../desk/parts'
import { AgentBrief, NeedCard, NeedsStack, type BriefStat } from '../../ui/AgentPage'
import { gist } from '../../ui/gist'
import { LineChart } from '../../ui/charts'
import { Why } from '../../ui/More'
import './strategy.css'
import Advocates from '../advocacy/Advocates'
import { KitList, KitView } from '../advocacy/Kits'
import { audienceOf, listNames } from '../advocacy/campaigns'
import type { Kit } from '../../data/advocacy'

const STATUS: Record<CampaignStatus, { label: string; tone?: 'ok' | 'caution' }> = {
  brief: { label: 'Brief' }, review: { label: 'Plan to review', tone: 'caution' }, live: { label: 'Live', tone: 'ok' }, done: { label: 'Done' },
}
const fmtDate = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
/** “28 Nov”, “10–14 Dec”, “30 Dec – 2 Jan”. */
const fmtRange = (a: number, b: number) => {
  const [x, y] = [new Date(a), new Date(b)]
  if (x.toDateString() === y.toDateString()) return fmtDate(a)
  return x.getMonth() === y.getMonth() ? `${x.getDate()}–${fmtDate(b)}` : `${fmtDate(a)} – ${fmtDate(b)}`
}
/** “Reason. Move.” → [move, reason]. One sentence stays whole. */
const moveFirst = (t: string): [string, string] => { const p = t.split(/(?<=\.)\s+/); return p.length > 1 ? [p[p.length - 1], p.slice(0, -1).join(' ').replace(/\.$/, '')] : [t, ''] }
const fmtGoal = (c: Campaign, v: number) => (c.goal.label.includes('€') ? `€${v.toLocaleString('en-GB')}` : v.toLocaleString('en-GB'))

export default function StrategyPage() {
  const loc = useLocation()
  const nav = useNavigate()
  const seg = loc.pathname.split('/')[2] ?? ''
  const tab = seg === 'pillars' ? 'pillars' : seg === 'advocates' ? 'advocates' : 'campaigns'
  // Brief and Needs you sit on the tab landings; a campaign, a kit or a new brief has the page to itself.
  const landing = seg === '' || seg === 'pillars' || seg === 'advocates' || (seg === 'campaigns' && !loc.pathname.split('/')[3])
  return (
    <div className="page strategy">
      <PageHead agent="sage" title="Strategy">
        {/* Only on the lists: on the brief it would point to itself, in a campaign it would compete with Approve. */}
        {(seg === '' || seg === 'pillars') && <Btn variant="primary" onClick={() => nav('/strategy/new')}><Plus size={14} />New campaign brief</Btn>}
      </PageHead>
      {landing && <SageDay />}
      {seg !== 'new' && <Tabs value={tab} onChange={v => nav(v === 'campaigns' ? '/strategy' : `/strategy/${v}`)} items={[{ value: 'campaigns', label: 'Campaigns' }, { value: 'advocates', label: 'Advocates' }, { value: 'pillars', label: 'Pillars and cadence' }]} />}
      <Routes>
        <Route index element={<Campaigns />} />
        <Route path="campaigns" element={<Campaigns />} />
        <Route path="campaigns/:id" element={<CampaignView />} />
        <Route path="advocacy/:id" element={<KitView />} />
        <Route path="advocacy/:id/:tab" element={<KitView />} />
        <Route path="new" element={<NewBrief />} />
        <Route path="pillars" element={<Pillars />} />
        <Route path="advocates/*" element={<Advocates />} />
        <Route path="*" element={<Campaigns />} />
      </Routes>
    </div>
  )
}

/* ---------- Campaigns landing: the campaigns as cards, advocacy, what's coming (matrix §15) ---------- */
const trajectoryOf = (c: Campaign) => {
  const expected = c.planned[Math.min(c.planned.length - 1, c.actual.length - 1)] ?? 0
  return c.status === 'live' && expected > 0 ? Math.round((c.goal.current / expected) * 100) : undefined
}
const offTrack = (traj?: number) => traj !== undefined && (traj < 85 || traj > 120)
const unitOf = (c: Campaign) => c.goal.label.replace(' (€)', '')
const netsOf = (c: Campaign) => [...new Set(c.posts.map(p => p.network))]
const dayOf = (c: Campaign, now: number) => Math.min(Math.ceil((c.end - c.start) / DAY), Math.max(1, Math.ceil((now - c.start) / DAY)))

/** Progress toward the goal, with a tick where the plan expects it to be today. */
function GoalBar({ c }: { c: Campaign }) {
  const pct = Math.min(100, (c.goal.current / c.goal.target) * 100)
  const expected = c.status === 'live' ? c.planned[Math.min(c.planned.length - 1, c.actual.length - 1)] : undefined
  return (
    <span className="goal-bar" role="img" aria-label={`${Math.round(pct)}% of goal`}>
      <i style={{ width: `${pct}%` }} className={offTrack(trajectoryOf(c)) ? 'off' : ''} />
      {expected !== undefined && <span className="target" style={{ left: `${Math.min(100, (expected / c.goal.target) * 100)}%` }} />}
    </span>
  )
}

/** One pillar: its share of posts against its target (the tick). */
function PillarBar({ name, actual, target }: { name: string; actual: number; target: number }) {
  return (
    <div className="pbar" role="img" aria-label={`${name}: ${actual}% of posts, target ${target}%`}>
      <i style={{ width: `${Math.min(100, actual * 2)}%` }} className={Math.abs(actual - target) > 5 ? 'off' : ''} />
      <span className="target" style={{ left: `${Math.min(100, target * 2)}%` }} />
    </div>
  )
}

/** The first thing to look at, for Sage's sentence: the first card of Needs you. */
type First = { label: string; to: string }

/** Sage's day (AgentBrief) and everything waiting on you (NeedsStack), above the tabs. */
function SageDay() {
  const { s } = useStore()
  const now = useNow()
  const needs = strategyNeeds(s, now)
  const live = s.strategy.campaigns.filter(c => c.status === 'live').sort((a, b) => a.start - b.start)[0]
  const pillars = pillarStatus(s, now)
  const behind = pillars[0]
  const under = behind && behind.gap < -5
  const onTarget = pillars.filter(p => Math.abs(p.gap) <= 5).length
  const traj = live && trajectoryOf(live)
  const pace = traj === undefined ? 'live' : traj < 85 ? 'behind plan' : traj > 120 ? 'ahead of plan' : 'on plan'
  const read = [live && `${live.name} is ${pace}`, under ? `${behind.name} is ${-behind.gap} pt under target` : 'every pillar is near its target'].filter(Boolean).join(', and ')

  // Needs you, in the order Sage would take them: Desk cards first (goal calls, changes), then plans, kits, live changes, dates, pillar proposals.
  const order: { first: First; key: string; card: ReactNode }[] = [
    ...needs.cards.map(h => ({ key: h.id, first: { label: h.title, to: h.link ?? `/?card=${h.id}` }, card: <DeskNeed h={h} /> })),
    ...needs.plans.map(c => ({ key: c.id, first: { label: c.name, to: `/strategy/campaigns/${c.id}` }, card: <PlanNeed c={c} /> })),
    ...needs.kits.map(k => ({ key: k.id, first: { label: k.name, to: `/strategy/advocacy/${k.id}` }, card: <KitNeed k={k} /> })),
    // Sage writes “reason. move.”: the move is the card's title, the reason its why.
    ...needs.adjustments.map(({ c, a }) => ({ key: a.id, first: { label: moveFirst(a.text)[0].replace(/\.$/, ''), to: `/strategy/campaigns/${c.id}` }, card: <AdjustNeed c={c} a={a} /> })),
    ...needs.moments.map(m => ({ key: m.id, first: { label: m.name, to: '/strategy' }, card: <MomentNeed m={m} /> })),
    ...needs.proposals.map(p => ({ key: p.id, first: { label: p.text, to: '/strategy/pillars' }, card: <ProposalNeed p={p} /> })),
  ]
  const first = order[0]?.first

  const days = live ? Math.ceil((live.end - live.start) / DAY) : 0
  const stats: BriefStat[] = [
    ...(live ? [
      { label: live.name, value: fmtGoal(live, live.goal.current), unit: `of ${fmtGoal(live, live.goal.target)} ${unitOf(live)}`, sub: now < live.start ? `Starts ${fmtDate(live.start)}` : `Day ${dayOf(live, now)} of ${days}` },
      { label: 'Trajectory', value: `${traj ?? 100}%`, unit: 'of plan', sub: pace[0].toUpperCase() + pace.slice(1) },
    ] : []),
    { label: 'Pillars on target', value: onTarget, unit: `of ${pillars.length}`, sub: under ? `${behind.name} ${-behind.gap} pt under` : 'All near target' },
  ]
  return <>
    <AgentBrief agent="sage" stats={stats}
      say={<>{read[0].toUpperCase() + read.slice(1)}. {first ? <>First for you: <Link to={first.to}>{first.label}</Link>.</> : 'Nothing waits on you.'}</>} />
    <NeedsStack items={order.map(({ key, card }) => ({ key, card }))} empty="Nothing needs you here. Sage watches your campaigns, your pillars and the dates ahead." />
  </>
}

function Campaigns() {
  const { s } = useStore()
  const now = useNow()
  // Live first and large, then plans waiting, then what's done.
  const rank: Record<CampaignStatus, number> = { live: 0, brief: 1, review: 2, done: 3 }
  // Among live ones, the one running longest first (it's the one set large); the others newest first.
  const campaigns = [...s.strategy.campaigns].sort((a, b) => rank[a.status] - rank[b.status] || (a.status === 'live' ? a.start - b.start : b.start - a.start))
  const later = s.strategy.moments.filter(m => !m.status && m.start - MOMENT_LEAD > now)
  return (
    <div className="stack lg">
      <section className="stack" aria-labelledby="st-campaigns">
        <h2 id="st-campaigns" className="section-title flush">Campaigns <span className="faint num">{campaigns.length}</span></h2>
        {campaigns.length
          ? <ul className="campaigns">{campaigns.map((c, i) => <li key={c.id} className={i === 0 && c.status === 'live' ? 'wide' : ''}><CampaignCard c={c} now={now} large={i === 0 && c.status === 'live'} /></li>)}</ul>
          : <p className="muted">No campaign yet. <Link to="/strategy/new">Brief Sage</Link> to plan one.</p>}
      </section>

      <KitList />

      {later.length > 0 && (
        <section className="stack" aria-labelledby="st-later">
          <h2 id="st-later" className="section-title flush">Coming up <span className="faint num">{later.length}</span></h2>
          <section className="card sl-list"><ul className="rows">{later.map(m => <MomentRow key={m.id} m={m} />)}</ul></section>
        </section>
      )}
    </div>
  )
}

/** A campaign: status, networks, the goal and its bar, then dates and posts. The live one is large, with its curve. */
function CampaignCard({ c, now, large }: { c: Campaign; now: number; large?: boolean }) {
  const pct = Math.round((c.goal.current / c.goal.target) * 100)
  const traj = trajectoryOf(c)
  const live = c.status === 'live'
  const days = Math.ceil((c.end - c.start) / DAY)
  return (
    <Link to={`/strategy/campaigns/${c.id}`} className={`card campaign-card ${large ? 'live' : ''}`}>
      <div className="campaign-main">
        <div className="row tight">
          <Pill tone={STATUS[c.status].tone} dot={live}>{STATUS[c.status].label}</Pill>
          {offTrack(traj) && <Pill tone="caution">{traj}% of trajectory</Pill>}
          <span className="spacer" />
          <span className="row tight nowrap campaign-nets">{netsOf(c).map(n => <Net key={n} n={n} size={16} />)}</span>
        </div>
        <h3>{c.name}</h3>
        {/* A plan has a goal, not progress yet. */}
        {c.status === 'review' || c.status === 'brief'
          ? <div className="campaign-goal"><span><span className="t-sm">Goal</span> <b className="num">{fmtGoal(c, c.goal.target)}</b> <span className="t-sm">{unitOf(c)}</span></span></div>
          : <>
            <div className="campaign-goal">
              <span><b className="num">{fmtGoal(c, c.goal.current)}</b> <span className="t-sm">of {fmtGoal(c, c.goal.target)} {unitOf(c)}</span></span>
              <span className="num t-sm">{pct}%</span>
            </div>
            <GoalBar c={c} />
          </>}
        <span className="t-sm campaign-meta">{fmtRange(c.start, c.end)}{live ? (now < c.start ? ` · starts ${fmtDate(c.start)}` : ` · day ${dayOf(c, now)} of ${days}`) : ''} · {c.posts.length} posts</span>
      </div>
      {large && c.planned.length > 1 && (
        <div className="campaign-curve">
          <LineChart label={`${c.name}: planned and actual ${unitOf(c)}`} labels={dayLabels(c)} h={150}
            series={[{ name: 'Planned', data: c.planned, dashed: true, tone: 'faint' }, { name: 'Actual', data: c.actual, color: 'var(--a-sage)' }]} />
        </div>
      )}
    </Link>
  )
}

/* ---------- Needs you: one NeedCard per item (agent page layout §3) ---------- */
const Lead = ({ children }: { children: ReactNode }) => <span className="st-need-lead" aria-hidden>{children}</span>
const Open = ({ to, children }: { to: string; children: ReactNode }) => <Link to={to} className="btn sm ghost"><ArrowUpRight size={14} aria-hidden />{children}</Link>
/** Label → value pairs: enough of the thing to decide without opening it. */
const Facts = ({ rows }: { rows: [ReactNode, ReactNode][] }) => (
  <dl className="st-facts">{rows.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
)
const startsOrEnds = (x: { start: number; end: number }, now: number) => (x.start > now ? `Starts ${fmtDate(x.start)}` : `Runs until ${fmtDate(x.end)}`)
const Arrow = () => <ArrowRight size={12} className="st-arrow" aria-label="to" />

/** A Sage Desk card, decided the same way as on the Desk (`core/resolve`): recommended option first, the others after « Or ». */
function DeskNeed({ h }: { h: Handoff }) {
  const now = useNow()
  const { main, alt, later, open } = useHandoffTray(h, { primary: <><Check size={14} />Approve</> })
  return (
    <NeedCard lead={<Mark agent="sage" size="lg" />}
      title={<Link to={h.link ?? `/?card=${h.id}`}>{h.title}</Link>}
      meta={<><span>{h.topic}</span><span>Desk card</span><span>{ago(h.at, now)}</span></>}
      aside={h.urgency !== 'week' && <Pill tone="caution">Due today</Pill>}
      why={h.why}
      main={main} alt={alt} later={later} open={open}>
      <p>{h.context}</p>
      {(h.preview?.type === 'plan' || h.preview?.type === 'evidence') && <PreviewBlock h={h} />}
    </NeedCard>
  )
}

/** A plan to approve: its goal and numbers on the card. Changes and Discard (with its confirmation) live on the plan. */
function PlanNeed({ c }: { c: Campaign }) {
  const { s, d } = useStore()
  const now = useNow()
  const block = launchBlock(s, c)
  return (
    <NeedCard agent="sage" lead={<Lead><ClipboardCheck size={20} /></Lead>}
      title={<Link to={`/strategy/campaigns/${c.id}`}>{c.name}</Link>}
      meta={<><span>Plan to review</span>{c.version > 1 && <span>Version {c.version}</span>}<span>{fmtRange(c.start, c.end)}</span></>}
      aside={<span>{startsOrEnds(c, now)}</span>}
      why={block && <><Pill tone="caution"><Lock size={12} aria-hidden />Can’t launch yet</Pill>{block}</>}
      main={<Btn variant="primary" disabled={!!block} onClick={() => d({ type: 'strategy/approve', id: c.id })}><Check size={14} />Approve campaign</Btn>}
      open={<Open to={`/strategy/campaigns/${c.id}`}>Open the plan</Open>}>
      <p className="st-brief">“{c.brief}”</p>
      <Facts rows={[
        ['Goal', <><b className="num">{fmtGoal(c, c.goal.target)}</b> {unitOf(c)}</>],
        ['Posts', <span className="row tight"><b className="num">{c.posts.length}</b> in {c.phases.length} phases {netsOf(c).map(n => <Net key={n} n={n} size={16} />)}</span>],
        ['Boost budget', <b className="num">€{c.budget.toLocaleString('en-GB')}</b>],
        ...(c.diff?.length ? [[`New in version ${c.version}`, c.diff.map(x => x.text).join(' · ')] as [ReactNode, ReactNode]] : []),
      ]} />
    </NeedCard>
  )
}

/** An advocacy kit ready to go: who gets it and what they share. The rest is on its page. */
function KitNeed({ k }: { k: Kit }) {
  const { s, d } = useStore()
  const now = useNow()
  const a = audienceOf(s, k)
  const left = a.busy.length + a.pending.length
  return (
    <NeedCard agent="sage" lead={<Lead><Megaphone size={20} /></Lead>}
      title={<Link to={`/strategy/advocacy/${k.id}`}>{k.name}</Link>}
      meta={<><span>Advocacy campaign</span><span>{k.topic}</span><span>{fmtRange(k.start, k.end)}</span></>}
      aside={<span>{startsOrEnds(k, now)}</span>}
      why={k.why}
      main={<Btn variant="primary" disabled={!a.to.length} onClick={() => d({ type: 'strategy/adv/start', id: k.id })}><Send size={14} />Approve and send</Btn>}
      open={<Open to={`/strategy/advocacy/${k.id}`}>Open the campaign</Open>}>
      <Facts rows={[
        ['Advocates', <><b className="num">{a.to.length}</b> in {listNames(s, k)}{left ? ` · ${left} left out this time` : ''}</>],
        ['Posts to share', <span className="row tight"><b className="num">{k.copies.length}</b> {k.copies.map(x => <Net key={x.network} n={x.network} size={16} />)}</span>],
        ['Shares', k.url.split('?')[0]],
      ]} />
    </NeedCard>
  )
}

/** A change to a live campaign: each post before → after, or the goal before → after. */
function AdjustNeed({ c, a }: { c: Campaign; a: Adjustment }) {
  const { d } = useStore()
  const now = useNow()
  const [move, reason] = moveFirst(a.text)
  const days = Math.ceil((c.end - c.start) / DAY)
  const rows: [ReactNode, ReactNode][] = (a.moves ?? []).flatMap(m => {
    const p = c.posts.find(x => x.id === m.post)
    if (!p) return []
    // Only what changes: the network, or the post.
    return [[fmtDate(slotOf(c, p)), m.network && m.network !== p.network
      ? <span className="st-change">“{p.title}” · {NETWORK_LABEL[p.network]}<Arrow /><b>{NETWORK_LABEL[m.network]}</b></span>
      : <span className="st-change">{NETWORK_LABEL[p.network]} · “{p.title}”<Arrow /><b>“{m.title ?? p.title}”</b></span>]]
  })
  if (a.goal) rows.push(['Goal', <span className="st-change"><span className="num">{fmtGoal(c, c.goal.target)}</span><Arrow /><b className="num">{fmtGoal(c, a.goal)}</b> {unitOf(c)}</span>])
  return (
    <NeedCard agent="sage" lead={<Lead><SlidersHorizontal size={20} /></Lead>}
      title={<Link to={`/strategy/campaigns/${c.id}`}>{move.replace(/\.$/, '')}</Link>}
      meta={<><span>{c.name}</span><span>Live adjustment</span></>}
      aside={<span>Day {dayOf(c, now)} of {days}</span>}
      why={reason ? `${reason}.` : undefined}
      main={<Btn variant="primary" onClick={() => d({ type: 'strategy/adjust', id: c.id, adj: a.id, accept: true })}>Apply</Btn>}
      alt={<Btn size="sm" onClick={() => d({ type: 'strategy/adjust', id: c.id, adj: a.id, accept: false })}>Reject</Btn>}
      open={<Open to={`/strategy/campaigns/${c.id}`}>Open the campaign</Open>}>
      {rows.length > 0 && <Facts rows={rows} />}
    </NeedCard>
  )
}

/** A date worth planning for: when, the pillars, and the ideas Atlas would get. */
function MomentNeed({ m }: { m: Moment }) {
  const { d } = useStore()
  const now = useNow()
  const inDays = Math.max(0, Math.ceil((m.start - now) / DAY))
  return (
    <NeedCard agent="sage" lead={<Lead><CalendarPlus size={20} /></Lead>}
      title={m.name}
      meta={<><span>Calendar moment</span><span>{m.source}</span></>}
      aside={<span>{inDays ? `In ${inDays} day${inDays === 1 ? '' : 's'}` : 'Today'}</span>}
      why={m.why}
      main={<Btn variant="primary" onClick={() => d({ type: 'strategy/moment', id: m.id, add: true })}><CalendarPlus size={14} />Add to the calendar</Btn>}
      alt={<Btn size="sm" onClick={() => d({ type: 'strategy/moment', id: m.id, add: false })}>Not this year</Btn>}>
      <Facts rows={[
        ['When', fmtRange(m.start, m.end)],
        ['Pillars', m.pillars.join(', ')],
        ['Ideas for Atlas', <ul className="bullets">{m.ideas.map(i => <li key={i.title}>{i.title}</li>)}</ul>],
      ]} />
    </NeedCard>
  )
}

/** A change to the pillars or the cadence: each target now → proposed, with where the mix is today. */
function ProposalNeed({ p }: { p: Proposal }) {
  const { s, d } = useStore()
  const now = useNow()
  const mix = mixOf(s, now)
  const t = targetsOf(s)
  const ch = p.change ?? {}
  const rows: [ReactNode, ReactNode][] = [
    ...Object.entries(ch.pillars ?? {}).map(([name, v]): [ReactNode, ReactNode] => [name,
      <span className="st-change"><span className="num">{t.pillars.find(x => x.name === name)?.target ?? 0}%</span><Arrow /><b className="num">{v}%</b> of posts · now {mix[name] ?? 0}%</span>]),
    ...(Object.keys({ ...ch.cadence, ...ch.add }) as Network[]).map((n): [ReactNode, ReactNode] => {
      const was = t.cadence[n] ?? 0
      const to = ch.cadence?.[n] ?? was + (ch.add?.[n] ?? 0)
      return [NETWORK_LABEL[n], <span className="st-change"><span className="num">{was}</span><Arrow /><b className="num">{to}</b> posts a week</span>]
    }),
  ]
  return (
    <NeedCard agent="sage" lead={<Lead><SlidersHorizontal size={20} /></Lead>}
      title={<Link to="/strategy/pillars">{p.text}</Link>}
      meta={<><span>Pillars and cadence</span><span>Proposal</span></>}
      why={p.why}
      main={<Btn variant="primary" onClick={() => d({ type: 'strategy/proposal', id: p.id, accept: true })}>Apply</Btn>}
      alt={<Btn size="sm" onClick={() => d({ type: 'strategy/proposal', id: p.id, accept: false })}>Reject</Btn>}
      open={<Open to="/strategy/pillars">Open pillars and cadence</Open>}>
      {rows.length > 0 && <Facts rows={rows} />}
    </NeedCard>
  )
}

/** A moment further out, in « Coming up »: Sage raises it 3 weeks before; you can add it now. */
function MomentRow({ m }: { m: Moment }) {
  const { d } = useStore()
  return (
    <DecisionRow lead={<span className="sl-lead-icon" aria-hidden><CalendarPlus size={14} /></span>}
      title={<>{m.name}<span className="sl-quote">{fmtRange(m.start, m.end)}</span></>}
      line={<>
        <span>Sage raises it {fmtDate(m.start - MOMENT_LEAD)}</span>
        <span className="sl-gist">{gist(m.why)}</span>
        <Why agent="sage" title={`Why Sage raised ${m.name}`}><MomentWhy m={m} /></Why>
      </>}
      acts={<Btn size="sm" variant="ghost" onClick={() => d({ type: 'strategy/moment', id: m.id, add: true })}>Add it now</Btn>} />
  )
}

/** Behind « Why? » on a moment: Sage's reason, where it comes from, the pillars and the ideas Atlas would get. */
function MomentWhy({ m }: { m: Moment }) {
  return (
    <div className="stack">
      <p>{m.why}</p>
      <p className="faint">Source: {m.source} · {fmtRange(m.start, m.end)} · {m.pillars.join(', ')}</p>
      <div className="section-title flush">Ideas for Atlas</div>
      <ul className="bullets">{m.ideas.map(i => <li key={i.title}>{i.title}</li>)}</ul>
    </div>
  )
}

/* ---------- New brief ---------- */
const PHASES = ['Reading your last 3 launches', 'Checking pillars and cadence', 'Splitting the work between agents']
const STEP_MS = 1100
const UNIT_LABEL: Record<GoalUnit, string> = { 'pre-orders': 'pre-orders', orders: 'orders', 'sign-ups': 'sign-ups', requests: 'requests', 'new followers': 'new followers', 'revenue from social (€)': '€ revenue from social' }
const isoDay = (t: number) => new Date(t).toLocaleDateString('en-CA')
const fromIso = (v: string) => (v ? new Date(`${v}T09:00`).getTime() : undefined)

type Fields = { product: string; launch: string; target: string; unit: GoalUnit; audience: string; networks: Network[] }

/** The one question Sage asks before building, with answers in one click. */
function questionFor(gap: BriefGap, text: string, now: number): { q: string; choices: { label: string; value: Partial<BriefInput> }[]; placeholder: string } {
  if (gap === 'goal') {
    const unit: GoalUnit = /pre-?order/i.test(text) ? 'pre-orders' : /launch|bottle|jacket|ridge|fleece/i.test(text) ? 'orders' : 'sign-ups'
    return {
      q: 'What number says it worked?', placeholder: 'e.g. 500 orders',
      choices: [
        { label: `300 ${unit}`, value: { goal: { target: 300, unit } } },
        { label: `1,000 ${unit}`, value: { goal: { target: 1000, unit } } },
        { label: '€20,000 revenue from social', value: { goal: { target: 20000, unit: 'revenue from social (€)' } } },
      ],
    }
  }
  const d = new Date(now)
  const first = new Date(d.getFullYear(), d.getMonth() + 2, 1, 9).getTime()
  return {
    q: 'When does it launch?', placeholder: '',
    choices: [3, 6].map(w => ({ label: `In ${w} weeks, ${fmtDate(now + w * 7 * DAY)}`, value: { launch: now + w * 7 * DAY } })).concat([{ label: fmtDate(first), value: { launch: first } }]),
  }
}

function NewBrief() {
  const [params] = useSearchParams()
  const { s, d } = useStore()
  const now = useNow()
  const nav = useNavigate()
  const [brief, setBrief] = useState(params.get('brief') ?? '')
  const [budget, setBudget] = useState('')
  const cadence = targetsOf(s).cadence
  const [f, setF] = useState<Fields>({ product: '', launch: '', target: '', unit: 'orders', audience: '', networks: PUBLISH_NETWORKS.filter(n => (cadence[n] ?? 0) > 0) })
  const [more, setMore] = useState(false)
  const [phase, setPhase] = useState(-1)
  const [ask, setAsk] = useState<{ gap: BriefGap; input: BriefInput } | null>(null)
  const [answer, setAnswer] = useState('')
  const started = useRef(false)

  // Leaving the page while Sage is thinking cancels the plan: no campaign appears behind your back.
  const timers = useRef<number[]>([])
  useEffect(() => () => { timers.current.forEach(clearTimeout); timers.current = []; started.current = false }, [])
  const after = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))

  const fields = (): Partial<BriefInput> => ({
    product: f.product || undefined, launch: fromIso(f.launch), audience: f.audience.trim() || undefined, networks: f.networks,
    goal: +f.target ? { target: +f.target, unit: f.unit } : undefined, budget: budget ? +budget : undefined,
  })
  /** Build once nothing is missing: the last two thinking steps, then the plan. */
  const build = (input: BriefInput) => {
    setAsk(null)
    after(0, () => setPhase(1))
    after(STEP_MS, () => setPhase(2))
    after(2 * STEP_MS, () => {
      const id = uid('cmp')
      const { text, ...rest } = input
      d({ type: 'strategy/create', id, brief: text, input: rest })
      nav(`/strategy/campaigns/${id}`, { replace: true })
    })
  }
  /** Sage asks for the first thing the brief leaves out, or builds. */
  const next = (input: BriefInput) => {
    const { missing } = readBrief(input.text, now, input)
    if (missing.length) { setAnswer(''); setAsk({ gap: missing[0], input }) } else build(input)
  }
  const run = (text = brief) => {
    if (!text.trim() || started.current) return
    started.current = true
    setPhase(0)
    after(STEP_MS, () => next(readBrief(text.trim(), now, fields()).input))
  }
  const reply = (value: Partial<BriefInput>) => ask && next({ ...ask.input, ...value })
  const typed = (): Partial<BriefInput> | undefined => {
    if (!ask || !answer.trim()) return
    if (ask.gap === 'goal') { const goal = readGoal(answer); return goal && { goal } }
    const launch = readLaunch(answer, now) ?? fromIso(answer)
    return launch ? { launch } : undefined
  }

  useEffect(() => { if (params.get('auto') === '1' && params.get('brief')) run(params.get('brief')!) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const toggleNet = (n: Network) => setF(x => ({ ...x, networks: x.networks.includes(n) ? x.networks.filter(y => y !== n) : [...x.networks, n] }))
  const qa = ask && questionFor(ask.gap, ask.input.text, now)
  const typedValue = typed()

  return (
    <div className="new-brief">
      <Btn variant="ghost" size="sm" onClick={() => nav('/strategy')}><ArrowLeft size={14} />Campaigns</Btn>
      <section className="card pad-lg stack">
        <div className="row tight"><Mark agent="sage" /><b>Brief Sage</b></div>
        <p className="muted">Two or three lines are enough: what, when, and the one number that says it worked. Sage asks for what’s missing.</p>
        {phase < 0 ? (
          <form className="stack" onSubmit={e => { e.preventDefault(); run() }}>
            <div className="field">
              <label htmlFor="brief">Brief</label>
              <textarea id="brief" className="textarea" rows={4} autoFocus value={brief} onChange={e => setBrief(e.target.value)} placeholder="Launch the new Storm Jacket on March 15, goal 300 pre-orders." />
            </div>
            <button type="button" className="disclose" aria-expanded={more} aria-controls="brief-more" onClick={() => setMore(o => !o)}>
              <ChevronRight size={14} aria-hidden />More details <span className="faint">(optional)</span>
            </button>
            {more && (
              <div id="brief-more" className="brief-fields">
                <div className="field">
                  <span className="label" id="product-l">Product</span>
                  <Menu align="start" trigger={<button type="button" className="select-btn" aria-labelledby="product-l">{f.product || 'Sage picks from the brief'}<ChevronDown size={14} /></button>}
                    items={[{ label: 'Sage picks from the brief', onSelect: () => setF(x => ({ ...x, product: '' })) }, ...PRODUCT_NAMES.map(p => ({ label: p, onSelect: () => setF(x => ({ ...x, product: p })) }))]} />
                </div>
                <div className="field">
                  <label htmlFor="launch">Launch date</label>
                  <input id="launch" type="date" className="input" value={f.launch} min={isoDay(now)} onChange={e => setF(x => ({ ...x, launch: e.target.value }))} />
                </div>
                <div className="field">
                  <label htmlFor="target">Goal</label>
                  <div className="row tight nowrap">
                    <input id="target" className="input goal-input" inputMode="numeric" placeholder="300" value={f.target} onChange={e => setF(x => ({ ...x, target: e.target.value.replace(/[^\d]/g, '') }))} />
                    <Menu align="start" trigger={<button type="button" className="select-btn" aria-label="Goal unit">{UNIT_LABEL[f.unit]}<ChevronDown size={14} /></button>}
                      items={GOAL_UNITS.map(u => ({ label: UNIT_LABEL[u], onSelect: () => setF(x => ({ ...x, unit: u })) }))} />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="budget">Boost budget</label>
                  <input id="budget" className="input" inputMode="numeric" placeholder="€600" value={budget} onChange={e => setBudget(e.target.value.replace(/[^\d]/g, ''))} />
                </div>
                <div className="field span-2">
                  <label htmlFor="audience">Audience</label>
                  <input id="audience" className="input" placeholder="Sage picks it from the product and your followers" value={f.audience} onChange={e => setF(x => ({ ...x, audience: e.target.value }))} />
                </div>
                <div className="field span-2">
                  <span className="label" id="nets-l">Networks</span>
                  <div className="row tight" role="group" aria-labelledby="nets-l">
                    {PUBLISH_NETWORKS.map(n => (
                      <button key={n} type="button" className="filter net-toggle" aria-pressed={f.networks.includes(n)} aria-label={NETWORK_LABEL[n]} title={NETWORK_LABEL[n]} onClick={() => toggleNet(n)}><Net n={n} /></button>
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div className="row">
              <Btn variant="primary" type="submit" disabled={!brief.trim() || (more && !f.networks.length)}><ClipboardCheck size={14} />Build the plan</Btn>
              <span className="faint">{more && !f.networks.length ? 'Pick at least one network.' : 'Sage drafts it. Nothing goes live until you approve.'}</span>
            </div>
            <div className="row tight examples">
              <span className="faint">Try:</span>
              {['Launch the new Storm Jacket on March 15, goal 300 pre-orders.', 'Repair Week in January: 1,000 repair requests.', 'Summit Bottle back-to-school push in September, 2,000 orders.'].map(x => (
                <button key={x} type="button" className="filter" onClick={() => setBrief(x)}>{x}</button>
              ))}
            </div>
          </form>
        ) : (
          <div className="sage-thinking" role="status">
            <blockquote>“{brief}”</blockquote>
            <ol>
              {PHASES.map((p, i) => (
                <li key={p} className={i < phase || (i === 0 && ask) ? 'done' : i === phase && !ask ? 'now' : ''}>
                  {i < phase || (i === 0 && ask) ? <Check size={14} /> : i === phase && !ask ? <Thinking label={p} /> : <span className="faint">{p}</span>}
                  {(i < phase || (i === 0 && ask)) && <span>{p}</span>}
                  {i === 0 && qa && (
                    <form className="sage-ask" onSubmit={e => { e.preventDefault(); if (typedValue) reply(typedValue) }}>
                      <p className="row tight"><Mark agent="sage" /><b>{qa.q}</b></p>
                      <ol className="options">
                        {qa.choices.map((c, n) => (
                          <li key={c.label}><button type="button" className={`choice ${n === 0 ? 'rec' : ''}`} autoFocus={n === 0} onClick={() => reply(c.value)}>
                            <span className="kbd">{n + 1}</span><span className="choice-label">{c.label}</span><ArrowRight size={16} className="go" aria-hidden />
                          </button></li>
                        ))}
                      </ol>
                      <div className="row tight nowrap">
                        <label htmlFor="sage-answer" className="sr-only">Your answer</label>
                        {ask!.gap === 'launch'
                          ? <input id="sage-answer" type="date" className="input mw-220" min={isoDay(now)} value={answer} onChange={e => setAnswer(e.target.value)} />
                          : <input id="sage-answer" className="input mw-220" placeholder={qa.placeholder} value={answer} onChange={e => setAnswer(e.target.value)} />}
                        <Btn size="sm" type="submit" disabled={!typedValue}>Use this</Btn>
                        <Btn size="sm" variant="ghost" onClick={() => build(ask!.input)}>Let Sage decide</Btn>
                      </div>
                    </form>
                  )}
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>
    </div>
  )
}

/* ---------- Campaign ---------- */
function CampaignView() {
  const { id } = useParams()
  const { s, d } = useStore()
  const now = useNow()
  const nav = useNavigate()
  const [changes, setChanges] = useState(false)
  const [note, setNote] = useState('')
  const [discard, setDiscard] = useState(false)
  const c = s.strategy.campaigns.find(x => x.id === id)
  if (!c) return <Empty title="This campaign doesn’t exist" body="It may have been discarded." action={<Btn onClick={() => nav('/strategy')}>All campaigns</Btn>} />
  const dayN = Math.max(1, Math.ceil((now - c.start) / DAY))
  const days = Math.ceil((c.end - c.start) / DAY)
  const pct = Math.round((c.goal.current / c.goal.target) * 100)
  const expected = c.planned[Math.min(c.planned.length - 1, c.actual.length - 1)] ?? 0
  const block = c.status === 'review' ? launchBlock(s, c) : undefined

  return (
    <div className="stack lg">
      <Btn variant="ghost" size="sm" onClick={() => nav('/strategy')} className="self-start"><ArrowLeft size={14} />Campaigns</Btn>
      <header className="campaign-head">
        <div>
          <div className="row tight"><Pill tone={STATUS[c.status].tone} dot={c.status === 'live'}>{STATUS[c.status].label}</Pill><span className="mono faint">{fmtDate(c.start)} – {fmtDate(c.end)}{c.version > 1 ? ` · version ${c.version}` : ''}</span></div>
          <h1>{c.name}</h1>
          <p className="muted brief-quote">“{c.brief}”</p>
          {c.assumptions && <p className="assumptions"><b>Sage assumed</b>{c.assumptions.map(x => <span key={x}>{x}</span>)}</p>}
        </div>
        {c.status === 'review' && (
          <div className="row">
            {/* In a page header the suggestion takes the primary's place on the right; your answers sit to its left, the refusal outermost (matrix §18). */}
            <Btn variant="ghost" onClick={() => setDiscard(true)}><Trash2 size={14} />Discard</Btn>
            <Btn onClick={() => setChanges(o => !o)}>Request changes</Btn>
            <Suggests agent="sage"><Btn variant="primary" disabled={!!block} aria-describedby={block ? 'launch-block' : undefined} onClick={() => d({ type: 'strategy/approve', id: c.id })}><Check size={14} />Approve campaign</Btn></Suggests>
          </div>
        )}
      </header>

      {block && <p id="launch-block" className="launch-block"><Lock size={14} aria-hidden />{block}</p>}

      {changes && c.status === 'review' && (
        <form className="card pad stack" onSubmit={e => { e.preventDefault(); if (note.trim()) { d({ type: 'strategy/changes', id: c.id, feedback: note.trim() }); setNote(''); setChanges(false) } }}>
          <label htmlFor="changes" className="side-label">What should Sage change?</label>
          <textarea id="changes" className="textarea" rows={3} autoFocus value={note} onChange={e => setNote(e.target.value)} placeholder="More TikTok, less budget, and no mention of price." />
          <div className="row"><Btn variant="primary" type="submit" disabled={!note.trim()}>Send to Sage</Btn><Btn variant="ghost" onClick={() => setChanges(false)}>Cancel</Btn></div>
        </form>
      )}

      {c.diff && c.status === 'review' && (
        <section className="card pad diff">
          <div className="section-title"><Mark agent="sage" />What changed in version {c.version}</div>
          <ul>{c.diff.map((x, i) => <li key={i} className={x.kind}><span className="diff-kind">{x.kind === 'added' ? 'Added' : x.kind === 'removed' ? 'Removed' : 'Changed'}</span>{x.text}</li>)}</ul>
        </section>
      )}

      {/* Work on the left (where it stands, what Sage changes, the posts), the brief it answers to on the right. */}
      <div className="campaign-grid">
        <div className="stack lg">
          {c.status !== 'review' && (
            <section className="card pad progress-card">
              <div className="progress-top">
                <div className="stat">
                  <b className="num">{fmtGoal(c, c.goal.current)} <span className="faint">of {fmtGoal(c, c.goal.target)}</span></b>
                  <span className="label">{c.goal.label.replace(' (€)', '')} · {pct}% of goal{c.status === 'live' ? ` · day ${Math.min(dayN, days)} of ${days}` : ''}</span>
                </div>
                {c.status === 'live' && expected > 0 && (
                  <Pill tone={c.goal.current >= expected ? 'ok' : 'caution'}>{Math.round((c.goal.current / expected) * 100)}% of trajectory</Pill>
                )}
              </div>
              <GoalBar c={c} />
              <LineChart label="Plan versus actual" labels={dayLabels(c)} h={180}
                series={[{ name: 'Planned', data: c.planned, dashed: true, tone: 'faint' }, { name: 'Actual', data: c.actual, color: 'var(--a-sage)' }]} />
            </section>
          )}

          {c.status === 'live' && c.adjustments.length > 0 && (
            <section className="card">
              <div className="card-head"><h2 className="row tight"><Mark agent="sage" />Sage’s adjustments</h2></div>
              <ul className="rows">
                {c.adjustments.map(a => (
                  <li key={a.id} className="adjust">
                    <p>{a.text}</p>
                    {a.status === 'proposed' ? (
                      <div className="row nowrap">
                        <div className="suggests-acts"><Btn size="sm" onClick={() => d({ type: 'strategy/adjust', id: c.id, adj: a.id, accept: true })}>Apply</Btn></div>
                        <Btn size="sm" variant="ghost" onClick={() => d({ type: 'strategy/adjust', id: c.id, adj: a.id, accept: false })}>Reject</Btn>
                      </div>
                    ) : a.status === 'accepted' ? <Pill tone="ok">Applied</Pill> : <Reopen label="Rejected" onUndo={() => d({ type: 'strategy/reopen', id: c.id, adj: a.id })} />}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {c.recap && (
            <section className="card pad recap">
              <div className="section-title"><Mark agent={c.recapBy ?? 'iris'} />{c.recapBy === 'sage' ? 'Recap by Sage, with Iris’s numbers' : 'Recap by Iris'}</div>
              {c.recap.map(p => <p key={p}>{p}</p>)}
              {c.reportId && <Link to={`/insights/reports/${c.reportId}`} className="btn sm">Full recap</Link>}
            </section>
          )}

          <PlanCard c={c} now={now} />
        </div>

        <aside className="stack lg">
          <section className="card pad brief-card">
            <div>
              <div className="section-title">Goal</div>
              <p className="goal-big"><b className="num">{fmtGoal(c, c.goal.target)}</b> {c.goal.label.replace(' (€)', '')}</p>
              <ul className="bullets">{c.kpis.map(k => <li key={k}>{k}</li>)}</ul>
              <p className="budget">Boost budget <b className="num">€{c.budget.toLocaleString('en-GB')}</b></p>
            </div>
            <div>
              <div className="section-title">Key messages</div>
              <ul className="bullets">{c.messages.map(m => <li key={m}>{m}</li>)}</ul>
            </div>
            <div>
              <div className="section-title">Audience</div>
              <p className="muted">{c.audience}</p>
            </div>
            {c.risks.length > 0 && (
              <div>
                <div className="section-title">Risks Sage sees</div>
                <ul className="bullets">{c.risks.map(r => <li key={r}>{r}</li>)}</ul>
              </div>
            )}
          </section>
          {c.status !== 'review' && <LabelCard c={c} />}
        </aside>
      </div>

      <section className="card pad">
        <div className="section-title">Who does what <span className="faint">· drag a task to reassign it</span></div>
        <DelegateBoard c={c} />
      </section>

      <Modal open={discard} onOpenChange={setDiscard} title={`Discard ${c.name}?`} footer={<><span className="spacer" /><Btn variant="ghost" onClick={() => setDiscard(false)}>Keep it</Btn><Btn variant="danger" onClick={() => { d({ type: 'strategy/discard', id: c.id }); nav('/strategy') }}>Discard plan</Btn></>}>
        <p className="muted">The plan and its Desk card go away. You can undo it from the journal for 10 minutes.</p>
      </Modal>
    </div>
  )
}

/** The campaign's label, shared by Atlas's posts and Nova's conversations. */
function LabelCard({ c }: { c: Campaign }) {
  const { s, d } = useStore()
  const st = labelStats(s, c)
  return (
    <section className="card pad stack">
      <div className="section-title flush">Campaign label <span className="faint">· shared by Atlas and Nova</span></div>
      <p className="row tight"><Pill>{c.name}</Pill><span>{st.posts} post{st.posts === 1 ? '' : 's'} in Atlas’s calendar ({st.published} published) · {st.convs} conversation{st.convs === 1 ? '' : 's'} in the Inbox</span></p>
      {st.latest && <p className="muted">Latest: {st.latest.author}, “{st.latest.text}”</p>}
      {st.rule
        ? <p className="faint">Nova labels every new conversation that mentions {labelWords(c).map(w => `“${w}”`).join(', ')}.</p>
        : <div className="row"><Btn size="sm" onClick={() => d({ type: 'strategy/label', id: c.id })}>Ask Nova to label conversations</Btn><span className="faint">Through an Inbox rule you can edit or undo.</span></div>}
      <div className="row tight"><Link to="/publishing/calendar" className="btn sm ghost">Posts in the calendar</Link><Link to={`/inbox?label=${encodeURIComponent(c.name)}`} className="btn sm ghost">Conversations in the Inbox</Link></div>
    </section>
  )
}

/** The posts, phase by phase: each phase says when it runs and what it's for, then lists its posts in date order. */
function PlanCard({ c, now }: { c: Campaign; now: number }) {
  const live = c.status === 'live'
  return (
    <section className="card">
      <div className="card-head">
        <h2>Plan <span className="faint num">{c.posts.length} posts</span></h2>
        {live && <Link to="/publishing/calendar" className="btn sm ghost">See them in Atlas’s calendar</Link>}
      </div>
      <div className="plan-phases">
        {c.phases.map(ph => {
          const posts = c.posts.filter(p => p.phase === ph.name).sort((a, b) => a.day - b.day)
          const current = live && now >= ph.start && now <= ph.end
          return (
            <section key={ph.name} className="phase" aria-label={`${ph.name}, ${fmtRange(ph.start, ph.end)}`}>
              <div className="phase-head">
                <h3>{ph.name}</h3>
                <span className="mono faint">{fmtRange(ph.start, ph.end)}</span>
                {current && <Pill dot>Now</Pill>}
                <span className="spacer" />
                <span className="faint">{posts.length} post{posts.length === 1 ? '' : 's'}</span>
              </div>
              <p className="muted phase-sum">{ph.summary}</p>
              {posts.length > 0 && (
                <ul className="phase-posts">
                  {posts.map(p => (
                    <li key={p.id}>
                      <Net n={p.network} />
                      <span>{p.title}</span>
                      <span className="mono faint">{fmtDate(c.base + p.day * DAY)}</span>
                      {p.published ? <Check size={14} className="ok" aria-label="Published" /> : <span aria-hidden />}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </div>
    </section>
  )
}

/** Tasks in one column per agent. Drag between columns, or use the menu (keyboard). */
function DelegateBoard({ c }: { c: Campaign }) {
  const { d } = useStore()
  const [over, setOver] = useState<AgentId | null>(null)
  const move = (task: string, agent: AgentId) => d({ type: 'strategy/reassign', id: c.id, task, agent })
  return (
    <div className="delegate">
      {AGENTS.map(a => {
        const tasks = c.tasks.filter(t => t.agent === a.id)
        return (
          <div key={a.id} className={`dcol ${over === a.id ? 'over' : ''}`}
            onDragOver={e => { e.preventDefault(); setOver(a.id) }} onDragLeave={() => setOver(null)}
            onDrop={e => { e.preventDefault(); setOver(null); const t = e.dataTransfer.getData('text/plain'); if (t) move(t, a.id) }}>
            <h3><Mark agent={a.id} />{a.name}<span className="faint num">{tasks.length}</span></h3>
            {tasks.map(t => (
              <div key={t.id} className="dtask" draggable onDragStart={e => e.dataTransfer.setData('text/plain', t.id)}>
                <span>{t.label}</span>
                <div className="row tight">
                  <span className={`tstatus ${t.status}`}>{t.status === 'todo' ? 'To do' : t.status === 'doing' ? 'In progress' : 'Done'}</span>
                  <span className="spacer" />
                  <Menu trigger={<Btn size="xs" variant="ghost" aria-label={`Move “${t.label}”`}>Move</Btn>}
                    items={[{ heading: 'Move to' }, ...AGENTS.filter(x => x.id !== a.id).map(x => ({ label: x.name, icon: <Mark agent={x.id} />, onSelect: () => move(t.id, x.id) }))]} />
                </div>
              </div>
            ))}
            {!tasks.length && <div className="dempty">Drop a task here</div>}
          </div>
        )
      })}
    </div>
  )
}

/* ---------- Pillars and cadence ---------- */

/** Sam edits the shares and descriptions; Sage checks the sum and says what it means in posts a week. */
function PillarEditor({ draft, onChange, onDone }: { draft: Pillar[]; onChange: (p: Pillar[]) => void; onDone: () => void }) {
  const { s, d } = useStore()
  const check = pillarCheck(s, draft)
  const set = (id: string, patch: Partial<Pillar>) => onChange(draft.map(p => (p.id === id ? { ...p, ...patch } : p)))
  return (
    <form className="pillar-edit" onSubmit={e => { e.preventDefault(); if (check.ok) { d({ type: 'strategy/pillars', pillars: draft }); onDone() } }}>
      <table className="table">
        <thead><tr><th>Pillar</th><th className="r">Target</th><th>Description</th></tr></thead>
        <tbody>
          {draft.map(p => (
            <tr key={p.id}>
              <td><input className="input" aria-label="Pillar name" placeholder="New pillar" value={p.name} onChange={e => set(p.id, { name: e.target.value })} /></td>
              <td className="r">
                <span className="row tight nowrap pct-input">
                  <input className="input" type="number" min={0} max={100} step={5} aria-label={`${p.name || 'New pillar'} target share`} value={Number.isFinite(p.target) ? p.target : ''} onChange={e => set(p.id, { target: e.target.value === '' ? NaN : +e.target.value })} />%
                </span>
              </td>
              <td><input className="input" aria-label={`${p.name || 'New pillar'} description`} value={p.desc} onChange={e => set(p.id, { desc: e.target.value })} /></td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td colSpan={3}><Btn size="sm" variant="ghost" onClick={() => onChange([...draft, { id: uid('p'), name: '', desc: '', target: 0 }])}><Plus size={14} />Add a pillar</Btn></td></tr><tr><td>Total</td><td className={`r num ${check.total === 100 ? '' : 'warn'}`}>{check.total}%</td><td /></tr></tfoot>
      </table>
      <div className="sage-check" aria-live="polite">
        <Mark agent="sage" />
        <p>{check.issues[0] ?? (check.impact.length ? `${check.impact.join('. ')}. Atlas plans to it from next week.` : 'Change a share or a description and I’ll check it.')}</p>
      </div>
      <div className="row">
        <Btn variant="primary" type="submit" disabled={!check.ok}>Apply</Btn>
        <Btn variant="ghost" onClick={onDone}>Cancel</Btn>
      </div>
    </form>
  )
}
function Pillars() {
  const { s, d } = useStore()
  const [edit, setEdit] = useState<Pillar[] | null>(null)
  const now = useNow()
  const mix = mixOf(s, now)
  const week = lastWeekOf(s, now)
  const repair = accountLastWeek(s, 'ig-repair', now)
  const decided = s.strategy.proposals.filter(p => p.status !== 'proposed')
  return (
    <div className="stack lg">
      <div className="grid-2 pillars-grid">
        <section className={`card pad ${edit ? 'span-all' : ''}`}>
          <div className="row between">
            <div className="section-title flush">Editorial pillars <span className="faint">· share of posts, last 30 days</span></div>
            {edit ? null : (
              <div className="row tight">
                <span className="row tight faint lock-note"><Lock size={14} />Sage suggests, you decide</span>
                <Btn size="sm" onClick={() => setEdit(structuredClone(s.strategy.pillars))}><Pencil size={14} />Edit pillars</Btn>
              </div>
            )}
          </div>
          {edit && <PillarEditor draft={edit} onChange={setEdit} onDone={() => setEdit(null)} />}
          <div className="pillars" hidden={!!edit}>
            {s.strategy.pillars.map(p => {
              const actual = mix[p.name] ?? 0
              const off = actual - p.target
              return (
                <div key={p.id} className="pillar">
                  <div className="row between">
                    <b>{p.name}</b>
                    <span className="num">{actual}% <span className="faint">of posts · target {p.target}%</span></span>
                  </div>
                  <p className="faint">{p.desc}</p>
                  <PillarBar name={p.name} actual={actual} target={p.target} />
                  {Math.abs(off) > 5 && <span className="off-target">{Math.abs(off)} pt {off > 0 ? 'over' : 'under'} target</span>}
                </div>
              )
            })}
          </div>
        </section>
        <section className="card">
          <div className="card-head"><h2>Cadence per week</h2><span className="faint">Atlas plans to these targets</span></div>
          <table className="table">
            <thead><tr><th>Network</th><th className="r">Last 7 days</th><th className="r">Target</th></tr></thead>
            <tbody>
              {s.strategy.cadence.map(c => (
                <tr key={c.network}>
                  <td><span className="row tight nowrap"><Net n={c.network} size={20} />{NETWORK_LABEL[c.network]}</span></td>
                  <td className="r">
                    <span className="num">{week[c.network] ?? 0}</span>{(week[c.network] ?? 0) < c.target && <span className="off-target"> · {c.target - (week[c.network] ?? 0)} short</span>}
                    {c.network === 'instagram' && repair > 0 && <span className="faint t-xs cad-incl">incl. {repair} on Fernway Repair</span>}
                  </td>
                  <td className="r">
                    <span className="stepper">
                      <Btn size="xs" variant="ghost" icon aria-label={`Lower ${NETWORK_LABEL[c.network]} target`} onClick={() => d({ type: 'strategy/cadence', network: c.network, target: c.target - 1 })}><Minus size={12} /></Btn>
                      <b className="num">{c.target}</b>
                      <Btn size="xs" variant="ghost" icon aria-label={`Raise ${NETWORK_LABEL[c.network]} target`} onClick={() => d({ type: 'strategy/cadence', network: c.network, target: c.target + 1 })}><Plus size={12} /></Btn>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      {/* Open proposals are decided in Needs you, above the tabs; here, what you already decided, with its Undo. */}
      {decided.length > 0 && <section className="stack" aria-labelledby="st-props">
        <h2 id="st-props" className="section-title flush"><Mark agent="sage" />Sage’s proposals you decided</h2>
        <section className="card sl-list">
        <ul className="rows">
          {decided.map(p => (
            <DecisionRow key={p.id} lead={<Mark agent="sage" />} title={p.text}
              line={<><span className="sl-gist">{gist(p.why)}</span>{gist(p.why) !== p.why && <Why agent="sage" title="Why Sage proposed it">{p.why}</Why>}</>}
              acts={p.status === 'accepted' ? <Pill tone="ok">Applied</Pill> : <Reopen label="Rejected" onUndo={() => d({ type: 'strategy/reopen', id: p.id })} />} />
          ))}
        </ul>
      </section></section>}
    </div>
  )
}
