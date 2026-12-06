import { useMemo, useState } from 'react'
import ManageCompetitors from './Manage'
import { CreatorSheet, EchoBrief, EchoNeeds, EVENT_DONE, EventBody, Followed, IMPACT_TONE, MoodPill } from './Needs'
import { CompetitorCards, MoodBar } from './Overview'
import { LineChart } from '../../ui/charts'
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowUpRight, Check, Pencil, ChevronDown, ChevronUp, MoreHorizontal, Download, Eye, EyeOff, Heart, MessageSquareReply, Plus, Send, Settings2, Tag, Trash2, TriangleAlert } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import type { Network } from '../../app/types'
import { ago, dayLabel } from '../../app/time'
import { NETWORK_LABEL } from '../../data/agents'
import { FERNWAY_ROW, LESSONS, TOP_POSTS, type Mention, type Search, type Sentiment } from '../../data/listening'
import { canReply, MENTION_NET, type MentionOp } from './slice'
import { RULE_LABEL, ruleText, type TagDef, type TagRule } from './tags'
import { listeningReport, REPORT_SECTIONS, type ReportSection, conversationTrends, yourSearches, learnedFor, eventState, creatorsOf, seenOf, unseenNeeds, benchNetworks, networkRead, networkRows, ourTop, theirTop, inSearch, searchLive, searchMentions, searchRead, moodCount, share, BACKFILL_MS, competitorName, competitorOf, competitorReady, competitorsOf, eventsOf, shareOfVoice, activeSearches, allMentions, searchCap, searchVolume, sentimentOf, sovTrend, competitorMood } from './model'
import { BulkBar, SelectAll, SelectBox, useSelection } from '../../ui/Selection'
import { downloadFile, toCSV } from '../insights/alerts'
import { Btn, BtnLink, Choice, Empty, Field, Filters, Mark, Menu, Meta, Metrics, Modal, MoreMenu, Net, PageHead, Pill, SectionHead, Seg, Select, Sheet, Suggests, Switch, Tabs, Thinking, plural, type MenuItem } from '../../ui'
import { Ask, ObjectBody, Props } from '../../ui/ObjectPanel'
import { Reopen } from '../../ui/Feedback'
import './listening.css'
import { SocialAvatar } from '../../ui/SocialAvatar'
import { InfoPop } from '../../ui/More'
import { MOODS, SENT_LABEL } from './mood'

type Tab = 'mentions' | 'competitors' | 'watching' | 'done'

/** Old addresses (Desk cards, the journal, other agents) land on their new place: a dead route is a dead button. */
function Moved({ to }: { to: (p: URLSearchParams, id?: string) => string }) {
  const [params] = useSearchParams()
  const { sid } = useParams()
  return <Navigate to={to(params, sid)} replace />
}

export default function ListeningPage() {
  const loc = useLocation()
  const nav = useNavigate()
  const { s } = useStore()
  const [params, setParams] = useSearchParams()
  const [, , seg = '', sub] = loc.pathname.split('/')
  // Shared layout: brief, Needs you, then the workspace. An object page (an event, a competitor) has its own header,
  // no module tabs (matrix §2).
  const tab: Tab = seg === 'competitors' || seg === 'watching' || seg === 'done' ? seg : 'mentions'
  const object = seg === 'competitors' && !!sub && sub !== 'manage' && sub !== 'benchmark'
  const old = params.get('show')
  if (!seg && (old === 'watching' || old === 'done')) return <Navigate to={`/listening/${old}`} replace />
  const creator = creatorsOf(s).find(c => c.handle === params.get('c'))
  return (
    <div className="page listening">
      {!object && <PageHead agent="echo" title="Listening" />}
      {!sub && <><EchoBrief /><EchoNeeds /></>}
      {!object && <Tabs value={tab} onChange={v => nav(`/listening/${v}`)} items={[
        { value: 'mentions', label: 'Mentions' },
        { value: 'competitors', label: 'Competitors' },
        { value: 'watching', label: 'Watching' },
        { value: 'done', label: 'Done' },
      ]} />}
      <Routes>
        <Route index element={<Mentions />} />
        <Route path="competitors" element={<Benchmark />} />
        <Route path="competitors/benchmark" element={<Moved to={p => `/listening/competitors${p.get('net') ? `?net=${p.get('net')}` : ''}`} />} />
        <Route path="competitors/manage" element={<Navigate to="/listening/competitors?manage=1" replace />} />
        <Route path="competitors/profile/:cid" element={<Profile />} />
        <Route path="competitors/:id" element={<EventView />} />
        <Route path="mentions" element={<Mentions />} />
        <Route path="watching" element={<Followed show="watching" />} />
        <Route path="done" element={<Followed show="done" />} />
        <Route path="creators" element={<Moved to={p => `/listening${p.get('c') ? `?c=${encodeURIComponent(p.get('c')!)}` : ''}`} />} />
        <Route path="trends" element={<Navigate to="/listening" replace />} />
        <Route path="searches" element={<Navigate to="/listening/mentions?searches=manage" replace />} />
        <Route path="searches/:sid" element={<Moved to={(_, sid) => `/listening/mentions?search=${sid}`} />} />
        <Route path="*" element={<Mentions />} />
      </Routes>
      <CreatorSheet c={creator} onClose={() => { const p = new URLSearchParams(params); p.delete('c'); setParams(p, { replace: true }) }} />
    </div>
  )
}

