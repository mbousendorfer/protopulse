import { useState, type MouseEvent, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowUpRight, Clock, Plus, Settings2 } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import type { State } from '../../app/state'
import { DAY, hhmm } from '../../app/time'
import { TRANSCRIPT, type Source } from '../../data/video'
import { Btn, Empty, Filters, Meta, MoreMenu, Net, PageHead, Pill, Pop, SectionHead, Select, Sheet, Tabs, type MenuItem } from '../../ui'
import { Spark } from '../../ui/charts'
import { InfoPop, Why } from '../../ui/More'
import { AgentBrief, NeedCard, NeedsStack } from '../../ui/AgentPage'
import { netAverage } from '../insights/metrics'
import { LANG_LABEL, NETWORK_FIT, captionSlips, winnerOf, type Clip } from './model'
import { ClipThumb, ScoreBadge, SourceThumb, clipScore } from './parts'
import { flopOf, holdReason, recutOf, unreleased, vetClips, videoNeeds, WEEKLY_QUOTA } from './slice'
import Sources, { AddVideo, SourceCard, SourceDetail, Watching } from './Sources'
import BrandKit, { KitPreview } from './BrandKit'
import Editor from './Editor'
import './video.css'

type Tab = 'clips' | 'sources'
export const DISMISS_REASONS = ['Off-brand', 'Weak moment', 'Already covered', 'Wrong speaker']

/**
 * Video, on the shared agent layout: Juno's brief, what needs you (a pile of cards, one per clip, video or flop, decided on the card),
 * then Clips (what's being made, on trial, later, sent, published) and Sources (`/video/sources`). What Juno watches and
 * the brand kit are setup: one Settings sheet (`/video/settings`; `/video/brand` redirects there).
 */
export default function VideoPage() {
  const nav = useNavigate()
  const loc = useLocation()
  const rest = (useParams()['*'] ?? '').split('/')
  const [adding, setAdding] = useState(false)
  if (rest[0] === 'clips' && rest[1]) return <Editor key={rest[1]} id={rest[1]} />
  if (rest[0] === 'brand') return <Navigate to="/video/settings" replace />
  // A source video is an object page (matrix §2): its own head with the way back, no module chrome.
  if (rest[0] === 'sources' && rest[1]) return <div className="page video-page"><SourceDetail id={rest[1]} /></div>
  const tab: Tab = rest[0] === 'sources' ? 'sources' : 'clips'
  // « Upload instead » elsewhere comes here with `?add`: the add form opens from the head's button.
  const asked = new URLSearchParams(loc.search).has('add')
  const setAdd = (o: boolean) => { setAdding(o); if (!o && asked) nav(loc.pathname, { replace: true }) }

  return (
    <div className="page video-page">
      <PageHead agent="juno" title="Video" lede="Juno cuts your videos into clips; you review, Atlas schedules.">
        <Btn variant="ghost" onClick={() => nav('/video/settings')}><Settings2 size={14} />Settings</Btn>
        <Pop open={adding || asked} onOpenChange={setAdd} className="vd-add-pop" trigger={<Btn variant="primary" className="blue"><Plus size={14} />Add a video</Btn>}>
          <AddVideo onDone={() => setAdd(false)} />
        </Pop>
      </PageHead>
      <Brief />
      <Needs />
      <Tabs value={tab} onChange={t => nav(t === 'clips' ? '/video' : `/video/${t}`)} items={[
        { value: 'clips', label: 'Clips' },
        { value: 'sources', label: 'Sources' },
      ]} />
      {tab === 'clips' && <Clips />}
      {tab === 'sources' && <Sources onAdd={() => setAdd(true)} />}
      <Sheet open={rest[0] === 'settings'} onOpenChange={o => !o && nav('/video')} title="Video settings">
        <div className="stack lg">
          <Watching />
          <section className="stack" aria-labelledby="kit-h">
            <SectionHead id="kit-h" title="Brand kit" />
            <div className="vd-kit-top"><KitPreview /><BrandKit /></div>
          </section>
        </div>
      </Sheet>
    </div>
  )
}

/* ---------- Pieces shared by the cards ---------- */

/**
 * The same two decisions for a clip everywhere (pile card, editor), both visible: dismiss with a reason (your answer) and
 * snooze till tomorrow (later). `part` splits them into the tray's groups (matrix §18); in the editor's header both sit
 * left of Send, Dismiss outermost.
 */
