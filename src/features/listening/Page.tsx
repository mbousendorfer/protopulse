import { useMemo, useState } from 'react'
import ManageCompetitors from './Manage'
import { CreatorSheet, EchoBrief, EchoNeeds, Followed, IMPACT_TONE } from './Needs'
import { CompetitorCards, MoodBar } from './Overview'
import { LineChart } from '../../ui/charts'
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, ChevronDown, MoreHorizontal, Download, Eye, EyeOff, Frown, Heart, HelpCircle, Meh, MessageSquareReply, Smile, Pause, Pencil, Play, Plus, Send, Settings2, Star, Tag, Trash2, TriangleAlert } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import type { Network } from '../../app/types'
import { ago, dayLabel } from '../../app/time'
import { NETWORK_LABEL } from '../../data/agents'
import { FERNWAY_ROW, LESSONS, TOP_POSTS, type Mention, type Search, type Sentiment } from '../../data/listening'
import { canReply, MENTION_NET, type MentionOp } from './slice'
import { RULE_LABEL, ruleText, type TagDef, type TagRule } from './tags'
import { listeningReport, REPORT_SECTIONS, type ReportSection, conversationTrends, yourSearches, learnCandidate, learnedFor, relearned, eventState, creatorsOf, seenOf, unseenNeeds, benchNetworks, networkRead, networkRows, ourTop, theirTop, inSearch, searchLive, searchMentions, searchRead, moodCount, share, BACKFILL_MS, competitorName, competitorOf, competitorReady, competitorsOf, eventsOf, shareOfVoice, activeSearches, allMentions, searchCap, searchVolume, sentimentOf, sovTrend, competitorMood } from './model'
import { BulkBar, SelectAll, SelectBox, useSelection } from '../../ui/Selection'
import { downloadFile, toCSV } from '../insights/alerts'
import { Btn, Empty, Filters, Mark, Menu, Modal, Net, PageHead, Pill, Seg, Sheet, Suggests, Switch, Tabs } from '../../ui'
import { Ask, ObjectBody, Props } from '../../ui/ObjectPanel'
import { Reopen } from '../../ui/Feedback'
import './listening.css'
import { SocialAvatar } from '../../ui/SocialAvatar'
import { InfoPop } from '../../ui/More'
import { plural } from './list'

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
  // Shared layout: brief, Needs you, then the workspace. An object page under a tab (an event, a profile) is the workspace alone.
  const tab: Tab = seg === 'competitors' || seg === 'watching' || seg === 'done' ? seg : 'mentions'
  const old = params.get('show')
  if (!seg && (old === 'watching' || old === 'done')) return <Navigate to={`/listening/${old}`} replace />
  const creator = creatorsOf(s).find(c => c.handle === params.get('c'))
  return (
    <div className="page listening">
      <PageHead agent="echo" title="Listening" />
      {!sub && <><EchoBrief /><EchoNeeds /></>}
      <Tabs value={tab} onChange={v => nav(`/listening/${v}`)} items={[
        { value: 'mentions', label: 'Mentions' },
        { value: 'competitors', label: 'Competitors' },
        { value: 'watching', label: 'Watching' },
        { value: 'done', label: 'Done' },
      ]} />
      <Routes>
        <Route index element={<Mentions />} />
        <Route path="competitors" element={<Benchmark />} />
        <Route path="competitors/benchmark" element={<Moved to={p => `/listening/competitors${p.get('net') ? `?net=${p.get('net')}` : ''}`} />} />
        <Route path="competitors/manage" element={<ManageCompetitors />} />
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
function EventView() {
  const { id } = useParams()
  const { s, d } = useStore()
  const now = useNow()
  const nav = useNavigate()
  const e = eventsOf(s).find(x => x.id === id)
  if (!e) return <Empty title="This event doesn’t exist" action={<Btn onClick={() => nav('/listening')}>Back to Listening</Btn>} />
  const st = eventState(s, e)
  const c = competitorOf(s, e.competitor) ?? { id: e.competitor, name: competitorName(s, e.competitor), handle: competitorName(s, e.competitor) }
  return (
    <div className="event-layout">
      <div className="stack">
        <Btn variant="ghost" size="sm" onClick={() => nav('/listening')} className="self-start"><ArrowLeft size={14} />Listening</Btn>
        <div className="row tight"><Link to={`/listening/competitors/profile/${c.id}`}><b>{c.name}</b></Link><span className="chip">{e.type}</span><span className="mono faint">{dayLabel(e.at, now)} · {ago(e.at, now)}</span></div>
        <h1 className="event-title">{e.title}</h1>
        <section className="card pad proof">
          <div className="faint proof-label row tight"><SocialAvatar name={c.handle} network={e.proof.network} org size={24} />Proof · {NETWORK_LABEL[e.proof.network]} · {c.handle}</div>
          <blockquote>{e.proof.text}</blockquote>
          <span className="num">{e.proof.metric}</span>
        </section>
        <section className="card pad">
          <div className="section-title">Estimated impact <Pill tone={IMPACT_TONE[e.impact]}>{e.impact}</Pill></div>
          <p className="muted">{e.impactWhy}</p>
        </section>
        <section className="card pad echo-read">
          <Mark agent="echo" />
          <div><div className="section-title mb-1">Echo’s read</div><p>{e.read}</p></div>
        </section>
      </div>
      <aside className="card pad stack moves">
        <h2 className="side-title">Counter-moves</h2>
        {st ? (
          <div className={`move-done ${st.status}`}>
            <Check size={16} />
            <div><b>{st.move}</b><p>{st.result}</p>
              {st.status === 'handed' && <Link to="/" className="btn sm">Review on Desk</Link>}
            </div>
          </div>
        ) : (
          <Suggests agent="echo"><ol className="move-list">
            {e.moves.map((m, i) => (
              <li key={m.label}>
                <button className={`choice ${i === 0 && m.kind !== 'none' ? 'rec' : ''}`} onClick={() => d({ type: 'listening/move', event: e.id, index: i })}>
                  {m.kind !== 'none' && <Mark agent={m.agent} />}
                  <span className="move-label">{m.label}</span>
                  {i === 0 && m.kind !== 'none' && <span className="rec-tag"><Star size={12} aria-hidden />Recommended</span>}
                  <ArrowRight size={16} className="go" aria-hidden />
                </button>
              </li>
            ))}
          </ol></Suggests>
        )}
        <p className="faint t-xs">Anything that answers a competitor in public stays locked to Suggest: you publish it yourself.</p>
      </aside>
    </div>
  )
}

function Benchmark() {
  const { s, d } = useStore()
  const now = useNow()
  const [params, setParams] = useSearchParams()
  const nets = benchNetworks(s)
  const net = nets.find(n => n === params.get('net')) ?? 'all'
  const [comp, setComp] = useState<string>('all')
  // Only competitors Echo still watches: a removed or paused one leaves the benchmark, as the Manage page promises.
  const watched = new Set(s.listening.watch.filter(w => w.tracking).map(w => w.id))
  const tracked = competitorsOf(s).filter(c => watched.has(c.id))
  const sov = shareOfVoice(s)
  const rows = [{ id: 'fernway', ...FERNWAY_ROW, us: true }, ...tracked.map(c => ({ ...c, us: false }))].map(r => ({ ...r, sov: sov[r.id] ?? 0 }))
  const backfilling = s.listening.watch.filter(w => w.tracking && !competitorReady(s, w))
  const posts = TOP_POSTS.filter(p => watched.has(p.competitor) && (comp === 'all' || p.competitor === comp) && (net === 'all' || p.network === net))
  return (
    <div className="stack lg">
      <div className="sl-bar flush">
        <Filters label="Network" value={net} onChange={v => setParams(v === 'all' ? {} : { net: v })} items={[{ value: 'all', label: 'All networks' }, ...nets.map(n => ({ value: n, label: NETWORK_LABEL[n] }))]} />
        <Link to="/listening/competitors/manage" className="btn sm ghost"><Settings2 size={14} />Manage competitors</Link>
      </div>
      {net !== 'all' ? <NetworkBench n={net} /> : <>
      <CompetitorCards />
      <section className="card">
        <div className="card-head"><h2>Side by side <span className="faint">· last 30 days</span></h2></div>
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
        {backfilling.length > 0 && <div className="card-body">
          {backfilling.map(w => <p key={w.id} className="row tight muted"><Mark agent="echo" />Echo is reading {w.name}’s last 30 days. Their row appears in about {Math.max(1, Math.ceil((w.since + BACKFILL_MS - now) / 60_000))} min.</p>)}
        </div>}
      </section>
      </>}

      <section className="card">
        <div className="card-head"><h2 className="row tight"><Mark agent="echo" />Lessons</h2></div>
        <ul className="rows">
          {LESSONS.map(l => {
            const st = s.listening.lessons[l.id]
            return (
              <li key={l.id} className={`lesson ${st ?? ''}`}>
                <div>
                  <b>{l.text}</b>
                  <p className="muted">Idea: {l.idea} <InfoPop label="Proof">{l.evidence}</InfoPop></p>
                </div>
                {st === 'tested' ? <Pill>Test on your Desk</Pill> : st === 'dismissed' ? <Reopen onUndo={() => d({ type: 'listening/reopen', kind: 'lessons', id: l.id })} /> : (
                  <div className="row nowrap">
                    <Btn size="sm" variant="primary" className="suggested" title="Suggested by Echo" onClick={() => d({ type: 'listening/lesson', id: l.id, test: true })}><Mark agent="echo" />Test it</Btn>
                    <Btn size="sm" variant="ghost" onClick={() => d({ type: 'listening/lesson', id: l.id, test: false })}>Dismiss</Btn>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Their top posts <span className="faint">· 30 days</span></h2>
          <Filters label="Competitor" value={comp} onChange={setComp} items={[{ value: 'all', label: 'All' }, ...tracked.map(c => ({ value: c.id, label: c.name }))]} />
        </div>
        <ul className="top-posts">
          {posts.map(p => (
            <li key={p.id}>
              <div className="row tight"><SocialAvatar name={competitorName(s, p.competitor)} network={p.network} org size={24} /><b>{competitorName(s, p.competitor)}</b><span className="faint">· {p.format}</span></div>
              <p className="tp-title">{p.title}</p>
              <p className="num faint">{p.views} views · {p.er}% engagement</p>
              <p className="tp-take"><Mark agent="echo" /><span>{p.takeaway}</span></p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function Profile() {
  const { cid } = useParams()
  const { s } = useStore()
  const now = useNow()
  const nav = useNavigate()
  const c = cid ? competitorOf(s, cid) : undefined
  const sov = shareOfVoice(s)
  if (!c) return <Empty title="Unknown competitor" action={<Btn onClick={() => nav('/listening/competitors')}>Competitors</Btn>} />
  const events = eventsOf(s).filter(e => e.competitor === c.id).sort((a, b) => b.at - a.at)
  const waiting = events.find(e => !eventState(s, e))
  const trend = sovTrend(s)
  const mood = competitorMood(c.id)
  const weeks = (trend.fernway ?? []).map((_, i, a) => (i === a.length - 1 ? 'This week' : `${a.length - 1 - i} wk ago`))
  const VS = [
    { k: 'Followers', them: `${(c.followers / 1000).toFixed(0)}k`, you: `${(FERNWAY_ROW.followers / 1000).toFixed(0)}k` },
    { k: 'Engagement rate', them: `${c.er}%`, you: `${FERNWAY_ROW.er}%` },
    { k: 'Posts per week', them: `${c.cadence}`, you: `${FERNWAY_ROW.cadence}` },
    { k: 'Share of voice', them: `${sov[c.id] ?? 0}%`, you: `${sov.fernway}%` },
  ]
  return (
    <div className="stack lg">
      <Btn variant="ghost" size="sm" onClick={() => nav('/listening/competitors')} className="self-start"><ArrowLeft size={14} />Competitors</Btn>
      <header className="comp-hero">
        <SocialAvatar name={c.name} org size={48} />
        <div className="grow">
          <h1 className="event-title">{c.name}</h1>
          <p className="muted">{c.handle} · {c.price}</p>
        </div>
        {waiting && <Link to={`/listening/competitors/${waiting.id}`} className="btn primary">Answer their {waiting.type.toLowerCase()}</Link>}
      </header>
      <p className="muted mw-70ch">{c.positioning}</p>
      <section className="card">
        <div className="card-head"><h2>Against you <span className="faint">· last 30 days</span></h2></div>
        <dl className="comp-vs">
          {VS.map(v => <div key={v.k}><dt>{v.k}</dt><dd><b className="num">{v.them}</b><span>you {v.you}</span></dd></div>)}
        </dl>
        <div className="comp-charts">
          <div>
            <div className="section-title">Share of voice <span className="faint">· 6 weeks</span></div>
            <LineChart h={160} labels={weeks} format={v => `${Math.round(v)}%`} label={`Share of voice, ${c.name} and Fernway, last 6 weeks`}
              series={[{ name: c.name, data: trend[c.id] ?? [], tone: 'faint', dashed: true }, { name: 'Fernway', data: trend.fernway ?? [] }]} />
          </div>
          <div>
            <div className="section-title">How people talk about them <span className="faint">· 30 days</span></div>
            <MoodBar positive={mood.positive} negative={mood.negative} label={`How people talk about ${c.name}`} />
          </div>
        </div>
      </section>
      <div className="grid-2">
        <section className="card">
          <div className="card-head"><h2>Recent events</h2></div>
          <ul className="rows">
            {events.map(e => {
              const st = eventState(s, e)
              return (
                <li key={e.id} className="prof-ev">
                  <Link to={`/listening/competitors/${e.id}`}>{e.title}</Link>
                  <span className="row tight"><span className="chip">{e.type}</span><span className="mono faint">{ago(e.at, now)}</span>{st ? <span className="faint">· {st.status === 'dismissed' ? 'Dismissed' : 'Handled'}</span> : <Pill tone="caution">Needs a move</Pill>}</span>
                </li>
              )
            })}
          </ul>
        </section>
        <section className="card">
          <div className="card-head"><h2>Their top posts</h2><span className="faint">Hero product: {c.hero} · {c.price}</span></div>
          <ul className="rows">
            {!TOP_POSTS.some(p => p.competitor === c.id) && <li className="faint">Echo ranks their top posts once she has 30 days of them.</li>}
            {TOP_POSTS.filter(p => p.competitor === c.id).map(p => (
              <li key={p.id} className="prof-ev">
                <span className="row tight"><Net n={p.network} />{p.title}</span>
                <span className="faint">{p.views} views · {p.er}% · {p.takeaway}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

/* ---------- Mentions ---------- */
const PAGE = 20
const SENT_LABEL: Record<Sentiment, string> = { positive: 'Positive', neutral: 'Neutral', negative: 'Negative', undefined: 'Undefined' }
const MOODS: Sentiment[] = ['positive', 'neutral', 'negative', 'undefined']
const MOOD_ICON = { positive: Smile, neutral: Meh, negative: Frown, undefined: HelpCircle } as const
type MShow = 'all' | Sentiment | 'risk' | 'hidden'
const MSHOW_LABEL: Record<MShow, string> = { all: 'All', negative: 'Negative', neutral: 'Neutral', positive: 'Positive', undefined: 'Undefined', risk: 'At risk', hidden: 'Hidden' }

/** The mention feed as a standard list (matrix §14): sentiment and state are filters, the search and product or tag
 *  are menus, searches are managed from the search menu. */
function Mentions() {
  const { s, d } = useStore()
  const now = useNow()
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
  const narrowLabel = product !== 'all' ? product : tag !== 'all' ? tag : 'Product or tag'
  const sv = search && searchVolume(search, now, searchLive(s, search))
  const sc = search && moodCount(s, searchMentions(s, search))

  return (
    <div>
      <div className="sl-bar">
        <Filters label="Show" value={show} onChange={v => { setShow(v); setPage(PAGE) }} items={shownFilters.map(k => ({ value: k, label: MSHOW_LABEL[k], count: counts[k] }))} />
        <div className="sl-menus">
          <Menu align="end" trigger={<Btn size="sm" variant="ghost">{search?.name ?? 'All searches'}<ChevronDown size={12} /></Btn>} items={[
            { label: 'All searches', onSelect: () => setAll({ search: undefined, topic: undefined }) },
            ...s.listening.searches.filter(x => !x.paused).map(x => ({ label: x.name, hint: search?.id === x.id ? <Check size={14} aria-label="Current" /> : undefined, onSelect: () => setAll({ search: x.id, topic: undefined }) })),
            'sep', { label: 'Manage searches…', onSelect: () => setParam('searches', 'manage') },
          ]} />
          <Menu align="end" trigger={<Btn size="sm" variant="ghost">{narrowLabel}<ChevronDown size={12} /></Btn>} items={[
            { label: 'Every product and tag', onSelect: () => { setProduct('all'); setTag('all') } },
            ...(products.length ? [{ heading: 'Product' } as const, ...products.map(p => ({ label: p, hint: product === p ? <Check size={14} aria-label="Current" /> : undefined, onSelect: () => { setProduct(p); setTag('all') } }))] : []),
            { heading: 'Tag' }, ...TAGS.map(t => ({ label: t, hint: tag === t ? <Check size={14} aria-label="Current" /> : undefined, onSelect: () => { setTag(t); setProduct('all') } })),
            'sep', { label: 'Manage tags…', onSelect: () => setManaging(true) },
          ]} />
        </div>
      </div>
      {search && sv && sc && (
        <p className="sl-scope">
          {search.keywords}{search.exclude && <> · excluding {search.exclude}</>} · <span className="num">{sv.volume.toLocaleString('en-GB')}</span> mentions in 7 days{sv.collecting ? `, collecting ${Math.round(sv.progress * 100)}%` : ''} · {share(sc.negative, sc.total)} negative{' '}
          <InfoPop label="Echo’s read">{searchRead(s, search)}</InfoPop>{' · '}
          <button type="button" className="link-btn" onClick={() => setReporting(true)}>Export search</button>
        </p>
      )}
      {reporting && search && <ReportModal search={search} onClose={() => setReporting(false)} />}
      {trends.length > 0 && (
        <div className="row tight sl-trends">
          <span className="t-sm">Talked about</span>
          <Filters label="Conversation trends" value={topic?.id ?? 'all'} onChange={v => setParam('topic', v === 'all' ? undefined : v)}
            items={[{ value: 'all', label: 'Every topic' }, ...trends.map(t => ({ value: t.id, label: t.name, count: t.ids.length }))]} />
        </div>
      )}
      {!search && <YourSearches onPick={id => setParam('search', id)} />}
      <LearnAsk />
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
            <Btn size="sm" variant="ghost" onClick={exportCSV}><Download size={14} />Export CSV</Btn>
          </div>
          {/* A feed (matrix §15): who said it, where, how it sounds, what they said, how far it went. */}
          <ul className="ls-feed">
            {shown.map(m => {
              const st = s.listening.mentions[m.id]
              const tags = s.listening.tags[m.id] ?? []
              const pending = s.listening.pendingTags[m.id] ?? []
              const md = mood(m)
              const MoodIcon = MOOD_ICON[md]
              const openIt = () => { setOpenId(m.id); d({ type: 'listening/seen', ids: [m.id] }) }
              return (
                <li key={m.id} className={`ls-item ${sel.has(m.id) ? 'picked' : ''}`}>
                  <SelectBox checked={sel.has(m.id)} visible={sel.count > 0} onToggle={shift => sel.toggle(m.id, shift)} label={`Select ${m.author}’s mention`} />
                  <SocialAvatar name={m.author} network={MENTION_NET[m.network]} org={!m.author.startsWith('@')} size={40} />
                  <div className="ls-item-main">
                    <p className="ls-item-head">
                      <button type="button" className={`link-title ${seenOf(s, m) ? '' : 'new'}`} onClick={openIt}>{m.author}</button>
                      <span className="ls-item-where">{m.network} · {ago(m.at, now)}</span>
                      <span className={`ls-mood ${md}`}><MoodIcon size={12} aria-hidden />{SENT_LABEL[md]}{s.listening.sentiment[m.id] ? ' · corrected' : learnedFor(s, m) ? ' · learned' : ''}</span>
                      {m.risk && <Pill tone="alert"><TriangleAlert size={12} />At risk</Pill>}
                    </p>
                    <p className="ls-item-text">{m.text}</p>
                    <p className="ls-item-meta">
                      <span>Reach <b className="num">{m.reach.toLocaleString('en-GB')}</b></span>
                      {s.listening.liked?.[m.id] && <span className="row tight"><Heart size={12} aria-hidden />Liked</span>}
                      {s.listening.reposted?.[m.id] && <span>Reposted</span>}
                      {m.product && <span>{m.product}</span>}
                      {tags.map(t => <span key={t} className="chip">{t}</span>)}
                      {pending.map(t => <Btn key={t} size="xs" variant="ghost" aria-label={`Add Echo’s suggested tag ${t}`} onClick={() => d({ type: 'listening/tagAccept', id: m.id, tag: t })}><Plus size={12} />{t}</Btn>)}
                    </p>
                  </div>
                  <div className="ls-item-acts">
                    {st === 'replied' ? <Pill tone="ok"><Check size={12} />Reply on your Desk</Pill> : st === 'handed' ? <Pill>With Atlas</Pill>
                      : canReply(m) ? <Btn size="sm" onClick={() => run('nova', {}, [m.id])} aria-label={`Ask Nova to reply to ${m.author}`}><MessageSquareReply size={14} />Reply</Btn>
                      : <Btn size="sm" onClick={() => run('atlas', {}, [m.id])} aria-label={`Hand ${m.author}’s mention to Atlas`}><Send size={14} />Hand to Atlas</Btn>}
                    <Menu trigger={<Btn size="sm" variant="ghost" aria-label={`More for ${m.author}’s mention`}>More<ChevronDown size={12} /></Btn>} items={[
                      { label: 'Open', onSelect: openIt },
                      { label: hidden ? 'Unhide' : 'Hide', onSelect: () => run(hidden ? 'unhide' : 'hide', {}, [m.id]) },
                      ...(m.network === 'X' ? [
                        { label: s.listening.liked?.[m.id] ? 'Unlike on X' : 'Like on X', onSelect: () => d({ type: 'listening/like', ids: [m.id], on: !s.listening.liked?.[m.id] }) },
                        ...(s.listening.reposted?.[m.id] || s.handoffs.some(h => h.ref === `repost:${m.id}`) ? [] : [{ label: 'Repost on X…', onSelect: () => d({ type: 'listening/repost', id: m.id }) }]),
                      ] : []),
                      ...(st || !canReply(m) ? [] : [{ label: 'Hand to Atlas', onSelect: () => run('atlas', {}, [m.id]) }]),
                    ]} />
                  </div>
                </li>
              )
            })}
          </ul>
          {list.length > page && <div className="sl-more"><Btn size="sm" variant="ghost" onClick={() => setPage(p => p + PAGE)}>Show {Math.min(PAGE, list.length - page)} more of {list.length - page}<ChevronDown size={14} aria-hidden /></Btn></div>}
        </section>
      )}

      {managing && <ManageTags onClose={() => setManaging(false)} />}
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
            status={state === 'hidden' ? <Pill>Hidden</Pill> : state === 'replied' ? <Pill tone="ok">Nova replies</Pill> : withAtlas ? <Pill>With Atlas</Pill> : open.risk ? <Pill tone="alert">Reputation risk</Pill> : undefined}
            nav={at >= 0 ? { noun: 'mention', prev: at > 0 ? () => setOpenId(list[at - 1].id) : undefined, next: at < list.length - 1 ? () => setOpenId(list[at + 1].id) : undefined } : undefined}
            tools={<Menu align="end" trigger={<Btn variant="ghost" icon size="sm" aria-label="More actions"><MoreHorizontal size={16} /></Btn>} items={[
              ...(!withAtlas ? [{ label: 'Hand to Atlas', icon: <Send size={14} />, onSelect: toAtlas }] : []),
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
      footer={<><span className="row tight faint t-sm"><Mark agent="echo" />Written by Echo from this search</span><span className="spacer" />
        <Btn disabled={!on.length || sent} onClick={() => { d({ type: 'listening/reportClaire', search: search.id, sections: on }); onClose() }}>{sent ? 'With Claire' : 'Send to Claire'}</Btn>
        <Btn variant="primary" disabled={!on.length} onClick={() => downloadFile(`fernway-listening-${search.name.toLowerCase().replace(/\W+/g, '-')}-${new Date(now).toISOString().slice(0, 10)}.md`, r.text, 'text/markdown')}><Download size={14} />Download</Btn></>}>
      <div className="stack">
        <div className="row ls-report-sections" role="group" aria-label="Sections">
          {REPORT_SECTIONS.map(x => <Switch key={x.id} label={x.label} checked={on.includes(x.id)} onChange={v => toggle(x.id, v)} />)}
        </div>
        {on.length ? <div className="ls-report">{r.text.split('\n\n').map((b, i) => b.startsWith('# ') ? <h3 key={i} className="obj-sec-h">{b.slice(2)}</h3>
          : b.startsWith('## ') ? <h4 key={i} className="section-title flush">{b.slice(3)}</h4>
          : b.startsWith('- ') ? <ul key={i}>{b.split('\n').map(l => <li key={l}>{l.slice(2)}</li>)}</ul>
          : <p key={i}>{b}</p>)}</div> : <Empty title="Pick at least one section" />}
      </div>
    </Modal>
  )
}

/** Your searches, 7 days: the ones that move first with Echo's read, the calm ones folded after the first four. */
function YourSearches({ onPick }: { onPick: (id: string) => void }) {
  const { s } = useStore()
  const [all, setAll] = useState(false)
  const list = yourSearches(s)
  const moving = list.filter(r => r.st.delta !== undefined).length
  const shown = all ? list : list.slice(0, Math.max(4, moving))
  if (!list.length) return null
  return (
    <section className="stack mb-3" aria-label="Your searches">
      <div className="row between">
        <h2 className="section-title flush">Your searches <span className="faint">· last 7 days</span></h2>
        <span className="row tight faint"><Mark agent="echo" />{moving ? `${moving} moving, ${list.length - moving} calm` : `All ${list.length} calm`}</span>
      </div>
      <ul className="ls-comp-grid">
        {shown.map(({ x, st }) => (
          <li key={x.id}>
            <button type="button" className="card hoverable ls-comp ls-search-card" onClick={() => onPick(x.id)}>
              <span className="ls-comp-head"><span className="grow"><b>{x.name}</b>
                <span className="ls-comp-sub">{st.collecting ? 'Echo is collecting the last 7 days' : `${st.volume.toLocaleString('en-GB')} mentions`}</span></span></span>
              {st.read ? <span className="ls-search-read"><Mark agent="echo" />{st.read}</span> : <span className="ls-comp-sub">Calm this week</span>}
              <span className="ls-comp-nums">
                <span><span className="ls-ov-k">Engagement</span><b className="num">{st.engagement ? st.engagement.toLocaleString('en-GB') : '–'}</b></span>
                <span><span className="ls-ov-k">Sentiment score{st.score !== undefined && ' / 100'}</span><b className="num">{st.score ?? '–'}</b></span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {list.length > shown.length && <Btn size="sm" variant="ghost" className="self-start" onClick={() => setAll(true)}>Show {list.length - shown.length} calm searches<ChevronDown size={14} aria-hidden /></Btn>}
    </section>
  )
}

/** The word you keep correcting: Echo offers to make it a Playbook rule (on Act she already did, see the journal). */
function LearnAsk() {
  const { s, d } = useStore()
  const c = learnCandidate(s)
  if (!c) return null
  const n = relearned(s, c.word, c.sentiment).length
  return (
    <div className="mb-3">
      <Ask agents={['echo']} title={`Read “${c.word}” as ${c.sentiment} from now on?`} actions={<>
        <Btn variant="primary" onClick={() => d({ type: 'listening/learn', word: c.word, sentiment: c.sentiment })}>Add to Playbook</Btn>
        <Btn variant="ghost" onClick={() => d({ type: 'listening/learnSkip', word: c.word })}>Not now</Btn>
      </>}>
        <p>You corrected {c.ids.length} mentions with “{c.word}” to {c.sentiment}. A Playbook rule makes Echo read it that way{n ? `, starting with ${n} more mention${n > 1 ? 's' : ''}` : ''}.</p>
      </Ask>
    </div>
  )
}

/* ---------- Searches: a setting of Mentions ---------- */
function ManageSearches({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (id: string) => void }) {
  const { s, d } = useStore()
  const now = useNow()
  const [edit, setEdit] = useState<Search | null>(null)
  const blank: Search = { id: '', name: '', keywords: '', exclude: '', volume: 0 }
  const full = activeSearches(s) >= searchCap(s)
  return (
    <>
      <Sheet open={open && !edit} onOpenChange={o => !o && onClose()} title="Searches"
        footer={<><Link to="/agents/echo?tab=alerts" className="link-btn t-sm">Echo’s alert rules</Link><span className="spacer" /><Btn variant="primary" onClick={() => setEdit(blank)} disabled={full}><Plus size={14} />New search</Btn></>}>
        <div className="stack">
          <p className="muted"><span className="num">{activeSearches(s)} of {searchCap(s)}</span> search slots in use <InfoPop label="How Echo searches">Echo checks every search every 15 minutes across social networks, news, blogs and forums.</InfoPop></p>
          {s.listening.searches.length ? (
            <ul className="rows ls-searches">
              {s.listening.searches.map(x => {
                const v = searchVolume(x, now, searchLive(s, x))
                return (
                  <li key={x.id}>
                    <div className="grow">
                      <button type="button" className="link-btn ls-search-name" disabled={x.paused} onClick={() => onPick(x.id)}>{x.name}</button>
                      <p className="faint t-sm">{x.keywords}{x.exclude && ` · excluding ${x.exclude}`}</p>
                      <p className="t-sm">{x.paused ? <Pill>Paused</Pill> : v.collecting ? <Pill tone="caution" dot>Collecting · {Math.round(v.progress * 100)}%</Pill> : <>{plural(v.volume, 'mention')} in 7 days</>}</p>
                    </div>
                    <Btn size="xs" variant="ghost" icon aria-label={`Edit ${x.name}`} onClick={() => setEdit(x)}><Pencil size={12} /></Btn>
                    <Btn size="xs" variant="ghost" icon aria-label={x.paused ? `Resume ${x.name}` : `Pause ${x.name}`} onClick={() => d({ type: 'listening/searchToggle', id: x.id })}>{x.paused ? <Play size={12} /> : <Pause size={12} />}</Btn>
                    <Btn size="xs" variant="ghost" icon aria-label={`Delete ${x.name}`} onClick={() => d({ type: 'core/do', agent: 'echo', do: { type: 'listening/searchDelete', id: x.id }, undo: [{ type: 'listening/searchSave', search: x }], text: `Deleted “${x.name}”. Echo stopped tracking it.` })}><Trash2 size={12} /></Btn>
                  </li>
                )
              })}
            </ul>
          ) : <Empty title="No searches" body="Add one to start tracking a brand, product or topic." />}
        </div>
      </Sheet>
      {edit && <SearchForm search={edit} onClose={() => setEdit(null)} />}
    </>
  )
}

function SearchForm({ search, onClose }: { search: Search; onClose: () => void }) {
  const { d } = useStore()
  const [v, setV] = useState(search)
  const valid = v.name.trim() && v.keywords.trim()
  const save = () => { if (valid) { d({ type: 'listening/searchSave', search: { ...v, name: v.name.trim() } }); onClose() } }
  return (
    <Modal open onOpenChange={o => !o && onClose()} title={search.id ? `Edit “${search.name}”` : 'New search'}
      footer={<><span className="spacer" /><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={save} disabled={!valid}>{search.id ? 'Save' : 'Start tracking'}</Btn></>}>
      <form className="stack" onSubmit={e => { e.preventDefault(); save() }}>
        <div className="field"><label htmlFor="sn">Name</label><input id="sn" className="input" autoFocus value={v.name} onChange={e => setV({ ...v, name: e.target.value })} placeholder="Winter campaign" /></div>
        <div className="field"><label htmlFor="sk">Keywords</label><input id="sk" className="input" value={v.keywords} onChange={e => setV({ ...v, keywords: e.target.value })} placeholder="Storm Jacket, #fernwaywinter" /><span className="hint">Separate with commas. Echo matches any of them; every word of a keyword must be there.</span></div>
        <div className="field"><label htmlFor="se">Exclude</label><input id="se" className="input" value={v.exclude} onChange={e => setV({ ...v, exclude: e.target.value })} placeholder="storm warning" /></div>
      </form>
    </Modal>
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
      <section className="card pad echo-read">
        <Mark agent="echo" />
        <div className="stack">
          <div><div className="section-title mb-1">Echo’s read · {NETWORK_LABEL[n]}</div><p>{read.text}</p></div>
          {read.them && read.them.er > (rows.find(r => r.us)?.er ?? 0) && <div className="suggests-acts"><Btn size="sm" onClick={() => d({ type: 'listening/testFormat', network: n, competitor: read.them!.id })}>Atlas tests their format</Btn></div>}
        </div>
      </section>
      <section className="card">
        <div className="card-head"><h2 className="row tight"><Net n={n} />{NETWORK_LABEL[n]} <span className="faint">· last 30 days</span></h2><span className="faint">Ranked by engagement rate</span></div>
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
            {mine && <li><div className="row tight"><b>Fernway</b><span className="faint">· {mine.author}</span></div><p className="tp-title">{mine.title}</p><p className="num faint">{mine.reach.toLocaleString('en-GB')} reach · {mine.er}% engagement</p></li>}
            {theirs && <li><div className="row tight"><b>{competitorName(s, theirs.competitor)}</b><span className="faint">· {theirs.format}</span></div><p className="tp-title">{theirs.title}</p><p className="num faint">{theirs.views} views · {theirs.er}% engagement</p><p className="tp-take"><Mark agent="echo" /><span>{theirs.takeaway}</span></p></li>}
          </ul>
        </section>
      )}
    </>
  )
}

/* ---------- Tags ---------- */
function ManageTags({ onClose }: { onClose: () => void }) {
  const { s, d } = useStore()
  const used = (name: string) => Object.values(s.listening.tags).filter(ts => ts.includes(name)).length
  const save = (def: TagDef) => d({ type: 'listening/tagSave', def })
  const kinds: (TagRule['kind'] | 'none')[] = ['none', 'product', 'press', 'creator', 'competitor', 'word']
  return (
    <Modal open onOpenChange={o => !o && onClose()} title="Mention tags"
      footer={<><Btn variant="ghost" onClick={() => save({ id: '', name: `Tag ${s.listening.tagDefs.length + 1}` })}><Plus size={14} />New tag</Btn><span className="spacer" /><Btn variant="primary" onClick={onClose}>Done</Btn></>}>
      <p className="muted mb-3">Echo applies a tag’s rule to every mention she files. Changing a rule tags the matching mentions at once; Undo is in the journal.</p>
      <ul className="rows ls-tagdefs">
        {s.listening.tagDefs.map(t => (
          <li key={t.id}>
            <input className="input" defaultValue={t.name} aria-label={`Name of the tag ${t.name}`} onBlur={e => { const v = e.target.value.trim(); if (v && v !== t.name) save({ ...t, name: v }) }} onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
            <Menu align="start" trigger={<Btn size="sm">{t.rule ? RULE_LABEL[t.rule.kind] : 'No rule'}<ChevronDown size={14} /></Btn>}
              items={kinds.map(k => ({ label: k === 'none' ? 'No rule' : RULE_LABEL[k], onSelect: () => save({ ...t, rule: k === 'none' ? undefined : { kind: k, value: k === 'word' ? t.rule?.value ?? '' : undefined } }) }))} />
            {t.rule?.kind === 'word' && <input className="input" defaultValue={t.rule.value} placeholder="repair, fix" aria-label={`Words for ${t.name}`} onBlur={e => { const v = e.target.value.trim(); if (v !== t.rule?.value) save({ ...t, rule: { kind: 'word', value: v } }) }} />}
            <span className="faint num ls-tag-used" title={ruleText(t.rule)}>{used(t.name)} mentions</span>
            <Btn size="xs" variant="ghost" icon aria-label={`Delete the tag ${t.name}`} onClick={() => d({ type: 'listening/tagDelete', id: t.id })}><Trash2 size={12} /></Btn>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
