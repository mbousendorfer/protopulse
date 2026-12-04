import { Fragment, useMemo, useState, type DragEvent, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, ChevronDown, ChevronLeft, ChevronRight, Lightbulb, ListOrdered, Pause, Play, Plus, StickyNote, X } from 'lucide-react'
import type { Network } from '../../app/types'
import { useNow, useStore } from '../../app/store'
import { DAY, T, hhmm } from '../../app/time'
import { NETWORK_LABEL } from '../../data/agents'
import { BEST_SLOT, PUBLISH_NETWORKS, type Post } from '../../data/publishing'
import { Btn, BtnLink, Empty, Mark, MoreMenu, Net, PageHead, Pop, Seg, Sheet, Tabs, Toggles } from '../../ui'
import { SelectAll, SelectBox, useSelection } from '../../ui/Selection'
import { CountBadge } from '../../ui/Feedback'
import { SocialAvatar } from '../../ui/SocialAvatar'
import { PostPreview, PostsBulk, useOpenPost } from './Bulk'
import Composer from './Composer'
import PlanReview from './Plan'
import Ideas from './Ideas'
import Queues from './QueuesTab'
import MediaLibrary from '../library/Library'
import { isOpen, recommendNetwork } from './ideasModel'
import { mixOf, targetsOf, themesOf } from '../strategy/slice'
import { NOBODY, NO_LABEL, REJECTED, STATUS_LABEL, activeCount, knownLabels, passes, type CalFilters, type Facet } from './labels'
import { NAMED, PostChip, PostLine, PostPill } from './PostRow'
import { METRIC_LABEL } from './perf'
import { ROSTER, type Assignee } from '../../data/inbox'
import { QUIET_WORDS, isQuiet, notesOn, startOfDay } from './notes'
import { dayReading, postsOn } from './day'
import { ACCOUNTS, accountLabel } from './accounts'
import { NeedPostCard, atlasNeeds, gestureOf } from './Needs'
import { AgentBrief, NeedsStack } from '../../ui/AgentPage'
import './publishing.css'

type Tab = 'ideas' | 'calendar' | 'media'
const MONDAY_THIS_WEEK = T(0, 0, -1)

/**
 * Publishing: Ideas (the landing list: Needs you, Ideas, Drafts), Calendar, Media. Next week's plan opens from its
 * Needs-you row (`/publishing/plan`); the queues are a sheet over the calendar (`/publishing/queues`).
 */