export function ClipSkip({ c, size = 'sm', part }: { c: Clip; size?: 'sm' | 'md'; part?: 'answer' | 'later' }) {
  const { d } = useStore()
  const items: MenuItem[] = [{ heading: 'Why?' }, ...DISMISS_REASONS.map(r => ({ label: r, onSelect: () => d({ type: 'video/dismiss', id: c.id, reason: r }) }))]
  return <>
    {part !== 'later' && <MoreMenu label="Dismiss" size={size} items={items} />}
    {part !== 'answer' && <Btn size={size} onClick={() => d({ type: 'video/snooze', ids: [c.id] })}><Clock size={14} aria-hidden />Snooze till tomorrow</Btn>}
  </>
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const isInteractive = (e: MouseEvent) => !!(e.target as Element).closest('a, button, input, label, [role="menu"]')
const k1 = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))

/** What Juno left for Sam on a clip she'd send: captions, framing, language versions. Never blocking. */
function leftToCheck(c: Clip, src: Source) {
  const slips = Object.keys(captionSlips(c, TRANSCRIPT[src.transcript])).length
  const review = c.audio.review?.length ?? 0
  return [
    slips ? plural(slips, 'caption') + ' to fix' : '',
    c.framing === 'check' ? 'Framing to check' : c.framing === 'suggested' ? 'Framing suggested' : '',
    review ? `${c.audio.review!.map(l => l.toUpperCase()).join(' ')} version${review > 1 ? 's' : ''} to review` : '',
  ].filter(Boolean)
}

/**
 * One clip as a vertical tile (matrix §15 « clip → thumbnail grid »): the frame large with its length and Virality badge,
 * the hook in two lines, networks and a status only when it isn't the filter's own, then the card's actions in its foot.
 */
function ClipCard({ c, src, now, acts, info }: { c: Clip; src: Source; now: number; acts?: ReactNode; info?: ReactNode[] }) {
  const nav = useNavigate()
  const dubs = c.audio.dubs.filter(l => c.status !== 'ready' || !c.audio.review?.includes(l))
  const todo = c.status === 'ready' ? leftToCheck(c, src) : []
  return (
    <li className={`card hoverable vc-card ${now - c.arrivedAt < 120_000 ? 'arrive' : ''}`} onClick={e => { if (!isInteractive(e)) nav(`/video/clips/${c.id}`) }}>
      <div className="vc-frame">
        <ClipThumb clip={c} source={src} size="fill" />
        <ScoreBadge media value={clipScore(c, src).total} />
      </div>
      <div className="vc-body">
        <p className="vc-hook"><Link to={`/video/clips/${c.id}`} title={c.title}>“{c.hook}”</Link></p>
        <Meta items={[
          <span className="row tight nowrap">{c.post.networks.map(n => <Net key={n} n={n} size={14} />)}</span>,
          dubs.length > 0 && <span aria-label={dubs.map(l => LANG_LABEL[l]).join(', ')}>{dubs.map(l => l.toUpperCase()).join(' ')}</span>,
          c.edited && 'Edited',
          todo.length > 0 && <InfoPop label={`${todo.length} to check`}>{todo.join(' · ')}</InfoPop>,
        ]} />
        {info && <Meta items={info} />}
      </div>
      {/* The tray only when the tile has something to decide: information stays plain information. */}
      {acts ? <section className="decide compact vc-acts" aria-label="Your decision"><div className="decide-main">{acts}</div></section> : <span className="vc-foot" aria-hidden />}
    </li>
  )
}

/* ---------- Brief: Juno's read of the week and three named figures ---------- */

/** When a published clip went out: its first post, else when it was sent. */
const outAt = (s: State, c: Clip) => Math.min(...(c.posts ?? []).map(id => s.publishing.posts.find(p => p.id === id)?.at ?? Infinity), c.sentAt ?? Infinity)
// ponytail: a clip's views spread over its first days on a fixed decay; read Iris's daily numbers once she keeps them.
const DECAY = [0.45, 0.22, 0.12, 0.08, 0.06, 0.04, 0.03]

/** The ready clips in the order Juno would have you decide them: the ones she'd send now first, then the rest by score. */
function readyQueue(s: State) {
  const score = (c: Clip) => clipScore(c, s.video.sources.find(x => x.id === c.source)!).total
  const ready = videoNeeds(s).clips.sort((a, b) => score(b) - score(a))
  const batch = vetClips(s, ready.filter(c => !holdReason(s, c)))
  const go = new Set(batch.go.map(c => c.id))
  const nextWeek = new Set(batch.held.filter(h => !holdReason(s, h.clip)).map(h => h.clip.id))
  return { go: batch.go, rest: ready.filter(c => !go.has(c.id)), nextWeek }
}