/* ---------- Competitors ---------- */
/** An event as an object page (matrix §16): its header, the event read in one card, the counter-moves as the decision. */
function EventView() {
  const { id } = useParams()
  const { s, d } = useStore()
  const now = useNow()
  const e = eventsOf(s).find(x => x.id === id)
  if (!e) return <Empty title="This event doesn’t exist" action={<BtnLink to="/listening/competitors">Back to Competitors</BtnLink>} />
  const st = eventState(s, e)
  const c = competitorOf(s, e.competitor) ?? { id: e.competitor, name: competitorName(s, e.competitor), handle: competitorName(s, e.competitor) }
  const dismissed = s.listening.events[e.id]?.status === 'dismissed'
  return (
    <>
      <PageHead title={e.title} back={{ to: '/listening/competitors', label: 'Competitors' }}
        lead={<SocialAvatar name={c.handle} network={e.proof.network} org size={48} />}
        meta={[<Link key="c" to={`/listening/competitors/profile/${c.id}`}>{c.name}</Link>, e.type, dayLabel(e.at, now), ago(e.at, now)]}
        status={<Pill tone={IMPACT_TONE[e.impact]}>{e.impact} impact</Pill>} />
      <div className="event-layout">
        <section className="card pad" aria-label="The event"><EventBody e={e} impactPill={false} /></section>
        <aside className="card pad stack ls-moves">
          <SectionHead title="Counter-moves" action={<InfoPop label="Why Suggest" align="end">Anything that answers a competitor in public stays locked to Suggest: you publish it yourself.</InfoPop>} />
          {st ? (
            <div className="stack gap-2">
              {dismissed ? <Reopen onUndo={() => d({ type: 'listening/reopen', kind: 'events', id: e.id })} />
                : <span className="row tight"><Pill tone="ok"><Check size={12} aria-hidden />{EVENT_DONE[st.status === 'handed' ? 'handed' : 'done']}</Pill><b>{st.move}</b></span>}
              <p className="muted">{st.result}</p>
              {st.status === 'handed' && <BtnLink size="sm" className="self-start" to="/"><ArrowUpRight size={14} aria-hidden />Review on Desk</BtnLink>}
            </div>
          ) : (
            <Suggests agent="echo">
              <div className="options">
                {e.moves.map((m, i) => (
                  <Choice key={m.label} rec={i === 0 && m.kind !== 'none'} lead={m.kind !== 'none' ? <Mark agent={m.agent} /> : undefined}
                    onClick={() => d({ type: 'listening/move', event: e.id, index: i })}>{m.label}</Choice>
                ))}
              </div>
            </Suggests>
          )}
        </aside>
      </div>
    </>
  )
}

/** Card head with a fold: the title, its period, and « Show » / « Hide » on the right (nothing is lost, it waits a click). */
function Fold({ title, period, label, open, onToggle, children }: { title: React.ReactNode; period?: string; label: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <section className="card">
      <div className="card-head">
        <h2>{title}{period && <span className="ls-period">{period}</span>}</h2>
        <Btn size="sm" variant="ghost" aria-expanded={open} onClick={onToggle}>{open ? 'Hide' : label}{open ? <ChevronUp size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}</Btn>
      </div>
      {open && children}
    </section>
  )
}

function Benchmark() {
  const { s } = useStore()
  const now = useNow()
  const [params, setParams] = useSearchParams()
  const nets = benchNetworks(s)
  const net = nets.find(n => n === params.get('net')) ?? 'all'
  const [comp, setComp] = useState<string>('all')
  const [table, setTable] = useState(false)
  const [tops, setTops] = useState(false)
  const setParam = (k: string, v?: string) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); setParams(p, { replace: true }) }
  // Only competitors Echo still watches: a removed or paused one leaves the benchmark, as the Manage sheet promises.
  const watched = new Set(s.listening.watch.filter(w => w.tracking).map(w => w.id))
  const tracked = competitorsOf(s).filter(c => watched.has(c.id))
  const sov = shareOfVoice(s)
  const rows = [{ id: 'fernway', ...FERNWAY_ROW, us: true }, ...tracked.map(c => ({ ...c, us: false }))].map(r => ({ ...r, sov: sov[r.id] ?? 0 }))
  const backfilling = s.listening.watch.filter(w => w.tracking && !competitorReady(s, w))
  const posts = TOP_POSTS.filter(p => watched.has(p.competitor) && (comp === 'all' || p.competitor === comp) && (net === 'all' || p.network === net))
  return (
    <div className="stack lg">
      <div className="sl-bar flush">
        <Filters label="Network" value={net} onChange={v => setParam('net', v === 'all' ? undefined : v)} items={[{ value: 'all', label: 'All networks' }, ...nets.map(n => ({ value: n, label: NETWORK_LABEL[n] }))]} />
        <div className="sl-menus">
          <Btn size="sm" variant="ghost" onClick={() => setParam('manage', '1')}><Settings2 size={14} aria-hidden />Manage competitors</Btn>
          <MoreMenu aria-label="More for Competitors" items={[{ label: 'Echo’s lessons', onSelect: () => setParam('lessons', '1') }]} />
        </div>
      </div>
      {backfilling.map(w => <Thinking key={w.id} label={`Echo is reading ${w.name}’s last 30 days. Their numbers appear in about ${Math.max(1, Math.ceil((w.since + BACKFILL_MS - now) / 60_000))} min.`} />)}
      {net !== 'all' ? <NetworkBench n={net} /> : <>
        <CompetitorCards />
        <Fold title="Side by side" period="Last 30 days" label="Compare in a table" open={table} onToggle={() => setTable(o => !o)}>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Brand</th><th className="r">Followers</th><th className="r">Growth per month</th><th className="r">Posts per week</th><th className="r">Engagement rate</th><th>Main formats</th><th className="r">Share of voice</th></tr></thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.name} className={r.us ? 'us' : ''}>
                    <td>{r.us ? <b>{r.name}</b> : <Link to={`/listening/competitors/profile/${r.id}`}>{r.name}</Link>}</td>
                    <td className="r">{(r.followers / 1000).toFixed(0)}k</td>
                    <td className="r">+{r.growth}%</td>
                    <td className="r">{r.cadence}</td>
                    <td className="r">{r.er}%</td>
                    <td className="muted">{r.formats}</td>
                    <td className="r">{r.sov}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Fold>
      </>}
      <Fold title="Their top posts" period="Last 30 days" label={`Show ${plural(posts.length, 'post')}`} open={tops} onToggle={() => setTops(o => !o)}>
        <div className="card-body ls-fold-bar">
          <Select label="Competitor" value={comp} onChange={setComp} options={[{ value: 'all', label: 'Every competitor' }, ...tracked.map(c => ({ value: c.id, label: c.name }))]} />
        </div>
        {posts.length ? (
          <ul className="top-posts">
            {posts.map(p => (
              <li key={p.id}>
                <div className="row tight"><SocialAvatar name={competitorName(s, p.competitor)} network={p.network} org size={24} /><b>{competitorName(s, p.competitor)}</b><span className="meta">{p.format}</span></div>
                <p className="tp-title">{p.title}</p>
                <Meta className="num" items={[`${p.views} views`, `${p.er}% engagement`]} />
                <p className="tp-take"><Mark agent="echo" /><span>{p.takeaway}</span></p>
              </li>
            ))}
          </ul>
        ) : <div className="card-body"><Empty inline title="No top post for this choice yet." /></div>}
      </Fold>
      <ManageCompetitors open={params.get('manage') === '1'} onClose={() => setParam('manage')} />
      <LessonsSheet open={params.get('lessons') === '1'} onClose={() => setParam('lessons')} />
    </div>
  )
}