export default function PublishingPage() {
  const { s, d } = useStore()
  const nav = useNavigate()
  const loc = useLocation()
  const rest = (useParams()['*'] ?? '').split('/')
  const editId = rest[0] === 'post' ? rest[1] : undefined
  const creating = rest[0] === 'new'
  // The composer opens over the page Sam came from (Ideas, Media…) and closes back to it; without one, over the calendar.
  const from = (creating || editId) && typeof (loc.state as { from?: unknown } | null)?.from === 'string' ? (loc.state as { from: string }).from : undefined
  const under = from?.startsWith('/publishing') ? from.split(/[?#]/)[0].split('/')[2] ?? '' : rest[0]
  // /publishing lands on Ideas and the plan reads under it; the queues open over the calendar.
  const tab: Tab = !under || under === 'ideas' || under === 'plan' ? 'ideas' : under === 'media' ? 'media' : 'calendar'
  const query = new URLSearchParams(loc.search)
  const editPost = s.publishing.posts.find(p => p.id === editId)
  const back = from ?? '/publishing/calendar'
  // Drafts was a tab: it is a filter of the landing list now.
  if (rest[0] === 'drafts') return <Navigate to="/publishing?show=drafts" replace />

  return (
    <div className="page pub-page">
      <PageHead agent="atlas" title="Publishing" lede="Atlas writes the week’s posts; you approve the plan, not each post.">
        {/* Standing actions, folded (matrix §2): reuse what did well, pause everything. One flat menu, headings, no flyout. */}
        <MoreMenu size="md" items={[
          ...([7, 30] as const).flatMap(days => [{ heading: `Reuse top posts, last ${days} days` },
            ...(['reach', 'er', 'clicks'] as const).map(metric => ({ label: `By ${METRIC_LABEL[metric]}`, onSelect: () => d({ type: 'publishing/reuseTop', metric, days }) }))]),
          'sep',
          s.publishing.hold
            ? { label: 'Resume publishing', icon: <Play size={14} />, onSelect: () => d({ type: 'publishing/resumeAll' }) }
            : { label: 'Pause all publishing', icon: <Pause size={14} />, onSelect: () => d({ type: 'publishing/pauseAll' }) },
        ]} />
        <Btn variant="primary" onClick={() => nav('/publishing/new', { state: { from: loc.pathname + loc.search } })}><Plus size={14} />New post</Btn>
      </PageHead>
      <AtlasBrief />
      <AtlasNeeds />
      <Tabs value={tab} onChange={t => nav(t === 'ideas' ? '/publishing' : `/publishing/${t}`)} items={[
        { value: 'ideas', label: 'Ideas' },
        { value: 'calendar', label: 'Calendar' },
        { value: 'media', label: 'Media' },
      ]} />
      {tab === 'ideas' && (under === 'plan'
        ? <div className="stack"><BtnLink to="/publishing" variant="ghost" size="sm" className="self-start"><ChevronLeft size={14} />Back to Ideas</BtnLink><PlanReview /></div>
        : <Ideas id={from ? from.split(/[?#]/)[0].split('/')[3] : rest[1]} />)}
      {tab === 'calendar' && <Calendar />}
      {tab === 'media' && <MediaLibrary />}
      <PostPreview />
      <Sheet open={rest[0] === 'queues'} onOpenChange={o => !o && nav('/publishing/calendar')} title="Queues"><Queues /></Sheet>

      {(creating || editId) && (
        editId && !editPost ? (
          <Sheet open onOpenChange={() => nav(back)} title="Post not found"><Empty title="This post no longer exists" body="It may have been deleted or merged." action={<Btn onClick={() => nav('/publishing/calendar')}>Back to the calendar</Btn>} /></Sheet>
        ) : (
          <Composer key={editId ?? `new${loc.search}`} open post={editPost} onClose={() => nav(back)}
            initial={{ media: query.get('media')?.split(',').filter(Boolean), text: query.get('text') ?? undefined, network: (query.get('network') as Network) ?? undefined, at: query.get('at') ? +query.get('at')! : undefined }} />
        )
      )}
    </div>
  )
}

/* ---------- Brief and Needs you (design-plans/agent-page-layout.md) ---------- */

/** Atlas's week: one sentence that names what to look at first, then published, scheduled and the pillar mix. */
function AtlasBrief() {
  const { s } = useStore()
  const now = useNow(60_000)
  const today = startOfDay(now)
  const monday = mondayOf(today)
  const week = s.publishing.posts.filter(p => p.at >= monday && p.at < monday + 7 * DAY && p.status !== 'draft')
  const published = week.filter(p => p.status === 'published').length
  const mix = mixOf(s, now)
  const pillars = targetsOf(s).pillars.map(p => ({ ...p, share: mix[p.name] ?? 0 }))
  const off = pillars.filter(p => p.target - p.share >= 3).sort((a, b) => (b.target - b.share) - (a.target - a.share))
  const first = needsOrder(atlasNeeds(s.handoffs))[0]
  const open = s.publishing.ideas.filter(isOpen)
  const ready = open.filter(i => i.status === 'ready').length
  const say = <>
    {s.publishing.hold && <>Publishing is paused. </>}
    {first && <>Start with “{first.title}”. </>}
    I have {open.length} idea{open.length === 1 ? '' : 's'} this week, {ready} ready to schedule.
  </>
  return <AgentBrief agent="atlas" say={say} stats={[
    { label: 'Published', value: published, unit: 'this week' },
    { label: 'Scheduled', value: week.length - published, unit: 'this week' },
    { label: 'Pillar mix', value: `${pillars.length - off.length} of ${pillars.length}`, unit: 'on target', sub: off[0] ? `${off[0].name}: ${off[0].share}% of ${off[0].target}%` : undefined },
  ]} />
}

/** What's blocked first: a failed post, then paused ones, then the rest as Atlas raised them. */
const needsOrder = (cards: ReturnType<typeof atlasNeeds>) => [...cards].sort((a, b) => Number(gestureOf(b) === 'fix') - Number(gestureOf(a) === 'fix') || Number(gestureOf(b) === 'paused') - Number(gestureOf(a) === 'paused'))

/** Needs you as a pile (agent page layout §3): exactly what the rail badge counts, one card at a time; the plain approvals in one go. */
function AtlasNeeds() {
  const { s, d } = useStore()
  const cards = needsOrder(atlasNeeds(s.handoffs))
  const approvable = cards.filter(h => gestureOf(h) === 'approve').map(h => h.id)
  // One journal line for the lot, undoable 10 min, and its notice in the dock.
  const approve = () => d({ type: 'core/bulk', ids: approvable, decision: { kind: 'approve' }, agent: 'atlas', summary: `Approved ${approvable.length} posts` })
  return <NeedsStack empty="Nothing needs you. Atlas is keeping the week on track." items={cards.map(h => ({ key: h.id, card: <NeedPostCard h={h} /> }))}
    action={approvable.length > 1 && <Btn size="sm" onClick={approve}>Approve {approvable.length}</Btn>} />
}

/* ---------- Calendar ---------- */
const dayLong = (t: number) => new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
const mondayOf = (t: number) => t - ((new Date(t).getDay() + 6) % 7) * DAY

function Calendar() {
  const { s, d } = useStore()
  const now = useNow(30000)
  const [view, setView] = useState<'week' | 'month' | 'list'>('week')
  const open = useOpenPost()
  const [anchor, setAnchor] = useState(MONDAY_THIS_WEEK)
  const [networks, setNetworks] = useState<Network[]>([])
  const [filters, setFilters] = useState<CalFilters>({})
  const [over, setOver] = useState<number | null>(null)
  const nav = useNavigate()
  const base = s.publishing.posts.filter(p => (!networks.length || networks.includes(p.network)) && passes(p, filters)).sort((a, b) => a.at - b.at)
  const todayStart = new Date(new Date(now).setHours(0, 0, 0, 0)).getTime()

  const days = view === 'month' ? 35 : 7
  const start = view !== 'month' ? anchor : (() => { const f = new Date(anchor); const first = new Date(f.getFullYear(), f.getMonth(), 1); return mondayOf(first.getTime()) })()
  const cells = Array.from({ length: days }, (_, i) => start + i * DAY)
  const label = view !== 'month'
    ? `${new Date(start).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${new Date(start + 6 * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
    : new Date(anchor).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const shift = (dir: number) => setAnchor(a => (view !== 'month' ? a + dir * 7 * DAY : new Date(new Date(a).getFullYear(), new Date(a).getMonth() + dir, 1).getTime()))
  const openWeek = (day: number) => { setAnchor(mondayOf(day)); setView('week') }
  const openDay = useOpenDay()

  /** For a future day with fewer than 2 posts: the network Atlas recommends (cadence first, then the pillar behind target). */
  const recommend = (day: number): Network | null => (view !== 'week' || isQuiet(s.publishing.notes ?? [], day) ? null : recommendNetwork(s.publishing.posts, day, now, targetsOf(s)))
  const gapIdea = (day: number) => s.publishing.ideas.find(i => isOpen(i) && i.origin === 'gap' && i.key.startsWith(`gap-${Math.round((day - T(0, 0, 0)) / DAY)}-`))

  // What needs Sam is on the landing (Needs you); here, a status filter is in Filters › Status.
  const f = activeCount(filters) > 0 || networks.length > 0
  const inDay = (t: number) => base.filter(p => p.at >= t && p.at < t + DAY)
  const visible = base.filter(p => p.at >= start && p.at < start + days * DAY)
  const ids = useMemo(() => visible.map(p => p.id), [visible.map(p => p.id).join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const sel = useSelection(ids, `${view}-${start}-${networks.join()}-${JSON.stringify(filters)}`)

  const drop = (e: DragEvent, day: number) => {
    e.preventDefault(); setOver(null)
    const id = e.dataTransfer.getData('text/post')
    const p = s.publishing.posts.find(x => x.id === id)
    if (!p) return
    const t = new Date(p.at)
    const at = day + (t.getHours() * 60 + t.getMinutes()) * 60_000
    // Dropped on today at an hour already gone: take the next half hour instead of refusing.
    const HALF = 30 * 60_000
    d({ type: 'publishing/move', id, at: at < now ? Math.ceil(now / HALF) * HALF : at })
  }
  const nowLine = <div className="cal-now"><span>Now <span className="mono">{hhmm(now)}</span></span></div>

  return (
    <div className={`cal cal-v-${view}`}>
      {/* Where you are on the left (‹ Today › the period, the view); what narrows it and the rest on the right. */}
      <div className="cal-bar">
        <div className="row tight cal-nav">
          <Btn size="sm" variant="ghost" icon aria-label={view === 'month' ? 'Previous month' : 'Previous week'} onClick={() => shift(-1)}><ChevronLeft size={16} /></Btn>
          <Btn size="sm" onClick={() => setAnchor(MONDAY_THIS_WEEK)}>Today</Btn>
          <Btn size="sm" variant="ghost" icon aria-label={view === 'month' ? 'Next month' : 'Next week'} onClick={() => shift(1)}><ChevronRight size={16} /></Btn>
          <h2 className="cal-title">{label}</h2>
          <Seg name="calview" label="Calendar view" size="sm" value={view} onChange={setView} options={[{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }, { value: 'list', label: 'List' }]} />
        </div>
        <div className="row tight cal-tools">
          <CalendarFilters value={filters} onChange={setFilters} networks={networks} onNetworks={setNetworks} />
          <MoreMenu items={[{ label: 'Queues', icon: <ListOrdered size={14} />, desc: 'Recurring slots Atlas keeps filled', onSelect: () => nav('/publishing/queues') }]} />
        </div>
      </div>

      <PostsBulk sel={sel} posts={visible} />
      {view === 'week' ? (<>
        <WeekBands start={start} />
        <div className="cal-week">
          {cells.map(day => {
            const items = inDay(day)
            const rec = !f ? recommend(day) : null
            const idea = !f ? gapIdea(day) : undefined
            const past = day + DAY <= now
            const today = day === todayStart
            const next = today ? items.findIndex(p => p.at > now) : -1
            return (
              <section key={day} className={`cal-day ${today ? 'today' : ''} ${past ? 'past' : ''} ${over === day ? 'over' : ''}`} aria-label={`${dayLong(day)}${today ? ', today' : ''}`}
                onDragOver={e => { if (!past) { e.preventDefault(); setOver(day) } }} onDragLeave={() => setOver(o => (o === day ? null : o))} onDrop={e => drop(e, day)}>
                <DayNotes day={day} past={past} head={
                  <h3><button className="pub-cell-day cal-day-open" onClick={() => openDay(day)}><span>{new Date(day).toLocaleDateString('en-GB', { weekday: 'short' })}</span> <b className="num">{new Date(day).getDate()}</b>{today && <span className="sr-only">, today</span>}<span className="sr-only">, open the day{items.length > 0 ? `, ${items.length} post${items.length > 1 ? 's' : ''}` : ''}</span></button></h3>
                }>
                  <Themes day={day} />
                </DayNotes>
                {items.map((p, i) => (
                  <Fragment key={p.id}>
                    {i === next && nowLine}
                    <PostChip p={p} onOpen={() => open(p.id)} checked={sel.has(p.id)} anySelected={sel.count > 0} onToggle={sh => sel.toggle(p.id, sh)} />
                  </Fragment>
                ))}
                {today && items.length > 0 && next === -1 && nowLine}
                {/* Atlas's slot: its own idiom (blue dashed, Atlas's mark), never mistaken for a draft post (grey dashed). */}
                {idea ? (
                  <Link className="cal-rec" to={`/publishing/ideas/${idea.id}`}>
                    <span className="cal-post-top"><Net n={idea.networks[0]} /><span className="mono">{idea.drafts ? hhmm(idea.drafts[0].at) : BEST_SLOT[idea.networks[0]].time}</span><span className="spacer" /><Mark agent="atlas" /></span>
                    <span className="cal-rec-text">{idea.copy[idea.networks[0]]}</span>
                    <span className="cal-rec-act">Atlas’s idea · Review it</span>
                  </Link>
                ) : rec && !s.handoffs.some(h => h.topic === 'Empty slot' && h.preview?.type === 'post' && h.preview.network === rec) ? (
                  <button type="button" className="cal-rec" onClick={() => d({ type: 'publishing/askFill', day: Math.round((day - T(0, 0, 0)) / DAY), network: rec })} aria-label={`Ask Atlas for an idea: ${NETWORK_LABEL[rec]} at ${BEST_SLOT[rec].time}, a recommended slot`}>
                    <span className="cal-post-top"><Net n={rec} /><span className="mono">{BEST_SLOT[rec].time}</span><span className="spacer" /><Mark agent="atlas" /></span>
                    <span className="cal-rec-act">Ask Atlas for an idea</span>
                  </button>
                ) : null}
                {!f && !items.length && !rec && !idea && <p className="cal-empty">{past ? 'Nothing posted' : 'Nothing planned'}</p>}
              </section>
            )
          })}
        </div>
      </>) : view === 'month' ? (
        <div className="cal-month">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => <div key={x} className="cal-dow" aria-hidden>{x}</div>)}
          {cells.map((day, n) => {
            const items = inDay(day)
            const other = new Date(day).getMonth() !== new Date(anchor).getMonth()
            // A week with nothing in it takes one line, so the weeks that matter get the room.
            const week = cells.slice(n - (n % 7), n - (n % 7) + 7)
            const slim = week.every(x => x !== todayStart && !inDay(x).length)
            // Three lines fit: what needs you first, then by time.
            const shown = items.length <= 3 ? items : [...items].sort((a, b) => Number(NAMED.includes(b.status)) - Number(NAMED.includes(a.status)) || a.at - b.at).slice(0, 3).sort((a, b) => a.at - b.at)
            return (
              <div key={day} className={`cal-cell ${other ? 'other' : ''} ${day === todayStart ? 'today' : ''} ${slim ? 'slim' : ''}`}>
                <button className="pub-cell-day num" onClick={() => openDay(day)}
                  aria-label={`Open ${dayLong(day)}, ${items.length} post${items.length === 1 ? '' : 's'}`}>{new Date(day).getDate()}{n === 0 || new Date(day).getDate() === 1 ? <span className="cal-cell-m"> {new Date(day).toLocaleDateString('en-GB', { month: 'short' })}</span> : null}</button>
                <Themes day={day} compact />
                {shown.map(p => <PostChip key={p.id} month p={p} onOpen={() => open(p.id)} />)}
                {items.length > shown.length && <Btn size="xs" variant="ghost" className="cal-more" onClick={() => openDay(day)} aria-label={`Open ${dayLong(day)}: ${items.length - shown.length} more posts`}>+{items.length - shown.length} more</Btn>}
              </div>
            )
          })}
        </div>
      ) : <PostTable posts={visible} sel={sel} onOpen={open} now={now} filtered={f} />}
      <DayTimeline onWeek={openWeek} />
    </div>
  )
}

/** Open a day's timeline: kept in the URL (?day=start of day), next to ?post= when a post opens from it. */
function useOpenDay() {
  const nav = useNavigate()
  const loc = useLocation()
  return (day: number) => { const q = new URLSearchParams(loc.search); q.set('day', String(startOfDay(day))); q.delete('post'); nav(`${loc.pathname}?${q}`) }
}

/**
 * Day timeline (Agorapulse: Day timeline): one day's posts and notes, Sage's moments, and Atlas's reading of the day.
 * It steps aside while a post opened from it is showing, and comes back when that post closes.
 */
function DayTimeline({ onWeek }: { onWeek: (day: number) => void }) {
  const { s, d } = useStore()
  const now = useNow(60_000)
  const nav = useNavigate()
  const loc = useLocation()
  const openDay = useOpenDay()
  const open = useOpenPost()
  const q = new URLSearchParams(loc.search)
  const day = Number(q.get('day'))
  const shown = !!day && !q.get('post')
  const close = () => { q.delete('day'); nav(`${loc.pathname}${q.size ? `?${q}` : ''}`) }
  if (!day) return null
  const posts = postsOn(s, day)
  const reading = dayReading(s, day, now)
  const past = day + DAY <= now
  const asked = reading.idea && s.publishing.ideas.some(i => isOpen(i) && i.origin === 'gap' && i.key.startsWith(`gap-${Math.round((day - T(0, 0, 0)) / DAY)}-`))
  return (
    <Sheet open={shown} onOpenChange={o => !o && close()} title={dayLong(day)} head={<Mark agent="atlas" />}
      meta={[day === startOfDay(now) ? 'Today' : past ? 'Past' : `In ${Math.round((day - startOfDay(now)) / DAY)} day${Math.round((day - startOfDay(now)) / DAY) > 1 ? 's' : ''}`, `${posts.length} post${posts.length === 1 ? '' : 's'}`]}
      nav={{ noun: 'day', prev: () => openDay(day - DAY), next: () => openDay(day + DAY) }}
      tools={<Btn size="sm" variant="ghost" onClick={() => { onWeek(day); close() }}>See the week</Btn>}>
      <div className="stack day-tl">
        <div className="obj-note day-tl-read"><Mark agent="atlas" /><p><b>Atlas:</b> {reading.text}</p>
          {reading.idea && !asked && <Btn size="sm" onClick={() => d({ type: 'publishing/askFill', day: Math.round((day - T(0, 0, 0)) / DAY), network: reading.idea! })}><Lightbulb size={14} />Ask Atlas for a {NETWORK_LABEL[reading.idea]} idea</Btn>}
          {asked && <BtnLink size="sm" to="/publishing">Its idea is in Ideas</BtnLink>}
        </div>
        <Themes day={day} />
        <section className="stack day-tl-posts" aria-label="Posts">
          {posts.length ? posts.map(p => <PostChip key={p.id} p={p} onOpen={() => open(p.id)} />) : <p className="muted">{past ? 'Nothing went out.' : 'Nothing planned yet.'}</p>}
        </section>
        <section className="day-tl-notes" aria-label="Notes">
          <DayNotes day={day} past={past} head={<h3 className="section-title flush">Notes</h3>} />
          {!notesOn(s.publishing.notes ?? [], day).length && <p className="muted t-sm">{past ? 'No note on this day.' : 'No note yet. A quiet day keeps Atlas from posting.'}</p>}
        </section>
      </div>
    </Sheet>
  )
}

/** Sage's moments on this day (Strategy › Moments ahead), read through her `themesOf`. */
function Themes({ day, compact }: { day: number; compact?: boolean }) {
  const { s } = useStore()
  const on = themesOf(s).filter(m => m.start < day + DAY && m.end >= day)
  return <>{on.map(m => (
    <Link key={m.id} to="/strategy" className={`cal-theme ${compact ? 'compact' : ''}`} title={m.why}><Mark agent="sage" />{compact ? m.name : <>{m.name} <span className="faint">· Sage</span></>}</Link>
  ))}</>
}

/** Sage's moments over the week: one band per moment, spanning its days (the per-day links take over when the week wraps). */
function WeekBands({ start }: { start: number }) {
  const { s } = useStore()
  const on = themesOf(s).filter(m => m.start < start + 7 * DAY && m.end >= start)
  if (!on.length) return null
  const col = (t: number) => Math.min(7, Math.max(1, Math.floor((t - start) / DAY) + 1))
  return (
    <div className="pub-cal-bands" aria-label="Sage’s moments this week">
      {on.map(m => (
        <Link key={m.id} to="/strategy" className="cal-theme pub-cal-band" title={m.why} style={{ gridColumn: `${col(m.start)} / ${col(m.end) + 1}` }}><Mark agent="sage" />{m.name} <span className="faint">· Sage</span></Link>
      ))}
    </div>
  )
}


/** A day's header and its notes (what's on, or a quiet day Atlas keeps empty). "Add a note" sits in the header, so it never pushes the posts down. */
function DayNotes({ day, past, head, children }: { day: number; past: boolean; head: ReactNode; children?: ReactNode }) {
  const { s, d } = useStore()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [quiet, setQuiet] = useState(false)
  const notes = notesOn(s.publishing.notes ?? [], day)
  const add = () => { d({ type: 'publishing/noteAdd', day, text, quiet }); setText(''); setQuiet(false); setOpen(false) }
  const label = new Date(day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <>
      <div className="cal-day-h">
        {head}
        {!past && !open && <Btn size="xs" variant="ghost" icon className="cal-addnote" aria-label={`Add a note to ${label}`} title="Add a note" onClick={() => setOpen(true)}><StickyNote size={12} /></Btn>}
      </div>
      {children}
      {(notes.length > 0 || open) && (
        <div className="cal-notes">
          {notes.map(n => (
            <div key={n.id} className={`cal-daynote ${n.quiet ? 'quiet' : ''}`}>
              <StickyNote size={12} aria-hidden /><span className="grow">{n.quiet ? <><b>Quiet day:</b> {n.text}. Atlas keeps it empty.</> : n.text}</span>
              <Btn size="xs" variant="ghost" icon aria-label={`Remove the note “${n.text}”`} onClick={() => d({ type: 'publishing/noteRemove', id: n.id })}><X size={12} /></Btn>
            </div>
          ))}
          {open && (
            <form className="cal-noteform" onSubmit={e => { e.preventDefault(); add() }}>
              <input autoFocus className="input" aria-label={`Note for ${label}`} placeholder="Bank holiday" value={text} onChange={e => { setText(e.target.value); setQuiet(QUIET_WORDS.test(e.target.value)) }} />
              <label className="row tight t-xs"><input type="checkbox" className="check" checked={quiet} onChange={e => setQuiet(e.target.checked)} />Quiet day: no posts</label>
              <span className="row tight"><Btn size="xs" variant="ghost" onClick={() => setOpen(false)}>Cancel</Btn><Btn size="xs" type="submit" disabled={!text.trim()}>Add note</Btn></span>
            </form>
          )}
        </div>
      )}
    </>
  )
}

/** The calendar's one « Filters ▾ »: network, status, label, campaign, pillar, author, profile, assignee. Several choices in a facet = any of them. */
function CalendarFilters({ value, onChange, networks, onNetworks }: { value: CalFilters; onChange: (f: CalFilters) => void; networks: Network[]; onNetworks: (n: Network[]) => void }) {
  const { s } = useStore()
  const n = activeCount(value) + networks.length
  const campaigns = [...new Set(s.publishing.posts.map(p => p.campaign).filter((c): c is string => !!c))]
  const facets: { key: Facet; label: string; options: { value: string; label: string }[] }[] = [
    { key: 'status', label: 'Status', options: [...(Object.keys(STATUS_LABEL) as (keyof typeof STATUS_LABEL)[]).map(k => ({ value: k, label: STATUS_LABEL[k] })), { value: REJECTED, label: 'Rejected' }] },
    { key: 'label', label: 'Label', options: [...knownLabels(s).map(l => ({ value: l, label: l })), { value: NO_LABEL, label: 'No label' }] },
    { key: 'campaign', label: 'Campaign', options: campaigns.map(c => ({ value: c, label: c })) },
    { key: 'pillar', label: 'Pillar', options: s.strategy.pillars.map(p => ({ value: p.name, label: p.name })) },
    { key: 'author', label: 'Author', options: [{ value: 'atlas', label: 'Atlas' }, { value: 'you', label: 'You' }] },
    { key: 'account', label: 'Profile', options: ACCOUNTS.map(a => ({ value: a.id, label: accountLabel(a) })) },
    { key: 'assignee', label: 'Assigned to', options: [...(Object.keys(ROSTER) as Assignee[]).map(k => ({ value: k, label: k === 'sam' ? 'Me' : ROSTER[k].name })), { value: NOBODY, label: 'Nobody' }] },
  ]
  const toggle = (k: Facet, v: string[]) => onChange({ ...value, [k]: v })
  return (
    <Pop align="end" trigger={<button type="button" className="select-btn" aria-label={n ? `Filters, ${n} on` : 'Filters'}>Filters{n > 0 && <CountBadge n={n} />}<ChevronDown size={14} aria-hidden /></button>}>
      <div className="pub-filters">
        <fieldset>
          <legend className="label">Network</legend>
          <Toggles label="Network" values={networks} onChange={onNetworks} items={PUBLISH_NETWORKS.map(x => ({ value: x, label: <span className="row tight"><Net n={x} size={14} />{NETWORK_LABEL[x]}</span> }))} />
        </fieldset>
        {facets.filter(f => f.options.length).map(f => (
          <fieldset key={f.key}>
            <legend className="label">{f.label}</legend>
            <Toggles label={f.label} values={value[f.key] ?? []} onChange={v => toggle(f.key, v)} items={f.options} />
          </fieldset>
        ))}
        <div className="row"><span className="spacer" /><Btn size="xs" variant="ghost" disabled={!n} onClick={() => { onChange({}); onNetworks([]) }}>Clear</Btn></div>
      </div>
    </Pop>
  )
}

/* ---------- List ---------- */
type SortKey = 'at' | 'network' | 'status' | 'pillar' | 'author'
function PostTable({ posts, sel, onOpen, now, filtered }: { posts: Post[]; sel: ReturnType<typeof useSelection>; onOpen: (id: string) => void; now: number; filtered: boolean }) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'at', dir: 1 })
  const rows = [...posts].sort((a, b) => (a[sort.key] > b[sort.key] ? 1 : a[sort.key] < b[sort.key] ? -1 : 0) * sort.dir)
  // Sorted by time, the list reads like an agenda: one heading per day.
  const byDay = sort.key === 'at'
  const dayOf = (t: number) => new Date(t).setHours(0, 0, 0, 0)
  const today = dayOf(now)
  const head = (key: SortKey, label: string, cls = '') => (
    <th className={cls} aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button onClick={() => setSort(x => ({ key, dir: x.key === key ? (-x.dir as 1 | -1) : 1 }))}>{label}{sort.key === key && (sort.dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}</button>
    </th>
  )
  if (!posts.length) return <Empty title={filtered ? 'Nothing left here this week' : 'No posts this week'} body={filtered ? 'Clear the filters, or move to another week.' : 'Move to another week, or ask Atlas to fill the recommended slots.'} />
  return (
    <div className="card pub-table-wrap">
      <table className="table pub-table">
        <thead><tr><th className="w-40"><SelectAll sel={sel} label="Select every post in the list" /></th>{head('at', 'When')}{head('network', 'Network', 'pub-col-net')}<th>Post</th>{head('status', 'Status')}{head('pillar', 'Pillar', 'pub-col-pillar')}{head('author', 'Author', 'pub-col-author')}</tr></thead>
        <tbody>
          {rows.map((p, i) => {
            const newDay = byDay && (i === 0 || dayOf(rows[i - 1].at) !== dayOf(p.at))
            return (
              <Fragment key={p.id}>
                {newDay && <tr className="pub-day-row"><th colSpan={7} scope="colgroup">{dayLong(p.at)}{dayOf(p.at) === today && <span className="cal-today">Today</span>}</th></tr>}
                <tr className={sel.has(p.id) ? 'pub-picked' : ''} onClick={e => (e.shiftKey ? sel.toggle(p.id, true) : onOpen(p.id))}>
                  <td onClick={e => e.stopPropagation()}><SelectBox checked={sel.has(p.id)} visible onToggle={sh => sel.toggle(p.id, sh)} label={`Select: ${p.text}`} /></td>
                  <td className="mono nowrap pub-col-when">{!byDay && `${new Date(p.at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })} `}{hhmm(p.at)}</td>
                  <td className="pub-col-net"><Net n={p.network} size={20} /></td>
                  <td className="pub-table-text">
                    <span className="ellipsis">{p.text}</span>
                    <PostLine p={p} />
                  </td>
                  <td className="pub-col-status"><PostPill status={p.status} /></td>
                  <td className="pub-col-pillar">{p.pillar}</td>
                  <td className="pub-col-author"><span className="row tight nowrap">{p.author === 'atlas' ? <><Mark agent="atlas" />Atlas</> : <><SocialAvatar name="Sam Rivera" size={16} />You</>}</span></td>
                </tr>
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