function Brief() {
  const { s } = useStore()
  const now = useNow(60_000)
  const ready = s.video.clips.filter(c => c.status === 'ready')
  const videos = new Set(ready.map(c => c.source)).size
  const week = s.video.clips.filter(c => c.status === 'published' && c.stats && outAt(s, c) > now - 7 * DAY)
  const views = week.reduce((n, c) => n + c.stats!.views, 0)
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = now - (6 - i) * DAY
    return week.reduce((n, c) => { const k = Math.floor((day - outAt(s, c)) / DAY); return n + (k >= 0 && k < DECAY.length ? c.stats!.views * DECAY[k] : 0) }, 0)
  })
  const best = [...week].sort((a, b) => b.stats!.views - a.stats!.views)[0]
  const pick = readyQueue(s).go[0]
  const making = s.video.sources.find(x => x.status === 'processing')

  // Juno's read: how this week's best clip did against its network, then the first thing to look at.
  const net = best?.post.networks[0]
  const avg = net && netAverage(s, net)?.reach
  const lift = best && avg ? best.stats!.views / avg : undefined
  const read = !best ? 'Nothing went out this week.'
    : lift && lift >= 1 ? `“${best.title}” did ${lift.toFixed(1)}× your ${NETWORK_FIT[net!] ?? net} average.`
    : `This week’s clips are under your ${NETWORK_FIT[net!] ?? net} average.`
  const say = <>{read} {pick ? <>Send <Link to={`/video/clips/${pick.id}`}>{pick.title}</Link> first.</>
    : making ? <>I’m cutting <Link to={`/video/sources/${making.id}`}>{making.title}</Link> now.</>
    : !ready.length ? 'Add a video and I’ll cut it.' : null}</>

  return <AgentBrief agent="juno" say={say} stats={[
    { label: 'Clips ready', value: ready.length, sub: `from ${plural(videos, 'video')}` },
    { label: 'Views this week', value: k1(Math.round(views)), viz: views > 0 ? <Spark data={days} w={88} h={28} color="var(--chart)" label="Views of this week’s clips per day, last 7 days" /> : undefined },
    ...(best ? [{ label: 'Best this week', value: k1(best.stats!.views), unit: 'views', sub: <Link to={`/video/clips/${best.id}`}>{best.title}</Link> }] : []),
  ]} />
}

/* ---------- Needs you: a pile of cards, one per clip, new video or flop, decided on the card ---------- */

/** The clip's best proof: the hook trial it won, else the number that justifies the moment (not its own first line). */
function proofOf(c: Clip): ReactNode {
  const won = c.trial?.held ? winnerOf({ hooks: c.trial.hooks, held: c.trial.held }) : undefined
  if (won !== undefined) return <><b className="num">{Math.max(...c.trial!.held!)}%</b> still watching at 3 s · won its hook trial</>
  const p = c.evidence.find(e => !e.label.includes(c.hook.slice(0, 24)))
  return p && !c.stats ? <><b className="num">{p.value}</b> {p.label}</> : undefined
}

function Needs() {
  const { s } = useStore()
  const { sources, flops } = videoNeeds(s)
  const { go, rest, nextWeek } = readyQueue(s)
  const batch = go.length > 1 ? go.map(c => c.id) : undefined
  const clip = (c: Clip) => ({ key: c.id, card: <NeedClip c={c} later={nextWeek.has(c.id)} batch={batch?.includes(c.id) ? batch : undefined} /> })
  const flop = (c: Clip) => ({ key: c.id, card: <NeedClip c={c} flop /> })
  const source = (x: Source) => ({ key: x.id, card: <NeedSource x={x} /> })
  // Juno's first pick leads, then the one-gesture cards (new videos, flops), then the other clips.
  const items = [...go.slice(0, 1).map(clip), ...sources.map(source), ...flops.map(flop), ...go.slice(1).map(clip), ...rest.map(clip)]
  return <NeedsStack items={items} empty="Nothing needs you. New clips land here as Juno cuts them." />
}

/**
 * One clip of Needs you: the frame beside its hook, proof and Virality, why Juno stopped, and the decision in the tray.
 * `batch`: Juno would send several clips this week, so sending them all is her suggestion and this one alone the other.
 */
