import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { type LucideIcon, ArrowRight, ArrowUpRight, CalendarPlus, Check, ChevronDown, ChevronRight, ClipboardCheck, Lock, Megaphone, Minus, Pencil, Plus, Send, SlidersHorizontal, Trash2 } from 'lucide-react'
import type { AgentId, Handoff, Network } from '../../app/types'
import { useNow, useStore } from '../../app/store'
import { uid } from '../../app/core'
import { DAY, ago } from '../../app/time'
import { AGENTS, NETWORK_LABEL } from '../../data/agents'
import { GOAL_UNITS, MOMENT_LEAD, PRODUCT_NAMES, readBrief, readGoal, readLaunch, type BriefGap, type BriefInput, type Adjustment, type Campaign, type CampaignStatus, type GoalUnit, type Moment, type Pillar, type Proposal } from '../../data/strategy'
import { PUBLISH_NETWORKS } from '../../data/publishing'
import { accountLastWeek, dayLabels, labelStats, labelWords, lastWeekOf, launchBlock, mixOf, pillarCheck, pillarStatus, slotOf, strategyNeeds, targetsOf } from './slice'
import { Btn, BtnLink, Choice, Empty, Field, Mark, Meta, Meter, Metrics, MoreMenu, Net, PageHead, Pill, SectionHead, Select, Suggests, Tabs, Thinking, Tip, Toggles, TopicIcon, plural } from '../../ui'
import { Reopen } from '../../ui/Feedback'
import { DecisionRow, useHandoffTray } from '../../ui/Decisions'
import { Ask, Props, type Prop } from '../../ui/ObjectPanel'
import { PreviewBlock } from '../desk/parts'
import { AgentBrief, NeedCard, NeedsStack, type BriefStat } from '../../ui/AgentPage'
import { gist } from '../../ui/gist'
import { LineChart } from '../../ui/charts'
import { InfoPop, MoreInfo, Why } from '../../ui/More'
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
const cap = (t: string) => t[0].toUpperCase() + t.slice(1)