/** Every lesson Echo drew from the rivals, and what became of it. The open ones wait in Needs you. */
function LessonsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, d } = useStore()
  return (
    <Sheet open={open} onOpenChange={o => !o && onClose()} title="Echo’s lessons">
      <ul className="rows ls-rows">
        {LESSONS.map(l => {
          const st = s.listening.lessons[l.id]
          return (
            <li key={l.id} className="ls-row">
              <div className="ls-row-main">
                <b>{l.text}</b>
                <p className="meta">Idea: {l.idea}</p>
                <InfoPop label="Proof">{l.evidence}</InfoPop>
              </div>
              {st === 'tested' ? <Pill tone="ok"><Check size={12} aria-hidden />Test on your Desk</Pill>
                : st === 'dismissed' ? <Reopen onUndo={() => d({ type: 'listening/reopen', kind: 'lessons', id: l.id })} />
                : <Pill>In Needs you</Pill>}
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}

function Profile() {
  const { cid } = useParams()
  const { s } = useStore()
  const now = useNow()
  const [tops, setTops] = useState(false)
  const c = cid ? competitorOf(s, cid) : undefined
  const sov = shareOfVoice(s)
  if (!c) return <Empty title="Unknown competitor" action={<BtnLink to="/listening/competitors">Back to Competitors</BtnLink>} />
  const events = eventsOf(s).filter(e => e.competitor === c.id).sort((a, b) => b.at - a.at)
  const waiting = events.find(e => !eventState(s, e))
  const trend = sovTrend(s)
  const mood = competitorMood(c.id)
  const weeks = (trend.fernway ?? []).map((_, i, a) => (i === a.length - 1 ? 'This week' : `${a.length - 1 - i} wk ago`))
  const posts = TOP_POSTS.filter(p => p.competitor === c.id)
  const k = (n: number) => `${(n / 1000).toFixed(0)}k`
  return (
    <>
      <PageHead title={c.name} back={{ to: '/listening/competitors', label: 'Competitors' }} lead={<SocialAvatar name={c.name} org size={48} />}
        meta={[c.handle, c.price, <InfoPop key="p" label="Positioning">{c.positioning} Hero product: {c.hero}, {c.price}.</InfoPop>]}
        status={waiting ? <Pill tone={IMPACT_TONE[waiting.impact] ?? 'caution'}>Needs a move</Pill> : undefined}>
        {waiting && <BtnLink variant="primary" to={`/listening/competitors/${waiting.id}`}>Answer their {waiting.type.toLowerCase()}</BtnLink>}
      </PageHead>
      <div className="stack lg">
        <section className="card">
          <div className="card-head"><h2>Against you<span className="ls-period">Last 30 days</span></h2></div>
          <div className="card-body stack lg">
            <Metrics items={[
              { label: 'Followers', value: k(c.followers), note: `You: ${k(FERNWAY_ROW.followers)}` },
              { label: 'Engagement rate', value: `${c.er}%`, note: `You: ${FERNWAY_ROW.er}%` },
              { label: 'Posts per week', value: c.cadence, note: `You: ${FERNWAY_ROW.cadence}` },
              { label: 'Share of voice', value: `${sov[c.id] ?? 0}%`, note: `You: ${sov.fernway}%` },
            ]} />
            <div className="comp-charts">
              <div>
                <h3 className="section-title">Share of voice<span className="ls-period">6 weeks</span></h3>
                <LineChart h={160} labels={weeks} format={v => `${Math.round(v)}%`} label={`Share of voice, ${c.name} and Fernway, last 6 weeks`}
                  series={[{ name: c.name, data: trend[c.id] ?? [], tone: 'faint', dashed: true }, { name: 'Fernway', data: trend.fernway ?? [] }]} />
              </div>
              <div>
                <h3 className="section-title">How people talk about them<span className="ls-period">30 days</span></h3>
                <MoodBar positive={mood.positive} negative={mood.negative} />
              </div>
            </div>
          </div>
        </section>
        <section className="card">
          <div className="card-head"><h2>Recent events</h2></div>
          {events.length ? (
            <ul className="rows ls-rows">
              {events.map(e => {
                const st = eventState(s, e)
                return (
                  <li key={e.id} className="ls-row">
                    <div className="ls-row-main">
                      <Link to={`/listening/competitors/${e.id}`}>{e.title}</Link>
                      <Meta items={[e.type, ago(e.at, now), st && (st.status === 'dismissed' ? 'Dismissed' : EVENT_DONE[st.status === 'handed' ? 'handed' : 'done'])]} />
                    </div>
                    {!st && <Pill tone={IMPACT_TONE[e.impact] ?? 'caution'}>Needs a move</Pill>}
                  </li>
                )
              })}
            </ul>
          ) : <div className="card-body"><Empty inline title="No move spotted yet." /></div>}
        </section>
        <Fold title="Their top posts" label={posts.length ? `Show ${plural(posts.length, 'post')}` : 'Show'} open={tops} onToggle={() => setTops(o => !o)}>
          {posts.length ? (
            <ul className="rows ls-rows">
              {posts.map(p => (
                <li key={p.id} className="ls-row">
                  <div className="ls-row-main">
                    <span className="row tight"><Net n={p.network} />{p.title}</span>
                    <Meta items={[`${p.views} views`, `${p.er}% engagement`, p.takeaway]} />
                  </div>
                </li>
              ))}
            </ul>
          ) : <div className="card-body"><Empty inline title="Echo ranks their top posts once she has 30 days of them." /></div>}
        </Fold>
      </div>
    </>
  )
}

/* ---------- Mentions ---------- */
const PAGE = 20
type MShow = 'all' | Sentiment | 'risk' | 'hidden'
const MSHOW_LABEL: Record<MShow, string> = { all: 'All', negative: 'Negative', neutral: 'Neutral', positive: 'Positive', undefined: 'Undefined', risk: 'At risk', hidden: 'Hidden' }
const REPLIED = 'Reply on your Desk'

/** The mention feed as a standard list (matrix §14): states are filters with counts, the search, its topics and the
 *  product or tag are menus on the right, the rest (export, tags, alert rules) is in More. */
function Mentions() {
  const { s, d } = useStore()
  const now = useNow()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  // Show and product live in the address: ⌘K, the Desk and the spike link change them even when you're already here.
  const show = ((params.get('sentiment') ?? 'all') in MSHOW_LABEL ? params.get('sentiment') ?? 'all' : 'all') as MShow
  const product = params.get('product') || 'all'
  const [tag, setTag] = useState('all')
  const [managing, setManaging] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const setAll = (o: Record<string, string | undefined>) => { const p = new URLSearchParams(params); for (const [k, v] of Object.entries(o)) { if (v) p.set(k, v); else p.delete(k) } setParams(p, { replace: true }) }
  const setParam = (k: string, v?: string) => setAll({ [k]: v })
  const setShow = (v: MShow) => setParam('sentiment', v === 'all' ? undefined : v)
  const setProduct = (v: string) => setParam('product', v === 'all' ? undefined : v)
  const search = s.listening.searches.find(x => x.id === params.get('search'))
  const TAGS = s.listening.tagDefs.map(t => t.name)
  const mood = (m: Mention) => sentimentOf(s, m)
  const trends = search ? conversationTrends(s, search) : []
  const topic = trends.find(t => t.id === params.get('topic'))
  const feed = search ? allMentions(s).filter(m => inSearch(search, m) && (!topic || topic.ids.includes(m.id))) : allMentions(s)
  const visible = feed.filter(m => s.listening.mentions[m.id] !== 'hidden')
  const narrowed = (ms: Mention[]) => ms.filter(m => (product === 'all' || m.product === product) && (tag === 'all' || (s.listening.tags[m.id] ?? []).includes(tag)))
  const of = (k: MShow) => narrowed(k === 'hidden' ? feed.filter(m => s.listening.mentions[m.id] === 'hidden') : k === 'all' ? visible : k === 'risk' ? visible.filter(m => m.risk) : visible.filter(m => mood(m) === k))
  const counts = Object.fromEntries((Object.keys(MSHOW_LABEL) as MShow[]).map(k => [k, of(k).length])) as Record<MShow, number>
  const shownFilters = (Object.keys(MSHOW_LABEL) as MShow[]).filter(k => k === 'all' || counts[k] > 0 || k === show)
  const list = of(show).sort((a, b) => b.at - a.at)
  const hidden = show === 'hidden'
  const products = [...new Set(feed.map(m => m.product).filter(Boolean))] as string[]
  // A page of rows: the feed reads like a list, not a wall. Select all takes what's shown.
  const [page, setPage] = useState(PAGE)
  const shown = list.slice(0, page)
  const ids = useMemo(() => shown.map(m => m.id), [shown.map(m => m.id).join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const sel = useSelection(ids, `${show}-${product}-${tag}-${search?.id}`)
  const run = (op: MentionOp, extra: { tag?: string; sentiment?: Sentiment } = {}, which = [...sel.selected]) => { d({ type: 'listening/mentions', ids: which, op, ...extra }); sel.clear() }
  const answerable = [...sel.selected].filter(id => { const m = feed.find(x => x.id === id); return m && canReply(m) })
  const exportCSV = () => downloadFile(`fernway-mentions-${new Date(now).toISOString().slice(0, 10)}.csv`, toCSV([
    ['Date', 'Author', 'Network', 'Sentiment', 'Reach', 'Product', 'At risk', 'Tags', 'Text'],
    ...list.map(m => [new Date(m.at).toISOString(), m.author, m.network, mood(m), m.reach, m.product ?? '', m.risk ? 'yes' : '', (s.listening.tags[m.id] ?? []).join('; '), m.text]),
  ]))
  const open = feed.find(m => m.id === openId)
  const unseen = unseenNeeds(s, list)
  const sv = search && searchVolume(search, now, searchLive(s, search))
  const sc = search && moodCount(s, searchMentions(s, search))
  // The searches, the moving ones first: the menu says each one's volume, « N moving » says what moves.
  const mine = yourSearches(s)
  const moving = mine.filter(r => r.st.delta !== undefined)

  return (
    <div>
      <div className="sl-bar">
        <Filters label="Show" value={show} onChange={v => { setShow(v); setPage(PAGE) }} items={shownFilters.map(k => ({ value: k, label: MSHOW_LABEL[k], count: counts[k] }))} />
        <div className="sl-menus ls-menus">
          <Select label="Search" align="end" value={search?.id ?? 'all'} onChange={v => v === '__manage' ? setParam('searches', 'manage') : setAll({ search: v === 'all' ? undefined : v, topic: undefined })} options={[
            { value: 'all', label: 'All searches' },
            ...mine.map(({ x, st }) => ({ value: x.id, label: x.name, hint: st.collecting ? 'Collecting' : `${st.volume.toLocaleString('en-GB')} mentions` })),
            { value: '__manage', label: 'Manage searches…' },
          ]} />
          {search && sv && sc ? (
            <InfoPop label="About this search" align="end">
              <p><b>{search.keywords}</b>{search.exclude && <>, excluding {search.exclude}</>}</p>
              <p><span className="num">{sv.volume.toLocaleString('en-GB')}</span> mentions in 7 days{sv.collecting ? `, collecting ${Math.round(sv.progress * 100)}%` : ''}, {share(sc.negative, sc.total)} negative.</p>
              <p>Echo’s read: {searchRead(s, search)}</p>
            </InfoPop>
          ) : moving.length > 0 && (
            <InfoPop label={`${moving.length} moving`} align="end">
              {moving.map(({ x, st }) => <p key={x.id}><button type="button" className="link-btn" onClick={() => setAll({ search: x.id, topic: undefined })}>{x.name}</button>: {st.read ?? 'moving this week'}</p>)}
            </InfoPop>
          )}
          {trends.length > 0 && (
            <Select label="Talked about" align="end" value={topic?.id ?? 'all'} onChange={v => setParam('topic', v === 'all' ? undefined : v)}
              options={[{ value: 'all', label: 'Every topic' }, ...trends.map(t => ({ value: t.id, label: t.name, hint: plural(t.ids.length, 'mention') }))]} />
          )}
          <Select label="Product or tag" align="end" value={product !== 'all' ? `p:${product}` : tag !== 'all' ? `t:${tag}` : 'all'}
            onChange={v => { if (v.startsWith('p:')) { setProduct(v.slice(2)); setTag('all') } else if (v.startsWith('t:')) { setTag(v.slice(2)); setProduct('all') } else { setProduct('all'); setTag('all') } }}
            options={[{ value: 'all', label: 'Every product and tag' }, ...products.map(p => ({ value: `p:${p}`, label: p, hint: 'Product' })), ...TAGS.map(t => ({ value: `t:${t}`, label: t, hint: 'Tag' }))]} />
          {search && <Btn size="sm" variant="ghost" onClick={() => setReporting(true)}><Download size={14} aria-hidden />Export search</Btn>}
          <MoreMenu aria-label="More for Mentions" items={[
            { label: 'Manage tags…', icon: <Tag size={14} />, onSelect: () => setManaging(true) },
            { label: 'Echo’s alert rules', onSelect: () => nav('/agents/echo?tab=alerts') },
          ]} />
        </div>
      </div>
      {reporting && search && <ReportModal search={search} onClose={() => setReporting(false)} />}
      {!list.length ? <Empty title={sv?.collecting ? 'Echo is still collecting' : hidden ? 'Nothing hidden' : 'No mentions match'} body={sv?.collecting ? 'Mentions show up here as Echo reads the last 7 days.' : undefined}
        action={product !== 'all' || tag !== 'all' || show !== 'all' ? <Btn onClick={() => { setAll({ sentiment: undefined, product: undefined }); setTag('all') }}>Clear filters</Btn> : undefined} /> : (
        <section className="card sl-list" aria-label="Mentions">
          <BulkBar count={sel.count} noun={sel.count > 1 ? 'mentions selected' : 'mention selected'} onClear={sel.clear} actions={[
            ...(answerable.length ? [{ label: answerable.length === sel.count ? 'Ask Nova to reply' : `Ask Nova to reply to ${answerable.length}`, icon: <MessageSquareReply size={14} />, primary: true, onRun: () => run('nova', {}, answerable) }] : []),
            hidden ? { label: 'Unhide', icon: <Eye size={14} />, onRun: () => run('unhide') } : { label: 'Hide', icon: <EyeOff size={14} />, onRun: () => run('hide') },
            { label: 'Hand to Atlas', icon: <Send size={14} />, onRun: () => run('atlas') },
            { label: 'Tag', icon: <Tag size={14} />, items: TAGS.map(t => ({ label: t, onSelect: () => run('tag', { tag: t }) })) },
            { label: 'Sentiment', items: MOODS.map(x => ({ label: `Mark ${SENT_LABEL[x].toLowerCase()}`, onSelect: () => run('sentiment', { sentiment: x }) })) },
          ]} />
          <div className="sl-head">
            <SelectAll sel={sel} label="Select every mention shown" />
            <span className="spacer" />
            {unseen.length > 0 && !sel.count && <Btn size="sm" variant="ghost" onClick={() => d({ type: 'listening/seen', ids: unseen.map(m => m.id) })}><Check size={14} />Mark {unseen.length} as seen</Btn>}
            <Btn size="sm" variant="ghost" onClick={exportCSV}><Download size={14} aria-hidden />Export CSV</Btn>
          </div>
          {/* A feed (matrix §15): who said it, where, how it sounds, what they said, how far it went. */}
          <ul className="ls-feed">
            {shown.map(m => {
              const st = s.listening.mentions[m.id]
              const tags = s.listening.tags[m.id] ?? []
              const pending = s.listening.pendingTags[m.id] ?? []
              const openIt = () => { setOpenId(m.id); d({ type: 'listening/seen', ids: [m.id] }) }
              const more: MenuItem[] = [
                { label: 'Open', onSelect: openIt },
                // The row shows one answer (Reply, or Hand to Atlas where Nova can't reply); the other one waits here.
                ...(st !== 'handed' && canReply(m) && !s.handoffs.some(h => h.ref === `mention-post:${m.id}`) ? [{ label: 'Hand to Atlas', icon: <Send size={14} />, onSelect: () => run('atlas', {}, [m.id]) }] : []),
                { label: hidden ? 'Unhide' : 'Hide', icon: hidden ? <Eye size={14} /> : <EyeOff size={14} />, onSelect: () => run(hidden ? 'unhide' : 'hide', {}, [m.id]) },
                ...(m.network === 'X' ? [
                  { label: s.listening.liked?.[m.id] ? 'Unlike on X' : 'Like on X', onSelect: () => d({ type: 'listening/like', ids: [m.id], on: !s.listening.liked?.[m.id] }) },
                  ...(s.listening.reposted?.[m.id] || s.handoffs.some(h => h.ref === `repost:${m.id}`) ? [] : [{ label: 'Repost on X…', onSelect: () => d({ type: 'listening/repost', id: m.id }) }]),
                ] : []),
              ]
              return (
                <li key={m.id} className={`ls-item ${sel.has(m.id) ? 'picked' : ''}`}>
                  <SelectBox checked={sel.has(m.id)} visible={sel.count > 0} onToggle={shift => sel.toggle(m.id, shift)} label={`Select ${m.author}’s mention`} />
                  <SocialAvatar name={m.author} network={MENTION_NET[m.network]} org={!m.author.startsWith('@')} size={40} />
                  <div className="ls-item-main">
                    <div className="ls-item-head">
                      <button type="button" className={`link-title ${seenOf(s, m) ? '' : 'new'}`} onClick={openIt}>{m.author}</button>
                      <Meta items={[m.network, ago(m.at, now)]} />
                      <MoodPill mood={mood(m)} note={s.listening.sentiment[m.id] ? 'corrected' : learnedFor(s, m) ? 'learned' : undefined} />
                      {m.risk && <Pill tone="alert"><TriangleAlert size={12} aria-hidden />At risk</Pill>}
                    </div>
                    <p className="ls-item-text">{m.text}</p>
                    <div className="ls-item-meta">
                      <Meta items={[
                        <>Reach <b className="num">{m.reach.toLocaleString('en-GB')}</b></>,
                        s.listening.liked?.[m.id] && <><Heart size={12} aria-hidden />Liked</>,
                        s.listening.reposted?.[m.id] && 'Reposted',
                        m.product,
                        ...tags,
                      ]} />
                      {pending.map(t => <Btn key={t} size="xs" variant="ghost" aria-label={`Add Echo’s suggested tag ${t}`} onClick={() => d({ type: 'listening/tagAccept', id: m.id, tag: t })}><Plus size={12} />{t}</Btn>)}
                    </div>
                  </div>
                  <div className="ls-item-acts">
                    {st === 'replied' ? <Pill tone="ok"><Check size={12} aria-hidden />{REPLIED}</Pill> : st === 'handed' || s.handoffs.some(h => h.ref === `mention-post:${m.id}`) ? <Pill>With Atlas</Pill>
                      : canReply(m) ? <Btn size="sm" onClick={() => run('nova', {}, [m.id])} aria-label={`Ask Nova to reply to ${m.author}`}><MessageSquareReply size={14} aria-hidden />Reply</Btn>
                      : <Btn size="sm" onClick={() => run('atlas', {}, [m.id])} aria-label={`Hand ${m.author}’s mention to Atlas`}><Send size={14} aria-hidden />Hand to Atlas</Btn>}
                    <MoreMenu aria-label={`More for ${m.author}’s mention`} items={more} />
                  </div>
                </li>
              )
            })}
          </ul>
          {list.length > page && <div className="sl-more"><Btn size="sm" variant="ghost" onClick={() => setPage(p => p + PAGE)}>Show {Math.min(PAGE, list.length - page)} more of {list.length - page}<ChevronDown size={14} aria-hidden /></Btn></div>}
        </section>
      )}

      <ManageTags open={managing} onClose={() => setManaging(false)} />
      <ManageSearches open={params.get('searches') === 'manage'} onClose={() => setParam('searches')} onPick={id => { const p = new URLSearchParams(params); p.delete('searches'); p.set('search', id); setParams(p, { replace: true }) }} />
      {open && (() => {
        const state = s.listening.mentions[open.id]
        const withAtlas = s.handoffs.some(h => h.ref === `mention-post:${open.id}`) || state === 'handed'
        const at = list.findIndex(m => m.id === open.id)
        const toAtlas = () => run('atlas', {}, [open.id])
        const tags = s.listening.tags[open.id] ?? []
        const addTag = <Menu align="start" trigger={<Btn size="xs" variant="ghost"><Tag size={12} />Add tag</Btn>} items={TAGS.map(t => ({ label: t, onSelect: () => d({ type: 'listening/mentions', ids: [open.id], op: 'tag', tag: t }) }))} />
        return (
          <Sheet open onOpenChange={o => !o && setOpenId(null)}
            head={<SocialAvatar name={open.author} network={MENTION_NET[open.network]} org={!open.author.startsWith('@')} size={40} />}
            title={open.author} meta={[open.network, ago(open.at, now)]}
            status={state === 'hidden' ? <Pill>Hidden</Pill> : state === 'replied' ? <Pill tone="ok">{REPLIED}</Pill> : withAtlas ? <Pill>With Atlas</Pill> : open.risk ? <Pill tone="alert">At risk</Pill> : undefined}
            nav={at >= 0 ? { noun: 'mention', prev: at > 0 ? () => setOpenId(list[at - 1].id) : undefined, next: at < list.length - 1 ? () => setOpenId(list[at + 1].id) : undefined } : undefined}
            tools={<Menu align="end" trigger={<Btn variant="ghost" icon size="sm" aria-label="More actions"><MoreHorizontal size={16} /></Btn>} items={[
              // Without a pending Ask (already answered or hidden), Hand to Atlas stays reachable here.
              ...(state && !withAtlas ? [{ label: 'Hand to Atlas', icon: <Send size={14} />, onSelect: toAtlas }] : []),
              state === 'hidden' ? { label: 'Unhide', icon: <Eye size={14} />, onSelect: () => run('unhide', {}, [open.id]) } : { label: 'Hide', icon: <EyeOff size={14} />, onSelect: () => { run('hide', {}, [open.id]); setOpenId(null) } },
            ]} />}>
            <div className="obj-panel">
              {!state && !withAtlas && !canReply(open) && (
                <Ask agents={['echo']} title="Worth a post?" actions={<Btn variant="primary" onClick={toAtlas}><Send size={14} />Hand to Atlas</Btn>}>
                  <p>Nova can’t answer on {open.network} from here. If it’s worth sharing, Atlas turns it into a post for your approval.</p>
                </Ask>
              )}
              {!state && !withAtlas && canReply(open) && (
                <Ask agents={['echo']} title={`Reply to ${open.author}?`} actions={<>
                  <Btn variant="primary" onClick={() => run('nova', {}, [open.id])}><MessageSquareReply size={14} />Ask Nova to reply</Btn>
                  <Btn onClick={toAtlas}><Send size={14} />Hand to Atlas</Btn>
                </>}>
                  <p>{open.risk ? 'Echo flags this one as a reputation risk. A reply within the hour keeps it from spreading.' : `A ${SENT_LABEL[mood(open)].toLowerCase()} mention reaching ${open.reach.toLocaleString('en-GB')} people.`}</p>
                </Ask>
              )}
              <ObjectBody
                main={<blockquote className="ls-quote">{open.text}</blockquote>}
                aside={<Props rows={[
                  { label: 'Reach', value: <span className="num">{open.reach.toLocaleString('en-GB')} people</span> },
                  { label: 'Sentiment', value: <>
                    <Seg size="sm" name={`mood-${open.id}`} label="Sentiment" value={mood(open)} onChange={x => d({ type: 'listening/mentions', ids: [open.id], op: 'sentiment', sentiment: x })}
                      options={MOODS.map(x => ({ value: x, label: SENT_LABEL[x] }))} />
                    {s.listening.sentiment[open.id] ? <span className="muted t-sm">You corrected Echo</span> : learnedFor(s, open) && <span className="muted t-sm">Echo read “{learnedFor(s, open)!.word}” with your Playbook rule</span>}
                  </> },
                  { label: 'Product', value: open.product },
                  { label: 'Tags', value: tags.length ? <>{tags.map(t => <span key={t} className="chip">{t}</span>)}{addTag}</> : undefined, empty: addTag },
                ]} />}
              />
            </div>
          </Sheet>
        )
      })()}
    </div>
  )
}

/** Export search: Echo writes the report from the screen's numbers; Sam picks the sections, downloads it or sends it to Claire. */
function ReportModal({ search, onClose }: { search: Search; onClose: () => void }) {
  const { s, d } = useStore()
  const now = useNow()
  const [on, setOn] = useState<ReportSection[]>(REPORT_SECTIONS.map(x => x.id))
  const r = listeningReport(s, search, on)
  const toggle = (id: ReportSection, v: boolean) => setOn(cur => REPORT_SECTIONS.map(x => x.id).filter(x => (x === id ? v : cur.includes(x))))
  const sent = s.handoffs.some(h => h.ref === `report:${search.id}` && h.lane === 'claire')
  return (
    <Modal open onOpenChange={o => !o && onClose()} title={`Export “${search.name}”`}
      footer={<><span className="row tight meta"><Mark agent="echo" />Written by Echo from this search</span><span className="spacer" />
        <Btn disabled={!on.length || sent} onClick={() => { d({ type: 'listening/reportClaire', search: search.id, sections: on }); onClose() }}>{sent ? 'With Claire' : 'Send to Claire'}</Btn>
        <Btn variant="primary" disabled={!on.length} onClick={() => downloadFile(`fernway-listening-${search.name.toLowerCase().replace(/\W+/g, '-')}-${new Date(now).toISOString().slice(0, 10)}.md`, r.text, 'text/markdown')}><Download size={14} />Download</Btn></>}>
      <div className="stack">
        <div className="row ls-report-sections" role="group" aria-label="Sections">
          {REPORT_SECTIONS.map(x => <Switch key={x.id} label={x.label} checked={on.includes(x.id)} onChange={v => toggle(x.id, v)} />)}
        </div>
        {on.length ? <div className="ls-report">{r.text.split('\n\n').map((b, i) => b.startsWith('# ') ? <h3 key={i} className="obj-sec-h">{b.slice(2)}</h3>
          : b.startsWith('## ') ? <h4 key={i} className="section-title flush">{b.slice(3)}</h4>
          : b.startsWith('- ') ? <ul key={i}>{b.split('\n').map(l => <li key={l}>{l.slice(2)}</li>)}</ul>
          : <p key={i}>{b}</p>)}</div> : <Empty inline title="Pick at least one section." />}
      </div>
    </Modal>
  )
}

/* ---------- Searches: a settings Sheet of Mentions (matrix §9) ---------- */
function ManageSearches({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (id: string) => void }) {
  const { s, d } = useStore()
  const now = useNow()
  const [edit, setEdit] = useState<Search | null>(null)
  const blank: Search = { id: '', name: '', keywords: '', exclude: '', volume: 0 }
  const full = activeSearches(s) >= searchCap(s)
  return (
    <Sheet open={open} onOpenChange={o => { if (!o) { setEdit(null); onClose() } }} title="Searches">
      <div className="stack">
        <div className="ls-sheet-intro">
          <p className="meta"><span className="num">{activeSearches(s)} of {searchCap(s)}</span>&nbsp;search slots in use&nbsp;<InfoPop label="How Echo searches">Echo checks every search every 15 minutes across social networks, news, blogs and forums. She raises a match on your Desk by her alert rules.</InfoPop></p>
          {!edit && <Btn size="sm" variant="primary" className="blue" onClick={() => setEdit(blank)} disabled={full} title={full ? `All ${searchCap(s)} slots are in use` : undefined}><Plus size={14} />New search</Btn>}
        </div>
        {edit && <SearchForm key={edit.id || 'new'} search={edit} onClose={() => setEdit(null)} />}
        {s.listening.searches.length ? (
          <ul className="rows ls-rows">
            {s.listening.searches.map(x => {
              const v = searchVolume(x, now, searchLive(s, x))
              return (
                <li key={x.id} className="ls-row">
                  <div className="ls-row-main">
                    <button type="button" className="link-btn ls-row-name" disabled={x.paused} onClick={() => { setEdit(null); onPick(x.id) }}>{x.name}</button>
                    <Meta items={[x.keywords, x.exclude && `excluding ${x.exclude}`, x.paused ? 'Paused' : v.collecting ? undefined : `${plural(v.volume, 'mention')} in 7 days`]} />
                  </div>
                  {!x.paused && v.collecting && <Pill tone="caution" dot>Collecting · {Math.round(v.progress * 100)}%</Pill>}
                  <Switch checked={!x.paused} onChange={() => d({ type: 'listening/searchToggle', id: x.id })} label={`Track ${x.name}`} hideLabel />
                  <Btn size="sm" variant="ghost" icon aria-label={`Edit ${x.name}`} title={`Edit ${x.name}`} onClick={() => setEdit(x)}><Pencil size={14} /></Btn>
                  <MoreMenu aria-label={`More for ${x.name}`} items={[
                    { label: 'Delete', icon: <Trash2 size={14} />, danger: true, onSelect: () => d({ type: 'core/do', agent: 'echo', do: { type: 'listening/searchDelete', id: x.id }, undo: [{ type: 'listening/searchSave', search: x }], text: `Deleted “${x.name}”. Echo stopped tracking it.` }) },
                  ]} />
                </li>
              )
            })}
          </ul>
        ) : <Empty inline title="No searches yet." body="Add one to start tracking a brand, product or topic." />}
        <BtnLink size="sm" variant="ghost" className="self-start" to="/agents/echo?tab=alerts">Echo’s alert rules</BtnLink>
      </div>
    </Sheet>
  )
}

/** The add / edit form, inline on top of the list (matrix §9). */
function SearchForm({ search, onClose }: { search: Search; onClose: () => void }) {
  const { d } = useStore()
  const [v, setV] = useState(search)
  const valid = v.name.trim() && v.keywords.trim()
  const save = () => { if (valid) { d({ type: 'listening/searchSave', search: { ...v, name: v.name.trim() } }); onClose() } }
  return (
    <form className="stack ls-form" aria-label={search.id ? `Edit “${search.name}”` : 'New search'} onSubmit={e => { e.preventDefault(); save() }}>
      <Field id="sn" label="Name"><input id="sn" className="input" autoFocus value={v.name} onChange={e => setV({ ...v, name: e.target.value })} placeholder="Winter campaign" /></Field>
      <Field id="sk" label="Keywords" hint="Separate with commas. Echo matches any of them; every word of a keyword must be there."><input id="sk" className="input" value={v.keywords} onChange={e => setV({ ...v, keywords: e.target.value })} placeholder="Storm Jacket, #fernwaywinter" /></Field>
      <Field id="se" label="Exclude"><input id="se" className="input" value={v.exclude} onChange={e => setV({ ...v, exclude: e.target.value })} placeholder="storm warning" /></Field>
      <div className="row ls-form-acts"><span className="spacer" /><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="primary" className="blue" type="submit" disabled={!valid}>{search.id ? 'Save' : 'Start tracking'}</Btn></div>
    </form>
  )
}

/** One network side by side: Iris's numbers for Fernway, Echo's for the rivals, and Echo's reading. */
function NetworkBench({ n }: { n: Network }) {
  const { s, d } = useStore()
  const rows = networkRows(s, n)
  const read = networkRead(s, n)
  const mine = ourTop(n)
  const theirs = read.them && theirTop(n, read.them.id)
  return (
    <>
      <section className="card pad">
        <Suggests agent="echo" label={`Echo’s read · ${NETWORK_LABEL[n]}`}>
          <p className="ls-read">{read.text}</p>
          {read.them && read.them.er > (rows.find(r => r.us)?.er ?? 0) && <Btn size="sm" className="suggested" onClick={() => d({ type: 'listening/testFormat', network: n, competitor: read.them!.id })}><Mark agent="atlas" />Atlas tests their format</Btn>}
        </Suggests>
      </section>
      <section className="card">
        <div className="card-head"><h2 className="row tight"><Net n={n} />{NETWORK_LABEL[n]}<span className="ls-period">Last 30 days</span></h2><span className="meta">Ranked by engagement rate</span></div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Brand</th><th className="r">Followers</th><th className="r">Posts per week</th><th className="r">Engagement rate</th><th className="r">Rank</th></tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} className={r.us ? 'us' : ''}>
                  <td>{r.us ? <b>{r.name}</b> : <Link to={`/listening/competitors/profile/${r.id}`}>{r.name}</Link>}</td>
                  <td className="r">{(r.followers / 1000).toFixed(r.followers < 10000 ? 1 : 0)}k</td>
                  <td className="r">{r.perWeek}</td>
                  <td className="r">{r.er}%</td>
                  <td className="r">{r.rank} of {rows.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {(mine || theirs) && (
        <section className="card">
          <div className="card-head"><h2>Best post · yours and {read.them?.name ?? 'theirs'}</h2></div>
          <ul className="top-posts">
            {mine && <li><div className="row tight"><b>Fernway</b><span className="meta">by {mine.author}</span></div><p className="tp-title">{mine.title}</p><Meta className="num" items={[`${mine.reach.toLocaleString('en-GB')} reach`, `${mine.er}% engagement`]} /></li>}
            {theirs && <li><div className="row tight"><b>{competitorName(s, theirs.competitor)}</b><span className="meta">{theirs.format}</span></div><p className="tp-title">{theirs.title}</p><Meta className="num" items={[`${theirs.views} views`, `${theirs.er}% engagement`]} /><p className="tp-take"><Mark agent="echo" /><span>{theirs.takeaway}</span></p></li>}
          </ul>
        </section>
      )}
    </>
  )
}

/* ---------- Tags: a settings Sheet of Mentions (matrix §9) ---------- */
function ManageTags({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, d } = useStore()
  const [name, setName] = useState('')
  const used = (n: string) => Object.values(s.listening.tags).filter(ts => ts.includes(n)).length
  const save = (def: TagDef) => d({ type: 'listening/tagSave', def })
  const kinds: (TagRule['kind'] | 'none')[] = ['none', 'product', 'press', 'creator', 'competitor', 'word']
  const add = () => { const n = name.trim(); if (n && !s.listening.tagDefs.some(t => t.name === n)) { save({ id: '', name: n }); setName('') } }
  return (
    <Sheet open={open} onOpenChange={o => !o && onClose()} title="Mention tags">
      <div className="stack">
        <p className="meta">Echo applies a tag’s rule to every mention she files. Changing a rule tags the matching mentions at once; Undo is in the journal.</p>
        <form className="row nowrap ls-add" onSubmit={e => { e.preventDefault(); add() }}>
          <input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="New tag name" aria-label="New tag name" />
          <Btn size="sm" type="submit" disabled={!name.trim() || s.listening.tagDefs.some(t => t.name === name.trim())}><Plus size={14} />Add</Btn>
        </form>
        <ul className="rows ls-rows">
          {s.listening.tagDefs.map(t => (
            <li key={t.id} className="ls-row ls-tagdef">
              <input className="input" defaultValue={t.name} aria-label={`Name of the tag ${t.name}`} onBlur={e => { const v = e.target.value.trim(); if (v && v !== t.name) save({ ...t, name: v }) }} onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
              <Select label={`Rule of ${t.name}`} value={t.rule?.kind ?? 'none'} onChange={k => save({ ...t, rule: k === 'none' ? undefined : { kind: k, value: k === 'word' ? t.rule?.value ?? '' : undefined } })}
                options={kinds.map(k => ({ value: k, label: k === 'none' ? 'No rule' : RULE_LABEL[k] }))} />
              <span className="meta num ls-tag-used" title={ruleText(t.rule)}>{plural(used(t.name), 'mention')}</span>
              <Btn size="xs" variant="ghost" icon aria-label={`Delete the tag ${t.name}`} title={`Delete the tag ${t.name}`} onClick={() => d({ type: 'listening/tagDelete', id: t.id })}><Trash2 size={12} /></Btn>
              {t.rule?.kind === 'word' && <input className="input ls-tag-words" defaultValue={t.rule.value} placeholder="repair, fix" aria-label={`Words for ${t.name}`} onBlur={e => { const v = e.target.value.trim(); if (v !== t.rule?.value) save({ ...t, rule: { kind: 'word', value: v } }) }} />}
            </li>
          ))}
        </ul>
      </div>
    </Sheet>
  )
}