function NeedClip({ c, later, flop, batch }: { c: Clip; later?: boolean; flop?: boolean; batch?: string[] }) {
  const { s, d } = useStore()
  const nav = useNavigate()
  const src = s.video.sources.find(x => x.id === c.source)!
  const open = () => nav(`/video/clips/${c.id}`)
  const held = flop ? undefined : holdReason(s, c)
  const who = held ? unreleased(s, c)[0] : undefined
  const f = flop ? flopOf(s, c) : undefined
  const todo = held || flop ? [] : leftToCheck(c, src)
  const proof = proofOf(c)
  const review = <Btn size="sm" onClick={open}>Edit</Btn>
  return (
    <NeedCard
      title={<Link to={`/video/clips/${c.id}`}>{c.title}</Link>}
      meta={<>
        <span className="row tight nowrap">{c.post.networks.map(n => <Net key={n} n={n} size={16} />)}</span>
        <span>From {src.title}</span>
        {todo.length > 0 && <InfoPop label={`${todo.length} to check`}>{todo.join(' · ')}</InfoPop>}
      </>}
      why={f ? <><Pill tone="caution">Below usual</Pill>{Math.round(f.share * 100)}% of your {NETWORK_FIT[f.net] ?? f.net} average views. Juno recuts it with the product first.</>
        : held ? <><Pill tone="caution">Held</Pill>{held}</>
        : later ? <>Goes next week<Why agent="juno" title="Why next week">Juno sends {WEEKLY_QUOTA} clips per video a week, best first. This one goes next week.</Why></>
        : undefined}
      agent="juno"
      main={f ? <Btn variant="primary" onClick={() => d({ type: 'video/recut', id: c.id })}>Recut</Btn>
        : held ? (who ? <Btn variant="primary" onClick={() => d({ type: 'video/release', person: who, signed: true })}>Release signed</Btn>
          : <Btn variant="primary" onClick={open}>Change the length</Btn>)
        : batch ? <>
          <Btn variant="primary" onClick={() => d({ type: 'video/send', ids: batch })}>Send {batch.length} to Atlas</Btn>
          <Btn onClick={() => d({ type: 'video/send', ids: [c.id] })}>Send this one</Btn>
        </>
        : <Btn variant="primary" onClick={() => d({ type: 'video/send', ids: [c.id] })}>{later ? 'Send now' : 'Send to Atlas'}</Btn>}
      // Edit is always there: it stays out of Juno's suggestions. Your answers, Dismiss last; Snooze in its own group (matrix §18).
      alt={flop ? (f || who ? review : undefined) : <>
        {(f || who || !held) && review}
        <ClipSkip c={c} part="answer" />
      </>}
      later={!flop && <ClipSkip c={c} part="later" />}>
      <div className="vn-clip">
        <Link to={`/video/clips/${c.id}`} className="vn-frame" tabIndex={-1} aria-hidden><ClipThumb clip={c} source={src} size="fill" /></Link>
        <div className="vn-text">
          <p className="vn-hook">“{c.hook}”</p>
          {proof && <p className="vn-proof">{proof}</p>}
          <span className="self-start"><ScoreBadge value={clipScore(c, src).total} /></span>
        </div>
      </div>
    </NeedCard>
  )
}

/** A new or failed source video: its poster, and Make clips or Retry. */
function NeedSource({ x }: { x: Source }) {
  const { d } = useStore()
  const nav = useNavigate()
  const failed = x.status === 'failed'
  return (
    <NeedCard
      title={<Link to={`/video/sources/${x.id}`}>{x.title}</Link>}
      meta={<><span>{failed ? 'Video' : 'New video'}</span><span>{x.channel}</span><span>{hhmm(x.at)}</span></>}
      why={failed ? <><Pill tone="alert">Failed</Pill>{x.error}</> : undefined}
      agent="juno"
      main={failed ? <Btn variant="primary" onClick={() => d({ type: 'video/retry', id: x.id })}>Retry</Btn>
        : <Btn variant="primary" onClick={() => d({ type: 'video/start', id: x.id })}>Make clips</Btn>}
      alt={failed ? <Btn size="sm" onClick={() => nav('/video/sources?add')}>Upload instead</Btn> : undefined}
      open={<Btn size="sm" variant="ghost" onClick={() => nav(`/video/sources/${x.id}`)}><ArrowUpRight size={14} aria-hidden />Open</Btn>}>
      <Link to={`/video/sources/${x.id}`} className="vn-poster" tabIndex={-1} aria-hidden><SourceThumb source={x} /></Link>
    </NeedCard>
  )
}

/* ---------- Clips: what's past Needs you ---------- */

type Show = 'making' | 'trial' | 'snoozed' | 'sent' | 'published'
const SHOW_LABEL: Record<Show, string> = { making: 'Being made', trial: 'On trial', snoozed: 'Later', sent: 'Sent to Atlas', published: 'Published' }