export default function StrategyPage() {
  const loc = useLocation()
  const nav = useNavigate()
  const [, , seg = '', sub] = loc.pathname.split('/')
  const tab = seg === 'pillars' ? 'pillars' : seg === 'advocates' ? 'advocates' : 'campaigns'
  // An object (a campaign, a kit) or the new brief has the page to itself: its own PageHead with « ← Campaigns », no module tabs.
  const object = seg === 'new' || seg === 'advocacy' || (seg === 'campaigns' && !!sub)
  return (
    <div className="page strategy">
      {!object && <>
        <PageHead agent="sage" title="Strategy">
          {/* A routine list CTA (blue), tied to the Campaigns tab: on Pillars it would compete with Edit pillars. */}
          {tab === 'campaigns' && <Btn variant="primary" className="blue" onClick={() => nav('/strategy/new')}><Plus size={14} />New campaign brief</Btn>}
        </PageHead>
        <SageDay />
        <Tabs value={tab} onChange={v => nav(v === 'campaigns' ? '/strategy' : `/strategy/${v}`)} items={[{ value: 'campaigns', label: 'Campaigns' }, { value: 'advocates', label: 'Advocates' }, { value: 'pillars', label: 'Pillars and cadence' }]} />
      </>}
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

/* ---------- Pace: one rule for the brief, the campaign cards and the campaign ---------- */
const expectedOf = (c: Campaign) => c.planned[Math.min(c.planned.length - 1, c.actual.length - 1)] ?? 0
const trajectoryOf = (c: Campaign) => {
  const expected = expectedOf(c)
  return c.status === 'live' && expected > 0 ? Math.round((c.goal.current / expected) * 100) : undefined
}
/** A live campaign within 85–120 % of its plan is on plan; outside, either way, it's off (caution, never red or green). */
function paceOf(c: Campaign) {
  const pct = trajectoryOf(c)
  if (pct === undefined) return undefined
  return { pct, off: pct < 85 || pct > 120, word: pct < 85 ? 'behind plan' : pct > 120 ? 'ahead of plan' : 'on plan' }
}
const PacePill = ({ c }: { c: Campaign }) => {
  const p = paceOf(c)
  return p ? <Pill tone={p.off ? 'caution' : 'ok'}>{p.pct}% of trajectory</Pill> : null
}
const unitOf = (c: Campaign) => c.goal.label.replace(' (€)', '')
const netsOf = (c: Campaign) => [...new Set(c.posts.map(p => p.network))]
const dayOf = (c: Campaign, now: number) => Math.min(Math.ceil((c.end - c.start) / DAY), Math.max(1, Math.ceil((now - c.start) / DAY)))
const lengthOf = (c: { start: number; end: number }) => Math.ceil((c.end - c.start) / DAY)
const dayLine = (c: Campaign, now: number) => (now < c.start ? `Starts ${fmtDate(c.start)}` : `Day ${dayOf(c, now)} of ${lengthOf(c)}`)

/** Progress toward the goal, with a tick where the plan expects it to be today. */
function GoalMeter({ c }: { c: Campaign }) {
  return <Meter value={c.goal.current} max={c.goal.target} target={c.status === 'live' && expectedOf(c) > 0 ? expectedOf(c) : undefined} tone={paceOf(c)?.off ? 'caution' : undefined}
    label={`${c.name}: ${Math.round((c.goal.current / c.goal.target) * 100)}% of goal`} />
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
  const pace = live && paceOf(live)
  const read = [live && `${live.name} is ${pace ? pace.word : 'live'}`, under ? `${behind.name} is ${-behind.gap} pt under target` : 'every pillar is near its target'].filter(Boolean).join(', and ')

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

  const stats: BriefStat[] = [
    ...(live ? [
      { label: live.name, value: fmtGoal(live, live.goal.current), unit: `of ${fmtGoal(live, live.goal.target)} ${unitOf(live)}`, sub: dayLine(live, now) },
      { label: 'Trajectory', value: `${pace ? pace.pct : 100}%`, unit: 'of plan', sub: cap(pace ? pace.word : 'on plan') },
    ] : []),
    { label: 'Pillars on target', value: onTarget, unit: `of ${pillars.length}`, sub: under ? `${behind.name} ${-behind.gap} pt under` : 'All near target' },
  ]
  return <>
    <AgentBrief agent="sage" stats={stats}
      say={<>{cap(read)}. {first ? <>First for you: <Link to={first.to}>{first.label}</Link>.</> : 'Nothing waits on you.'}</>} />
    <NeedsStack items={order.map(({ key, card }) => ({ key, card }))} empty="Nothing needs you here. Sage watches your campaigns, your pillars and the dates ahead." />
  </>
}

function Campaigns() {
  const { s } = useStore()
  const now = useNow()
  const [showLater, setShowLater] = useState(false)
  // Live first and large, then plans waiting, then what's done.
  const rank: Record<CampaignStatus, number> = { live: 0, brief: 1, review: 2, done: 3 }
  // Among live ones, the one running longest first (it's the one set large); the others newest first.
  const campaigns = [...s.strategy.campaigns].sort((a, b) => rank[a.status] - rank[b.status] || (a.status === 'live' ? a.start - b.start : b.start - a.start))
  const later = s.strategy.moments.filter(m => !m.status && m.start - MOMENT_LEAD > now)
  return (
    <div className="stack lg">
      <section aria-labelledby="st-campaigns">
        <SectionHead id="st-campaigns" title="Campaigns" count={campaigns.length} />
        {campaigns.length
          ? <ul className="campaigns">{campaigns.map((c, i) => <li key={c.id} className={i === 0 && c.status === 'live' ? 'wide' : ''}><CampaignCard c={c} now={now} large={i === 0 && c.status === 'live'} /></li>)}</ul>
          : <Empty inline title="No campaign yet." body="Brief Sage and it drafts the plan." action={<BtnLink to="/strategy/new" size="sm" variant="ghost">Brief Sage</BtnLink>} />}
      </section>

      <KitList />

      {/* Dates further out than 3 weeks: Sage raises each one in Needs you when it's time; they wait folded here. */}
      {later.length > 0 && (
        <section aria-labelledby="st-later">
          <SectionHead id="st-later" title="Coming up" count={later.length}
            action={<Btn size="sm" variant="ghost" aria-expanded={showLater} aria-controls="st-later-list" onClick={() => setShowLater(o => !o)}>{showLater ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}{showLater ? 'Hide' : 'Show'} the dates</Btn>} />
          <div id="st-later-list" className="card sl-list" hidden={!showLater}><ul className="rows">{later.map(m => <MomentRow key={m.id} m={m} />)}</ul></div>
        </section>
      )}
    </div>
  )
}

/** A campaign: status, networks, the goal and its meter, then dates and posts. The live one is large, with its curve. */
function CampaignCard({ c, now, large }: { c: Campaign; now: number; large?: boolean }) {
  const pct = Math.round((c.goal.current / c.goal.target) * 100)
  const live = c.status === 'live'
  const planned = c.status === 'review' || c.status === 'brief'
  return (
    <Link to={`/strategy/campaigns/${c.id}`} className={`card campaign-card ${large ? 'live' : ''}`}>
      <div className="campaign-main">
        <div className="row tight">
          <Pill tone={STATUS[c.status].tone} dot={live}>{STATUS[c.status].label}</Pill>
          {paceOf(c)?.off && <PacePill c={c} />}
          <span className="spacer" />
          <span className="row tight nowrap">{netsOf(c).map(n => <Net16 key={n} n={n} />)}</span>
        </div>
        <h3>{c.name}</h3>
        {/* A plan has a goal, not progress yet. */}
        {planned
          ? <Metrics items={[{ label: 'Goal', value: fmtGoal(c, c.goal.target), note: unitOf(c) }]} />
          : <>
            <Metrics size={large ? 'lg' : undefined} items={[{ label: cap(unitOf(c)), value: fmtGoal(c, c.goal.current), note: `of ${fmtGoal(c, c.goal.target)} · ${pct}% of goal` }]} />
            <GoalMeter c={c} />
          </>}
        <Meta items={[fmtRange(c.start, c.end), live && dayLine(c, now), plural(c.posts.length, 'post')]} />
      </div>
      {large && c.planned.length > 1 && (
        <LineChart label={`${c.name}: planned and actual ${unitOf(c)}`} labels={dayLabels(c)} h={150}
          series={[{ name: 'Planned', data: c.planned, dashed: true, tone: 'faint' }, { name: 'Actual', data: c.actual, color: 'var(--a-sage)' }]} />
      )}
    </Link>
  )
}
const Net16 = ({ n }: { n: Network }) => <Net n={n} size={16} />

/* ---------- Needs you: one NeedCard per item (agent page layout §3) ---------- */
/** The kind of item, on Sage's wash (matrix §10): the same lead on every card of the pile. */
const Lead = ({ icon }: { icon: LucideIcon }) => <TopicIcon agent="sage" icon={icon} size={44} />
const Open = ({ to, children }: { to: string; children: ReactNode }) => <BtnLink to={to} size="sm" variant="ghost"><ArrowUpRight size={14} aria-hidden />{children}</BtnLink>
/** The agent's reason: its gist on the card, the whole of it behind « Why? » (matrix §13). */
const Reason = ({ text, title, children, agent = 'sage' }: { text: string; title: string; children?: ReactNode; agent?: AgentId }) => {
  const short = gist(text)
  return <><span>{short}</span>{(children || short !== text) && <Why agent={agent} title={title}>{children ?? <p>{text}</p>}</Why>}</>
}
const startsOrEnds = (x: { start: number; end: number }, now: number) => (x.start > now ? `Starts ${fmtDate(x.start)}` : `Runs until ${fmtDate(x.end)}`)
const Arrow = () => <ArrowRight size={12} className="st-arrow" aria-label="to" />
const rowsOf = (rows: [ReactNode, ReactNode][]): Prop[] => rows.map(([label, value]) => ({ label, value }))

/** A Sage Desk card, decided the same way as on the Desk (`core/resolve`): recommended option first, the others after « Or ». */
function DeskNeed({ h }: { h: Handoff }) {
  const now = useNow()
  const { main, alt, open } = useHandoffTray(h, { primary: <><Check size={14} />Approve</> })
  return (
    <NeedCard lead={<TopicIcon agent={h.agent} kind={h.kind} topic={h.topic} size={44} />}
      title={<Link to={h.link ?? `/?card=${h.id}`}>{h.title}</Link>}
      meta={<><span>{h.topic}</span><span>Desk card</span><span>{ago(h.at, now)}</span></>}
      aside={h.urgency !== 'week' && <Pill tone="caution">Due today</Pill>}
      why={h.why && <Reason agent={h.agent} text={h.why} title="Why it needs you" />}
      main={main} alt={alt} open={open}>
      <p>{h.context}</p>
      {(h.preview?.type === 'plan' || h.preview?.type === 'evidence') && <PreviewBlock h={h} />}
    </NeedCard>
  )
}

/** A launch Sage can't make: said with the button it blocks, never folded (matrix §8). */
const Blocked = ({ id, children }: { id?: string; children: ReactNode }) => <span id={id} className="st-blocked"><Pill tone="alert"><Lock size={12} aria-hidden />Can’t launch yet</Pill><span>{children}</span></span>

/** A plan to approve: its goal and posts on the card. Budget, changes and Discard live on the plan. */
function PlanNeed({ c }: { c: Campaign }) {
  const { s, d } = useStore()
  const now = useNow()
  const block = launchBlock(s, c)
  return (
    <NeedCard agent="sage" lead={<Lead icon={ClipboardCheck} />}
      title={<Link to={`/strategy/campaigns/${c.id}`}>{c.name}</Link>}
      meta={<><span>Plan to review</span>{c.version > 1 && <span>Version {c.version}</span>}<span>{fmtRange(c.start, c.end)}</span></>}
      aside={<span>{startsOrEnds(c, now)}</span>}
      why={block && <Blocked>{block}</Blocked>}
      main={<Btn variant="primary" disabled={!!block} onClick={() => d({ type: 'strategy/approve', id: c.id })}><Check size={14} />Approve campaign</Btn>}
      open={<Open to={`/strategy/campaigns/${c.id}`}>Open the plan</Open>}>
      <p className="st-brief">“{c.brief}”</p>
      <Props label="The plan" rows={rowsOf([
        ['Goal', <><b className="num">{fmtGoal(c, c.goal.target)}</b> {unitOf(c)}</>],
        ['Posts', <><b className="num">{c.posts.length}</b> in {c.phases.length} phases {netsOf(c).map(n => <Net16 key={n} n={n} />)}</>],
      ])} />
    </NeedCard>
  )
}

/** An advocacy kit ready to go: who gets it and what they share. The link and the rest are on its page. */
function KitNeed({ k }: { k: Kit }) {
  const { s, d } = useStore()
  const now = useNow()
  const a = audienceOf(s, k)
  const left = a.busy.length + a.pending.length
  return (
    <NeedCard agent="sage" lead={<Lead icon={Megaphone} />}
      title={<Link to={`/strategy/advocacy/${k.id}`}>{k.name}</Link>}
      meta={<><span>Advocacy campaign</span><span>{k.topic}</span><span>{fmtRange(k.start, k.end)}</span></>}
      aside={<span>{startsOrEnds(k, now)}</span>}
      why={k.why && <Reason text={k.why} title="Why Sage prepared it" />}
      main={<Btn variant="primary" disabled={!a.to.length} onClick={() => d({ type: 'strategy/adv/start', id: k.id })}><Send size={14} />Approve and send</Btn>}
      open={<Open to={`/strategy/advocacy/${k.id}`}>Open the campaign</Open>}>
      <Props label="What goes out" rows={rowsOf([
        ['Advocates', <><b className="num">{a.to.length}</b> in {listNames(s, k)}{left ? ` · ${left} left out this time` : ''}</>],
        ['Posts to share', <><b className="num">{k.copies.length}</b> {k.copies.map(x => <Net16 key={x.network} n={x.network} />)}</>],
      ])} />
    </NeedCard>
  )
}

/** Before → after for one adjustment: each post, or the goal. What the decision needs, so it stays on the card. */
function changesOf(c: Campaign, a: Adjustment): [ReactNode, ReactNode][] {
  const rows: [ReactNode, ReactNode][] = (a.moves ?? []).flatMap(m => {
    const p = c.posts.find(x => x.id === m.post)
    if (!p) return []
    // Only what changes: the network, or the post.
    return [[fmtDate(slotOf(c, p)), m.network && m.network !== p.network
      ? <span className="st-change">“{p.title}” · {NETWORK_LABEL[p.network]}<Arrow /><b>{NETWORK_LABEL[m.network]}</b></span>
      : <span className="st-change">{NETWORK_LABEL[p.network]} · “{p.title}”<Arrow /><b>“{m.title ?? p.title}”</b></span>]] as [ReactNode, ReactNode][]
  })
  if (a.goal) rows.push(['Goal', <span className="st-change"><span className="num">{fmtGoal(c, c.goal.target)}</span><Arrow /><b className="num">{fmtGoal(c, a.goal)}</b> {unitOf(c)}</span>])
  return rows
}

/** A change to a live campaign: each post before → after, or the goal before → after. */
function AdjustNeed({ c, a }: { c: Campaign; a: Adjustment }) {
  const { d } = useStore()
  const now = useNow()
  const [move, reason] = moveFirst(a.text)
  const rows = changesOf(c, a)
  return (
    <NeedCard agent="sage" lead={<Lead icon={SlidersHorizontal} />}
      title={<Link to={`/strategy/campaigns/${c.id}`}>{move.replace(/\.$/, '')}</Link>}
      meta={<><span>{c.name}</span><span>Live adjustment</span></>}
      aside={<span>{dayLine(c, now)}</span>}
      why={reason ? <Reason text={`${reason}.`} title="Why Sage suggests it" /> : undefined}
      main={<Btn variant="primary" onClick={() => d({ type: 'strategy/adjust', id: c.id, adj: a.id, accept: true })}>Apply</Btn>}
      alt={<Btn size="sm" onClick={() => d({ type: 'strategy/adjust', id: c.id, adj: a.id, accept: false })}>Decline</Btn>}
      open={<Open to={`/strategy/campaigns/${c.id}`}>Open the campaign</Open>}>
      {rows.length > 0 && <Props label="What changes" rows={rowsOf(rows)} />}
    </NeedCard>
  )
}

/** A date worth planning for: when and the pillars on the card; Sage's reason, the source and Atlas's ideas behind « Why? ». */
function MomentNeed({ m }: { m: Moment }) {
  const { d } = useStore()
  const now = useNow()
  const inDays = Math.max(0, Math.ceil((m.start - now) / DAY))
  return (
    <NeedCard agent="sage" lead={<Lead icon={CalendarPlus} />}
      title={m.name}
      meta={<><span>Calendar moment</span><span>{m.source}</span></>}
      aside={<span>{inDays ? `In ${inDays} day${inDays === 1 ? '' : 's'}` : 'Today'}</span>}
      why={<Reason text={m.why} title={`Why Sage raised ${m.name}`}><MomentWhy m={m} /></Reason>}
      main={<Btn variant="primary" onClick={() => d({ type: 'strategy/moment', id: m.id, add: true })}><CalendarPlus size={14} />Add to the calendar</Btn>}
      alt={<Btn size="sm" onClick={() => d({ type: 'strategy/moment', id: m.id, add: false })}>Not this year</Btn>}>
      <Props label="The date" rows={rowsOf([['When', fmtRange(m.start, m.end)], ['Pillars', m.pillars.join(', ')]])} />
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
    <NeedCard agent="sage" lead={<Lead icon={SlidersHorizontal} />}
      title={<Link to="/strategy/pillars">{p.text}</Link>}
      meta={<><span>Pillars and cadence</span><span>Proposal</span></>}
      why={p.why && <Reason text={p.why} title="Why Sage proposes it" />}
      main={<Btn variant="primary" onClick={() => d({ type: 'strategy/proposal', id: p.id, accept: true })}>Apply</Btn>}
      alt={<Btn size="sm" onClick={() => d({ type: 'strategy/proposal', id: p.id, accept: false })}>Decline</Btn>}
      open={<Open to="/strategy/pillars">Open pillars and cadence</Open>}>
      {rows.length > 0 && <Props label="What changes" rows={rowsOf(rows)} />}
    </NeedCard>
  )
}

/** A moment further out, in « Coming up »: Sage raises it 3 weeks before; the same two verbs as in Needs you. */
function MomentRow({ m }: { m: Moment }) {
  const { d } = useStore()
  return (
    <DecisionRow lead={<TopicIcon agent="sage" icon={CalendarPlus} />}
      title={<>{m.name}<span className="sl-quote">{fmtRange(m.start, m.end)}</span></>}
      line={<>
        <span>Sage raises it {fmtDate(m.start - MOMENT_LEAD)}</span>
        <span className="sl-gist">{gist(m.why)}</span>
        <Why agent="sage" title={`Why Sage raised ${m.name}`}><MomentWhy m={m} /></Why>
      </>}
      acts={<>
        <Btn size="sm" onClick={() => d({ type: 'strategy/moment', id: m.id, add: true })}><CalendarPlus size={14} />Add to the calendar</Btn>
        <Btn size="sm" variant="ghost" onClick={() => d({ type: 'strategy/moment', id: m.id, add: false })}>Not this year</Btn>
      </>} />
  )
}

/** Behind « Why? » on a moment: Sage's reason, where it comes from, the pillars and the ideas Atlas would get. */
function MomentWhy({ m }: { m: Moment }) {
  return (
    <div className="stack">
      <p>{m.why}</p>
      <Meta items={[`Source: ${m.source}`, fmtRange(m.start, m.end), m.pillars.join(', ')]} />
      <p><b>Ideas for Atlas</b></p>
      <ul className="st-bullets">{m.ideas.map(i => <li key={i.title}>{i.title}</li>)}</ul>
    </div>
  )
}

/* ---------- New brief ---------- */
const PHASES = ['Reading your last 3 launches', 'Checking pillars and cadence', 'Splitting the work between agents']
const STEP_MS = 1100
const UNIT_LABEL: Record<GoalUnit, string> = { 'pre-orders': 'pre-orders', orders: 'orders', 'sign-ups': 'sign-ups', requests: 'requests', 'new followers': 'new followers', 'revenue from social (€)': '€ revenue from social' }
const EXAMPLES = ['Launch the new Storm Jacket on March 15, goal 300 pre-orders.', 'Repair Week in January: 1,000 repair requests.', 'Summit Bottle back-to-school push in September, 2,000 orders.']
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
  const options = useRef<HTMLOListElement>(null)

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

  const qa = ask && questionFor(ask.gap, ask.input.text, now)
  const typedValue = typed()
  // Sage's question: the recommended answer takes the focus, and 1–3 pick an answer (not while typing your own).
  useEffect(() => { if (ask) options.current?.querySelector<HTMLButtonElement>('.choice')?.focus() }, [ask])
  useEffect(() => {
    if (!qa) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target instanceof Element ? e.target : null
      if (e.metaKey || e.ctrlKey || e.altKey || t?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], [role="menu"]')) return
      const i = Number(e.key) - 1
      if (Number.isInteger(i) && i >= 0 && i < qa.choices.length) { e.preventDefault(); reply(qa.choices[i].value) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="new-brief">
      <PageHead agent="sage" back={{ to: '/strategy', label: 'Campaigns' }} title="New campaign brief"
        lede="Two or three lines are enough: what, when, and the one number that says it worked. Sage asks for what’s missing." />
      <section className="card pad-lg stack">
        {phase < 0 ? (
          <form className="stack" onSubmit={e => { e.preventDefault(); run() }}>
            <Field id="brief" label="Brief">
              <textarea id="brief" className="textarea" rows={4} autoFocus value={brief} onChange={e => setBrief(e.target.value)} placeholder="Launch the new Storm Jacket on March 15, goal 300 pre-orders." />
            </Field>
            <div className="row tight">
              <Btn size="sm" variant="ghost" aria-expanded={more} aria-controls="brief-more" onClick={() => setMore(o => !o)}>
                {more ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}More details (optional)
              </Btn>
              <MoreMenu label="Try an example" align="start" items={EXAMPLES.map(x => ({ label: x, onSelect: () => setBrief(x) }))} />
            </div>
            <div id="brief-more" className="brief-fields" hidden={!more}>
              <Field id="st-product" label="Product">
                <Select id="st-product" label="Product" value={f.product} onChange={v => setF(x => ({ ...x, product: v }))}
                  options={[{ value: '', label: 'Sage picks from the brief' }, ...PRODUCT_NAMES.map(p => ({ value: p, label: p }))]} />
              </Field>
              <Field id="launch" label="Launch date">
                <input id="launch" type="date" className="input" value={f.launch} min={isoDay(now)} onChange={e => setF(x => ({ ...x, launch: e.target.value }))} />
              </Field>
              <Field id="target" label="Goal">
                <div className="row tight nowrap">
                  <input id="target" className="input goal-input" inputMode="numeric" placeholder="300" value={f.target} onChange={e => setF(x => ({ ...x, target: e.target.value.replace(/[^\d]/g, '') }))} />
                  <Select label="Goal unit" value={f.unit} onChange={v => setF(x => ({ ...x, unit: v }))} options={GOAL_UNITS.map(u => ({ value: u, label: UNIT_LABEL[u] }))} />
                </div>
              </Field>
              <Field id="budget" label="Boost budget">
                <input id="budget" className="input" inputMode="numeric" placeholder="€600" value={budget} onChange={e => setBudget(e.target.value.replace(/[^\d]/g, ''))} />
              </Field>
              <div className="span-2">
                <Field id="audience" label="Audience">
                  <input id="audience" className="input" placeholder="Sage picks it from the product and your followers" value={f.audience} onChange={e => setF(x => ({ ...x, audience: e.target.value }))} />
                </Field>
              </div>
              <div className="field span-2">
                <span className="label">Networks</span>
                <Toggles label="Networks" values={f.networks} onChange={v => setF(x => ({ ...x, networks: v }))}
                  items={PUBLISH_NETWORKS.map(n => ({ value: n, label: <><span aria-hidden className="row"><Net16 n={n} /></span>{NETWORK_LABEL[n]}</> }))} />
              </div>
            </div>
            <div className="row">
              <Btn variant="primary" type="submit" disabled={!brief.trim() || !f.networks.length}><ClipboardCheck size={14} />Build the plan</Btn>
              {/* Said beside the button it disables, even with More details folded. */}
              {f.networks.length
                ? <span className="muted t-sm">Sage drafts it. Nothing goes live until you approve.</span>
                : <span className="field-error" role="alert">Pick at least one network in More details.</span>}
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
                      <ol className="options" ref={options}>
                        {qa.choices.map((c, n) => <li key={c.label}><Choice kbd={String(n + 1)} rec={n === 0} onClick={() => reply(c.value)}>{c.label}</Choice></li>)}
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

/* ---------- Campaign: PageHead (object) → Ask while the plan waits → Plan · Who does what · Brief ---------- */
type CampaignTab = 'plan' | 'work' | 'brief'
const DIFF = { added: { label: 'Added', icon: Plus }, removed: { label: 'Removed', icon: Minus }, changed: { label: 'Changed', icon: Pencil } } as const

function CampaignView() {
  const { id } = useParams()
  const { s, d } = useStore()
  const now = useNow()
  const nav = useNavigate()
  const [changes, setChanges] = useState(false)
  const [note, setNote] = useState('')
  const [tab, setTab] = useState<CampaignTab>('plan')
  // Another campaign opens on its plan, with no form left open.
  useEffect(() => { setTab('plan'); setChanges(false) }, [id])
  const c =s.strategy.campaigns.find(x => x.id === id)
  if (!c) return <>
    <PageHead agent="sage" back={{ to: '/strategy', label: 'Campaigns' }} title="Campaign not found" />
    <Empty title="This campaign doesn’t exist" body="It may have been discarded. Undo is in the journal for 10 minutes." action={<BtnLink to="/strategy" variant="primary" className="blue">All campaigns</BtnLink>} />
  </>
  const review = c.status === 'review'
  const block = review ? launchBlock(s, c) : undefined
  const discard = () => { d({ type: 'strategy/discard', id: c.id }); nav('/strategy') }

  return (
    <div className="stack lg">
      <div>
        <PageHead agent="sage" back={{ to: '/strategy', label: 'Campaigns' }} title={c.name}
          status={<Pill tone={STATUS[c.status].tone} dot={c.status === 'live'}>{STATUS[c.status].label}</Pill>}
          meta={[fmtRange(c.start, c.end), c.status === 'live' && dayLine(c, now), `${plural(c.posts.length, 'post')} in ${c.phases.length} phases`, c.version > 1 && `Version ${c.version}`]}
          lede={<>“{c.brief}”{c.assumptions && <span className="st-assumed"><b>Sage assumed</b> {c.assumptions.join(' · ')}</span>}</>}>
          {review && <>
            <Btn aria-expanded={changes} aria-controls="st-changes" onClick={() => setChanges(o => !o)}>Request changes</Btn>
            <MoreMenu size="md" aria-label={`More for ${c.name}`} items={[{ label: 'Discard the plan', icon: <Trash2 size={14} />, danger: true, onSelect: discard }]} />
          </>}
        </PageHead>
      </div>

      {review && (
        // Sage is named once, by « Sage suggests » over Approve (matrix §13).
        <Ask title={`Launch ${c.name} as planned?`}
          actions={<Suggests agent="sage"><Btn variant="primary" disabled={!!block} aria-describedby={block ? 'st-block' : undefined} onClick={() => d({ type: 'strategy/approve', id: c.id })}><Check size={14} />Approve campaign</Btn></Suggests>}>
          {block && <p><Blocked id="st-block">{block}</Blocked></p>}
          <Meta items={[<>Goal <b className="num">{fmtGoal(c, c.goal.target)}</b> {unitOf(c)}</>, <>Boost budget <b className="num">€{c.budget.toLocaleString('en-GB')}</b></>, <span className="row tight">{netsOf(c).map(n => <Net16 key={n} n={n} />)}</span>]} />
          {c.diff && (
            <div className="stack sm">
              <p><b>What changed in version {c.version}</b></p>
              <ul className="st-diff">{c.diff.map((x, i) => { const k = DIFF[x.kind]; return <li key={i}><k.icon size={14} aria-hidden /><span className="st-diff-kind">{k.label}</span><span>{x.text}</span></li> })}</ul>
            </div>
          )}
        </Ask>
      )}

      {changes && review && (
        <form id="st-changes" className="card pad stack" onSubmit={e => { e.preventDefault(); if (note.trim()) { d({ type: 'strategy/changes', id: c.id, feedback: note.trim() }); setNote(''); setChanges(false) } }}>
          <Field id="st-note" label="What should Sage change?" hint="Sage drafts the next version and lists each change.">
            <textarea id="st-note" className="textarea" rows={3} autoFocus value={note} onChange={e => setNote(e.target.value)} placeholder="More TikTok, less budget, and no mention of price." />
          </Field>
          <div className="row"><Btn type="submit" disabled={!note.trim()}><Send size={14} />Send to Sage</Btn><Btn variant="ghost" onClick={() => setChanges(false)}>Cancel</Btn></div>
        </form>
      )}

      <div>
        <Tabs value={tab} onChange={setTab} items={[{ value: 'plan', label: 'Plan' }, { value: 'work', label: 'Who does what', count: c.tasks.length }, { value: 'brief', label: 'Brief' }]} />
        {tab === 'plan' && (review
          ? <PlanCard c={c} now={now} />
          : <div className="campaign-grid">
            <div className="stack lg">
              <Progress c={c} now={now} />
              <Adjustments c={c} />
              <Recap c={c} />
              <PlanCard c={c} now={now} />
            </div>
            <aside className="stack lg"><LabelCard c={c} /></aside>
          </div>)}
        {tab === 'work' && (
          <section className="card pad stack" aria-label="Who does what">
            <p className="muted t-sm">Each agent’s tasks for this campaign. Drag a task to another agent, or use Move.</p>
            <DelegateBoard c={c} />
          </section>
        )}
        {tab === 'brief' && <BriefCard c={c} />}
      </div>
    </div>
  )
}

/** Where a live or finished campaign stands: the goal named, its meter (tick = where the plan expects today), the curve. */
function Progress({ c, now }: { c: Campaign; now: number }) {
  const pct = Math.round((c.goal.current / c.goal.target) * 100)
  return (
    <section className="card pad stack" aria-label="Progress">
      <div className="row between st-progress">
        <Metrics items={[{ label: cap(unitOf(c)), value: `${fmtGoal(c, c.goal.current)} of ${fmtGoal(c, c.goal.target)}`, note: [`${pct}% of goal`, c.status === 'live' && dayLine(c, now)].filter(Boolean).join(' · ') }]} />
        <PacePill c={c} />
      </div>
      <GoalMeter c={c} />
      <LineChart label="Plan versus actual" labels={dayLabels(c)} h={180}
        series={[{ name: 'Planned', data: c.planned, dashed: true, tone: 'faint' }, { name: 'Actual', data: c.actual, color: 'var(--a-sage)' }]} />
    </section>
  )
}

/** Sage's changes to a live campaign, decided like in Needs you: Apply under « Sage suggests », Decline beside it. */
function Adjustments({ c }: { c: Campaign }) {
  const { d } = useStore()
  if (c.status !== 'live' || !c.adjustments.length) return null
  return (
    <section aria-labelledby="st-adj">
      <SectionHead id="st-adj" title="Sage’s adjustments" count={c.adjustments.length} />
      <div className="card sl-list">
        <ul className="rows">
          {c.adjustments.map(a => {
            const [move, reason] = moveFirst(a.text)
            return (
              <DecisionRow key={a.id} lead={<TopicIcon agent="sage" icon={SlidersHorizontal} />} title={move} line={reason && <span className="sl-gist">{reason}.</span>}
                acts={a.status === 'proposed' ? <>
                  <Suggests agent="sage"><Btn size="sm" variant="primary" onClick={() => d({ type: 'strategy/adjust', id: c.id, adj: a.id, accept: true })}>Apply</Btn></Suggests>
                  <Btn size="sm" variant="ghost" onClick={() => d({ type: 'strategy/adjust', id: c.id, adj: a.id, accept: false })}>Decline</Btn>
                </> : a.status === 'accepted' ? <Pill tone="ok">Applied</Pill> : <Reopen label="Declined" onUndo={() => d({ type: 'strategy/reopen', id: c.id, adj: a.id })} />} />
            )
          })}
        </ul>
      </div>
    </section>
  )
}

/** The recap of a finished campaign: its first paragraph, the rest one click away, and the full report. */
function Recap({ c }: { c: Campaign }) {
  if (!c.recap) return null
  const by = c.recapBy ?? 'iris'
  const title = by === 'sage' ? 'Recap by Sage, with Iris’s numbers' : 'Recap by Iris'
  return (
    <section className="card pad stack" aria-labelledby="st-recap">
      <SectionHead id="st-recap" title={<span className="row tight"><Mark agent={by} />{title}</span>}
        action={c.reportId && <BtnLink to={`/insights/reports/${c.reportId}`} size="sm" variant="ghost">Full recap</BtnLink>} />
      <p className="st-recap">{c.recap[0]}</p>
      {c.recap.length > 1 && <span><MoreInfo label="Read the whole recap" title={title}><div className="stack">{c.recap.map(p => <p key={p}>{p}</p>)}</div></MoreInfo></span>}
    </section>
  )
}

/** What the campaign answers to: goal, KPIs, budget, audience, messages, risks. */
function BriefCard({ c }: { c: Campaign }) {
  const list = (xs: string[]) => <ul className="st-bullets">{xs.map(x => <li key={x}>{x}</li>)}</ul>
  return (
    <section className="card pad">
      <Props label="The brief Sage plans to" rows={[
        { label: 'Goal', value: <span><b className="num">{fmtGoal(c, c.goal.target)}</b> {unitOf(c)}</span> },
        { label: 'KPIs', value: list(c.kpis) },
        { label: 'Boost budget', value: <b className="num">€{c.budget.toLocaleString('en-GB')}</b> },
        { label: 'Audience', value: c.audience },
        { label: 'Key messages', value: list(c.messages) },
        c.risks.length > 0 && { label: 'Risks Sage sees', value: list(c.risks) },
      ]} />
    </section>
  )
}

/** The campaign's label, shared by Atlas's posts and Nova's conversations. */
function LabelCard({ c }: { c: Campaign }) {
  const { s, d } = useStore()
  const st = labelStats(s, c)
  return (
    <section className="card pad stack" aria-labelledby="st-label">
      <SectionHead id="st-label" title="Campaign label" action={<BtnLink to={`/inbox?label=${encodeURIComponent(c.name)}`} size="sm" variant="ghost">Open in Inbox</BtnLink>} />
      <Meta items={[`${plural(st.posts, 'post')} in Atlas’s calendar (${st.published} published)`, `${plural(st.convs, 'conversation')} in Nova’s Inbox`]} />
      {st.latest && <p className="muted t-sm">Latest: {st.latest.author}, “{st.latest.text}”</p>}
      {st.rule
        ? <p className="muted t-sm">Nova labels every new conversation that mentions {labelWords(c).map(w => `“${w}”`).join(', ')}.</p>
        : <div className="stack sm"><span><Btn size="sm" onClick={() => d({ type: 'strategy/label', id: c.id })}>Ask Nova to label conversations</Btn></span><span className="muted t-sm">Through an Inbox rule you can edit or undo.</span></div>}
    </section>
  )
}

/** The posts, phase by phase: each phase says when it runs and what it's for, then lists its posts in date order. */
function PlanCard({ c, now }: { c: Campaign; now: number }) {
  const live = c.status === 'live'
  return (
    <section className="card">
      <div className="card-head">
        <h2>Plan <span className="faint num">{plural(c.posts.length, 'post')}</span></h2>
        {c.status !== 'review' && <BtnLink to="/publishing/calendar" size="sm" variant="ghost">See them in Atlas’s calendar</BtnLink>}
      </div>
      <div className="plan-phases">
        {c.phases.map(ph => {
          const posts = c.posts.filter(p => p.phase === ph.name).sort((a, b) => a.day - b.day)
          const current = live && now >= ph.start && now <= ph.end
          return (
            <section key={ph.name} className="phase" aria-label={`${ph.name}, ${fmtRange(ph.start, ph.end)}`}>
              <SectionHead as="h3" title={ph.name} count={plural(posts.length, 'post')} action={current && <Pill dot>Now</Pill>} />
              <Meta items={[fmtRange(ph.start, ph.end), ph.summary]} />
              {posts.length > 0 && (
                <ul className="phase-posts">
                  {posts.map(p => (
                    <li key={p.id}>
                      <Net n={p.network} />
                      <span>{p.title}</span>
                      <span className="muted t-sm">{fmtDate(c.base + p.day * DAY)}</span>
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

const TASK: Record<'todo' | 'doing' | 'done', { label: string; tone?: 'ok'; dot?: boolean }> = { todo: { label: 'To do' }, doing: { label: 'In progress', dot: true }, done: { label: 'Done', tone: 'ok' } }

/** Tasks in one column per agent who has some. Drag between columns, or Move (keyboard, and to an agent with no task yet). */
function DelegateBoard({ c }: { c: Campaign }) {
  const { d } = useStore()
  const [over, setOver] = useState<AgentId | null>(null)
  const move = (task: string, agent: AgentId) => d({ type: 'strategy/reassign', id: c.id, task, agent })
  return (
    <div className="delegate">
      {AGENTS.filter(a => c.tasks.some(t => t.agent === a.id)).map(a => {
        const tasks = c.tasks.filter(t => t.agent === a.id)
        return (
          <div key={a.id} className={`dcol ${over === a.id ? 'over' : ''}`}
            onDragOver={e => { e.preventDefault(); setOver(a.id) }} onDragLeave={() => setOver(null)}
            onDrop={e => { e.preventDefault(); setOver(null); const t = e.dataTransfer.getData('text/plain'); if (t) move(t, a.id) }}>
            <SectionHead as="h3" title={<span className="row tight"><Mark agent={a.id} />{a.name}</span>} count={tasks.length} />
            {tasks.map(t => (
              <div key={t.id} className="dtask" draggable onDragStart={e => e.dataTransfer.setData('text/plain', t.id)}>
                <span>{t.label}</span>
                <div className="row tight">
                  <Pill tone={TASK[t.status].tone} dot={TASK[t.status].dot}>{TASK[t.status].label}</Pill>
                  <span className="spacer" />
                  <MoreMenu label="Move" size="xs" aria-label={`Move “${t.label}”`}
                    items={[{ heading: 'Move to' }, ...AGENTS.filter(x => x.id !== a.id).map(x => ({ label: x.name, icon: <Mark agent={x.id} />, onSelect: () => move(t.id, x.id) }))]} />
                </div>
              </div>
            ))}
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
        <tfoot>
          <tr><td colSpan={3}><Btn size="sm" variant="ghost" onClick={() => onChange([...draft, { id: uid('p'), name: '', desc: '', target: 0 }])}><Plus size={14} />Add a pillar</Btn></td></tr>
          <tr><td>Total</td><td className="r num">{check.total === 100 ? '100%' : <Pill tone="caution">{check.total}%</Pill>}</td><td /></tr>
        </tfoot>
      </table>
      <div aria-live="polite">
        <Ask agents={['sage']} title="Sage’s check">
          <p>{check.issues[0] ?? (check.impact.length ? `${check.impact.join('. ')}. Atlas plans to it from next week.` : 'Change a share or a description and I’ll check it.')}</p>
        </Ask>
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
  const [showDecided, setShowDecided] = useState(false)
  const now = useNow()
  const mix = mixOf(s, now)
  const week = lastWeekOf(s, now)
  const repair = accountLastWeek(s, 'ig-repair', now)
  const decided = s.strategy.proposals.filter(p => p.status !== 'proposed')
  return (
    <div className="stack lg">
      <div className="grid-2 pillars-grid">
        <section className={`card pad ${edit ? 'span-all' : ''}`} aria-labelledby="st-pillars">
          <SectionHead id="st-pillars" title="Editorial pillars" action={!edit && <span className="row tight">
            <InfoPop label="Who decides?" align="end">Sage suggests changes to the pillars; you decide. Nothing changes until you apply it, and every change can be undone.</InfoPop>
            <Btn size="sm" onClick={() => setEdit(structuredClone(s.strategy.pillars))}><Pencil size={14} />Edit pillars</Btn>
          </span>} />
          {edit
            ? <PillarEditor draft={edit} onChange={setEdit} onDone={() => setEdit(null)} />
            : <>
              <p className="muted t-sm">Share of posts in the last 30 days, against each pillar’s target. A pillar’s name tells what it covers.</p>
              <div className="pillars">
                {s.strategy.pillars.map(p => {
                  const actual = mix[p.name] ?? 0
                  const off = actual - p.target
                  return (
                    <div key={p.id} className="pillar">
                      <div className="row between">
                        <InfoPop label={<b>{p.name}</b>}>{p.desc}</InfoPop>
                        <span className="num">{actual}% <span className="muted">of posts · target {p.target}%</span></span>
                      </div>
                      <Meter value={actual} max={Math.max(50, actual, p.target)} target={p.target} tone={Math.abs(off) > 5 ? 'caution' : undefined} label={`${p.name}: ${actual}% of posts, target ${p.target}%`} />
                      {Math.abs(off) > 5 && <span><Pill tone="caution">{Math.abs(off)} pt {off > 0 ? 'over' : 'under'} target</Pill></span>}
                    </div>
                  )
                })}
              </div>
            </>}
        </section>
        <section className="card">
          <div className="card-head"><h2>Cadence per week</h2><span className="muted t-sm">Atlas plans to these targets</span></div>
          <table className="table">
            <thead><tr><th>Network</th><th className="r">Last 7 days</th><th className="r">Target</th></tr></thead>
            <tbody>
              {s.strategy.cadence.map(c => {
                const done = week[c.network] ?? 0
                return (
                  <tr key={c.network}>
                    <td><span className="row tight nowrap"><Net n={c.network} size={20} />{NETWORK_LABEL[c.network]}</span></td>
                    <td className="r">
                      <span className="row tight nowrap st-cad-done"><span className="num">{done}</span>{done < c.target && <Pill tone="caution">{c.target - done} short</Pill>}</span>
                      {c.network === 'instagram' && repair > 0 && <span className="muted t-xs st-cad-incl">incl. {repair} on Fernway Repair</span>}
                    </td>
                    <td className="r">
                      {/* A stepper, not a Select: a 140 px menu trigger doesn't fit this table at 375 px. */}
                      <span className="row tight nowrap st-cad-done">
                        <Tip label="One less a week"><Btn size="xs" variant="ghost" icon aria-label={`Lower ${NETWORK_LABEL[c.network]} target`} disabled={c.target <= 0} onClick={() => d({ type: 'strategy/cadence', network: c.network, target: c.target - 1 })}><Minus size={12} /></Btn></Tip>
                        <b className="num">{c.target}</b>
                        <Tip label="One more a week"><Btn size="xs" variant="ghost" icon aria-label={`Raise ${NETWORK_LABEL[c.network]} target`} onClick={() => d({ type: 'strategy/cadence', network: c.network, target: c.target + 1 })}><Plus size={12} /></Btn></Tip>
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
      </div>
      {/* Open proposals are decided in Needs you, above the tabs; here, folded, what you already decided, with its Undo. */}
      {decided.length > 0 && <section aria-labelledby="st-props">
        <SectionHead id="st-props" title="Sage’s proposals you decided" count={decided.length}
          action={<Btn size="sm" variant="ghost" aria-expanded={showDecided} aria-controls="st-props-list" onClick={() => setShowDecided(o => !o)}>{showDecided ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}{showDecided ? 'Hide' : 'Show'} decided</Btn>} />
        <div id="st-props-list" className="card sl-list" hidden={!showDecided}>
          <ul className="rows">
            {decided.map(p => (
              <DecisionRow key={p.id} lead={<TopicIcon agent="sage" icon={SlidersHorizontal} />} title={p.text}
                line={<><span className="sl-gist">{gist(p.why)}</span>{gist(p.why) !== p.why && <Why agent="sage" title="Why Sage proposed it">{p.why}</Why>}</>}
                acts={p.status === 'accepted' ? <Pill tone="ok">Applied</Pill> : <Reopen label="Declined" onUndo={() => d({ type: 'strategy/reopen', id: p.id })} />} />
            ))}
          </ul>
        </div>
      </section>}
    </div>
  )
}