/** Clips (matrix §15): the state filters and the video menu, then the clips of that state as a grid of vertical tiles. */
function Clips() {
  const { s, d } = useStore()
  const now = useNow(1000)
  const loc = useLocation()
  const nav = useNavigate()
  const [only, setOnly] = useState(new URLSearchParams(loc.search).get('source') ?? 'all')
  const srcOf = (c: Clip) => s.video.sources.find(x => x.id === c.source)!
  const clips = s.video.clips.filter(c => only === 'all' || c.source === only)
  const by = (st: Clip['status']) => clips.filter(c => c.status === st).sort((a, b) => clipScore(b, srcOf(b)).total - clipScore(a, srcOf(a)).total)
  const flops = new Set(videoNeeds(s).flops.map(c => c.id))
  const making = s.video.sources.filter(x => x.status === 'processing' && (only === 'all' || x.id === only))
  const withClips = s.video.sources.filter(x => s.video.clips.some(c => c.source === x.id))
  const published = by('published').filter(c => !flops.has(c.id))

  const counts: Record<Show, number> = { making: making.length, trial: by('trial').length, snoozed: by('snoozed').length, sent: by('sent').length, published: published.length }
  const shown = (Object.keys(SHOW_LABEL) as Show[]).filter(k => counts[k] > 0)
  const [pick, setShow] = useState<Show>('sent')
  const show = shown.includes(pick) ? pick : shown[0]

  const stop = (f: () => void) => (e: MouseEvent) => { e.stopPropagation(); f() }
  const card = (c: Clip, acts?: ReactNode, info?: ReactNode[]) => <ClipCard key={c.id} c={c} src={srcOf(c)} now={now} acts={acts} info={info} />
  const pickSource = (v: string) => { setOnly(v); nav(v === 'all' ? '/video' : `/video?source=${v}`, { replace: true }) }

  const grid = show === 'trial' ? by('trial').map(c => card(c, <>
        <span className="t-sm nowrap">Results {new Date(c.trial!.until).toLocaleDateString('en-GB', { weekday: 'short' })} {hhmm(c.trial!.until)}</span>
        <Btn size="sm" variant="ghost" onClick={stop(() => d({ type: 'video/trialStop', id: c.id }))}>Stop the trial</Btn>
      </>))
    : show === 'snoozed' ? by('snoozed').map(c => card(c, <>
        <Btn size="sm" onClick={stop(() => nav(`/video/clips/${c.id}`))}>Review</Btn>
        <Btn size="sm" variant="ghost" onClick={stop(() => d({ type: 'video/send', ids: [c.id] }))}>Send to Atlas</Btn>
      </>))
    : show === 'sent' ? by('sent').map(c => {
        const posts = (c.posts ?? []).map(id => s.publishing.posts.find(p => p.id === id)).filter(Boolean)
        const first = posts[0]
        return card(c, undefined, [<Link className="link-btn t-sm" to="/publishing/calendar">{first ? `Scheduled ${new Date(first.at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })} ${hhmm(first.at)}${posts.length > 1 ? ` +${posts.length - 1}` : ''}` : 'In the calendar'}</Link>])
      })
    : show === 'published' ? published.map(c => {
        const recut = recutOf(s, c)
        return card(c, undefined, [
          ...(c.stats ? [<><b className="num">{k1(c.stats.views)}</b> views</>, `${c.stats.er}% engagement`, c.stats.retention !== undefined && `${c.stats.retention}% retention`] : [<Pill>Published</Pill>]),
          recut && <Link className="link-btn t-sm" to={`/video/clips/${recut.id}`}>{recut.status === 'ready' ? 'New cut to review' : 'New cut sent'}</Link>,
        ])
      })
    : []

  return (
    <div>
      {shown.length > 0 && (
        <div className="sl-bar">
          <Filters label="Show" value={show} onChange={setShow} items={shown.map(k => ({ value: k, label: SHOW_LABEL[k], count: counts[k] }))} />
          {withClips.length > 1 && (
            <Select label="Video" align="end" value={only} onChange={pickSource} options={[{ value: 'all', label: 'All videos' }, ...withClips.map(x => ({ value: x.id, label: x.title }))]} />
          )}
        </div>
      )}
      {show === 'making' && <ul className="vs-grid" aria-label={SHOW_LABEL.making}>{making.map(x => <SourceCard key={x.id} src={x} now={now} />)}</ul>}
      {grid.length > 0 && <ul className="vc-grid" aria-label={SHOW_LABEL[show]}>{grid}</ul>}
      {!shown.length && <Empty title="No clips sent or published yet" body="Clips you send to Atlas show here, then their views once they’re out." />}
    </div>
  )
}
