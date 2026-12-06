// Listening › the shared agent layout (design-plans/agent-page-layout.md): Echo's brief, then Needs you (the NeedsStack
// pile, one NeedCard per item). Creators and trends Echo doesn't push are « Watching »; what was decided is « Done ».
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowUpRight, Check, ChevronDown, Flame, MessageSquareReply, MoreHorizontal, TrendingUp } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import type { State } from '../../app/state'
import type { Handoff, Network } from '../../app/types'
import { ago } from '../../app/time'
import { type CompEvent, type Mention, type Trend } from '../../data/listening'
import { NETWORK_LABEL } from '../../data/agents'
import { Btn, Delta, Empty, Mark, Menu, Pill, Sheet, type MenuItem } from '../../ui'
import { Spark } from '../../ui/charts'
import { AgentBrief, NeedCard, NeedsStack } from '../../ui/AgentPage'
import { Ask, ObjectBody, Props, Timeline } from '../../ui/ObjectPanel'
import { DecisionRow, useHandoffTray } from '../../ui/Decisions'
import { Reopen } from '../../ui/Feedback'
import { SocialAvatar } from '../../ui/SocialAvatar'
import { gist } from '../../ui/gist'
import { InfoPop, Why } from '../../ui/More'
import { canReply, MENTION_NET } from './slice'
import { brandWeek, byStrength, echoWeekRead, moodCount, recent, shareOfVoice, sovTrend, WEEK, trendsOf, COLLAB_MIN_REACH, competitorName, competitorOf, creatorsOf, eventState, eventsOf, listeningNeeds, sentimentOf, watchedCount, type Creator } from './model'
import { plural } from './list'

export const IMPACT_TONE = { High: 'alert', Medium: 'caution', Low: undefined } as const

/** A row's other answers, behind one ghost « More » (the layout's rule: one primary, the rest in the menu). */
function More({ label, items }: { label: string; items: MenuItem[] }) {
  return <Menu align="end" trigger={<Btn size="sm" variant="ghost" aria-label={`More for ${label}`}>More<ChevronDown size={12} /></Btn>} items={items} />
}

/** Creators and trends Echo watches without asking you, and what was already decided. */
function watchingOf(s: State) {
  return {
    trends: trendsOf(s).filter(t => t.fit !== 'High' && !s.listening.trends[t.id]),
    creators: creatorsOf(s).filter(c => !c.fit && !c.signed && !s.listening.creators[c.handle]),
  }
}
function doneOf(s: State) {
  const watched = new Set(s.listening.watch.filter(w => w.tracking).map(w => w.id))
  return {
    events: eventsOf(s).filter(e => watched.has(e.competitor) && eventState(s, e)).sort((a, b) => b.at - a.at),
    trends: trendsOf(s).filter(t => s.listening.trends[t.id]),
    creators: creatorsOf(s).filter(c => s.listening.creators[c.handle]),
  }
}

/** The agent's day (shared layout): Echo's sentence, then mentions, sentiment and share of voice, each named. */
export function EchoBrief() {
  const { s } = useStore()
  const week = brandWeek(s)
  const c = moodCount(s, recent(s, WEEK))
  const pc = (n: number) => (c.total ? Math.round((n / c.total) * 100) : 0)
  const sov = shareOfVoice(s)
  const rank = Object.values(sov).sort((a, b) => b - a).indexOf(sov.fernway)
  const trend = sovTrend(s).fernway
  const dSov = trend[trend.length - 1] - trend[0]
  return (
    <AgentBrief agent="echo" say={echoWeekRead(s)} stats={[
      { label: 'Mentions, last 7 days', value: week.total.toLocaleString('en-GB'), viz: <Spark data={week.days} w={96} h={28} color="var(--a-echo)" label="Brand mentions per day, last 7 days" /> },
      { label: 'Sentiment, last 7 days', value: `${pc(c.positive)}%`, unit: 'positive', sub: `${pc(c.negative)}% negative` },
      { label: 'Share of voice', value: `${sov.fernway}%`, unit: <Delta v={`${dSov > 0 ? '+' : ''}${dSov} pts`} down={dSov < 0} />, sub: `${ORD[rank] ?? `#${rank + 1}`} of ${Object.keys(sov).length} brands · 6 weeks` },
    ]} />
  )
}
const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th']

/** Everything waiting on you, as the shared pile (agent page layout §3): one NeedCard each, the spike first. Many
 *  mentions to answer are one batch card. */
export function EchoNeeds() {
  const { s } = useStore()
  const needs = listeningNeeds(s)
  const items = [
    ...needs.urgent.map(h => ({ key: h.id, card: <UrgentCard h={h} /> })),
    ...[...needs.events].sort(byStrength).map(e => ({ key: e.id, card: <EventCard e={e} /> })),
    ...(needs.mentions.length > 1 ? [{ key: 'mentions', card: <MentionsCard ms={needs.mentions} /> }] : needs.mentions.map(m => ({ key: m.id, card: <MentionCard m={m} /> }))),
    ...needs.creators.map(c => ({ key: `c:${c.handle}`, card: <CreatorCard c={c} /> })),
    ...needs.trends.map(t => ({ key: `t:${t.id}`, card: <TrendCard t={t} /> })),
  ]
  return <NeedsStack items={items} empty={`Nothing needs you. Echo watches ${watchedCount(s)} competitors, your mentions and the trends around you.`} />
}

/** « Open » on the right of a card's tray: where the item lives in full. */
function OpenAt({ to }: { to: string }) {
  const nav = useNavigate()
  return <Btn size="sm" variant="ghost" onClick={() => nav(to)}><ArrowUpRight size={14} aria-hidden />Open</Btn>
}

/** A few mentions as they were written: who, where, reach, when, then the words. */
function Said({ ms }: { ms: Mention[] }) {
  const now = useNow()
  return (
    <ul className="sl-said">
      {ms.map(m => (
        <li key={m.id}>
          <SocialAvatar name={m.author} network={MENTION_NET[m.network]} org={!m.author.startsWith('@')} size={24} />
          <div>
            <p className="sl-said-who"><b>{m.author}</b><span>{m.network}</span><span>Reach {m.reach.toLocaleString('en-GB')}</span><span>{ago(m.at, now)}</span></p>
            <p>{m.text}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** An urgent Desk handoff from Echo (the negative spike): the count and its curve, the loudest mentions, Echo's options. */
function UrgentCard({ h }: { h: Handoff }) {
  const { s } = useStore()
  const now = useNow()
  const { main, alt, later } = useHandoffTray(h)
  const metric = h.preview?.type === 'metric' ? h.preview : undefined
  const loudest = s.listening.live.filter(m => m.id.startsWith('spike-')).sort((a, b) => b.reach - a.reach).slice(0, 2)
  return (
    <NeedCard
      lead={<span className="sl-lead-icon urgent lg" aria-hidden><Flame size={20} /></span>}
      title={<Link to={h.link ?? '/listening/mentions'}>{h.title}</Link>}
      meta={<><span>{h.topic}</span><span>Mentions</span><span>{ago(h.at, now)}</span></>}
      aside={<Pill tone="alert">Urgent</Pill>}
      why={<>{gist(h.why)}<Why agent="echo" title="Why Echo stopped here"><p>{h.why}</p>{h.context && <p>{h.context}</p>}</Why></>}
      main={main} alt={alt} later={later}
      open={<OpenAt to={h.link ?? '/listening/mentions'} />}>
      {metric
        ? <div className="sl-figure">
            <span className="sl-figure-k">{metric.label}</span>
            <span className="sl-figure-v"><b className="num">{metric.value}</b><Delta v={metric.delta} down={metric.down} /></span>
            <Spark data={metric.series} w={160} h={36} tone="alert" label={`${metric.label}, last hours`} />
          </div>
        : <p>{h.context}</p>}
      {loudest.length > 0 && <Said ms={loudest} />}
    </NeedCard>
  )
}

/** A competitor move: the proof as they posted it, Echo's recommended move as the decision, the other moves next to it. */
function EventCard({ e }: { e: CompEvent }) {
  const { s, d } = useStore()
  const now = useNow()
  const name = competitorName(s, e.competitor)
  const moves = e.moves.map((m, i) => ({ m, i })).filter(x => x.m.kind !== 'none')
  const rec = moves[0]
  const pick = (i: number) => d({ type: 'listening/move', event: e.id, index: i })
  // « Nothing to do » and Dismiss were the same way out: one button, with Undo.
  const dismiss = () => { d({ type: 'core/do', agent: 'echo', do: { type: 'listening/dismiss', event: e.id }, undo: [{ type: 'listening/reopen', kind: 'events', id: e.id }], text: `Dismissed “${e.title}”. Echo keeps watching ${name}.` }) }
  return (
    <NeedCard
      lead={<SocialAvatar name={name} network={e.proof.network} org size={48} />}
      title={<Link to={`/listening/competitors/${e.id}`}>{e.title}</Link>}
      meta={<><span>{e.type}</span><span>{name} on {NETWORK_LABEL[e.proof.network]}</span><span>{ago(e.at, now)}</span></>}
      aside={<Pill tone={IMPACT_TONE[e.impact]}>{e.impact} impact</Pill>}
      why={<>{gist(e.impactWhy)}<Why agent="echo" title={`Why Echo raised ${name}’s ${e.type.toLowerCase()}`}><EventWhy e={e} /></Why></>}
      agent={rec ? 'echo' : undefined}
      main={rec ? <><Btn variant="primary" onClick={() => pick(rec.i)}><Mark agent={rec.m.agent} />{rec.m.label}</Btn>
        {moves.slice(1).map(({ m, i }) => <Btn key={m.label} size="sm" onClick={() => pick(i)}><Mark agent={m.agent} />{m.label}</Btn>)}</>
        : <Btn variant="primary" className="blue" onClick={dismiss}>Dismiss</Btn>}
      alt={rec && <Btn size="sm" onClick={dismiss}>Dismiss</Btn>}
      open={<OpenAt to={`/listening/competitors/${e.id}`} />}>
      <blockquote className="ls-quote">{e.proof.text}</blockquote>
      <p className="sl-proof-metric">{e.proof.metric}</p>
    </NeedCard>
  )
}

/** Every mention waiting for a reply, as one card: how many, the first three as written, the one bulk verb. */
function MentionsCard({ ms }: { ms: Mention[] }) {
  const { s, d } = useStore()
  const now = useNow()
  const risk = ms.filter(m => m.risk).length
  const negative = ms.filter(m => sentimentOf(s, m) === 'negative').length
  const nav = useNavigate()
  const answerable = ms.filter(canReply)
  const nets = [...new Set(ms.map(m => m.network))]
  const first = [...ms].sort((a, b) => Number(!!b.risk) - Number(!!a.risk) || b.at - a.at).slice(0, 3)
  return (
    <NeedCard
      lead={<span className="sl-lead-icon lg" aria-hidden><MessageSquareReply size={20} /></span>}
      title={<Link to="/listening/mentions">{answerable.length === ms.length ? `${ms.length} mentions waiting for a reply` : `${ms.length} mentions need you`}</Link>}
      meta={<><span>Mentions</span><span>{nets.slice(0, 3).join(', ')}{nets.length > 3 ? ` and ${nets.length - 3} more` : ''}</span><span>newest {ago(ms[0].at, now)}</span></>}
      aside={risk > 0 ? <Pill tone="alert">{risk} at risk</Pill> : negative > 0 ? <Pill tone="caution">{negative} negative</Pill> : undefined}
      why={<>{answerable.length === ms.length ? 'Nobody has answered them yet.' : `Nova can answer ${answerable.length} of them from here; ${ms.length - answerable.length} are on networks she can’t reply on.`}
        <Why agent="echo" title="Why these need you">{risk > 0 && <p>{plural(risk, 'mention')} could spread: Echo marks them at risk.</p>}<p>{negative} negative, {ms.length - negative} questions or neutral. Nova drafts each reply; you approve it before it goes out.</p></Why></>}
      agent={answerable.length > 0 ? 'echo' : undefined}
      main={answerable.length > 0
        ? <Btn variant="primary" onClick={() => d({ type: 'listening/mentions', ids: answerable.map(m => m.id), op: 'nova' })}><MessageSquareReply size={14} />Ask Nova to reply to {answerable.length}</Btn>
        : <Btn variant="primary" onClick={() => nav('/listening/mentions')}>Read them</Btn>}
      open={<OpenAt to="/listening/mentions" />}>
      <Said ms={first} />
      {ms.length > first.length && <p className="sl-proof-metric">and {plural(ms.length - first.length, 'more mention')}</p>}
    </NeedCard>
  )
}

/** One mention waiting for you (when it is the only one). */
function MentionCard({ m }: { m: Mention }) {
  const { s, d } = useStore()
  const now = useNow()
  const mood = sentimentOf(s, m)
  const seen = () => { d({ type: 'core/do', agent: 'echo', do: { type: 'listening/seen', ids: [m.id] }, undo: [{ type: 'listening/unseen', ids: [m.id] }], text: `Marked ${m.author}’s mention as seen. It stays in Mentions.` }) }
  return (
    <NeedCard
      lead={<SocialAvatar name={m.author} network={MENTION_NET[m.network]} org={!m.author.startsWith('@')} size={48} />}
      title={<Link to="/listening/mentions">{m.author}</Link>}
      meta={<><span>Mention</span><span>{m.network}</span><span>Reach {m.reach.toLocaleString('en-GB')}</span><span>{ago(m.at, now)}</span></>}
      aside={m.risk ? <Pill tone="alert">At risk</Pill> : mood === 'negative' ? <Pill tone="caution">Negative</Pill> : <Pill>A question</Pill>}
      why={m.risk ? 'It could spread, and nobody has answered yet.' : 'Nobody has answered yet.'}
      agent={canReply(m) ? 'echo' : undefined}
      main={canReply(m)
        ? <Btn variant="primary" onClick={() => d({ type: 'listening/mentions', ids: [m.id], op: 'nova' })}><MessageSquareReply size={14} />Ask Nova to reply</Btn>
        : <Btn variant="primary" className="blue" onClick={seen} title={`Nova can’t answer on ${m.network} from here`}><Check size={14} />Mark seen</Btn>}
      alt={<>
        {canReply(m) && <Btn size="sm" onClick={seen}>Mark seen</Btn>}
        <Btn size="sm" onClick={() => d({ type: 'listening/mentions', ids: [m.id], op: 'atlas' })}>Hand to Atlas</Btn>
        <Btn size="sm" onClick={() => d({ type: 'listening/mentions', ids: [m.id], op: 'hide' })}>Hide</Btn>
      </>}
      open={<OpenAt to="/listening/mentions" />}>
      <blockquote className="ls-quote">{m.text}</blockquote>
    </NeedCard>
  )
}

/** A creator worth a collab: their reach, what they posted about Fernway, Echo's call. */
function CreatorCard({ c }: { c: Creator }) {
  const { d } = useStore()
  const now = useNow()
  const at = `/listening?c=${encodeURIComponent(c.handle)}`
  const post = c.mentions[0]
  return (
    <NeedCard
      lead={<SocialAvatar name={c.handle} network={MENTION_NET[c.network]} size={48} />}
      title={<Link to={at}>{c.handle}</Link>}
      meta={<><span>Creator</span><span>{c.name} on {c.network}</span>{post && <span>{ago(post.at, now)}</span>}</>}
      why={<>{c.fitWhy}<Why agent="echo" title="Why Echo picked them">Positive about Fernway, not paid by a brand, and reaching {COLLAB_MIN_REACH.toLocaleString('en-GB')} people or more.{c.also.length > 0 && ` Also mentions ${c.also.map(a => a.competitor).join(', ')}.`}</Why></>}
      agent="echo"
      main={<Btn variant="primary" onClick={() => d({ type: 'listening/creator', handle: c.handle, op: 'propose' })}><MessageSquareReply size={14} />Propose a collab</Btn>}
      alt={<Btn size="sm" onClick={() => { d({ type: 'core/do', agent: 'echo', do: { type: 'listening/creator', handle: c.handle, op: 'list' }, undo: [{ type: 'listening/creator', handle: c.handle, op: 'unlist' }], text: `Shortlisted ${c.handle}.` }) }}>Shortlist</Btn>}
      open={<OpenAt to={at} />}>
      <div className="sl-figure">
        <span className="sl-figure-k">Reach</span>
        <span className="sl-figure-v"><b className="num">{c.followers.toLocaleString('en-GB')}</b>followers · {plural(c.mentions.length, 'mention')} of Fernway</span>
      </div>
      {post && <blockquote className="ls-quote">{post.text}</blockquote>}
    </NeedCard>
  )
}

/** A trend with a high fit: how fast it grows, where, and the posts that carry it. */
function TrendCard({ t }: { t: Trend }) {
  const { s, d } = useStore()
  const at = t.search ? `/listening/mentions?search=${t.search}` : undefined
  const dismiss = () => { d({ type: 'core/do', agent: 'echo', do: { type: 'listening/trend', id: t.id, hand: false }, undo: [{ type: 'listening/reopen', kind: 'trends', id: t.id }], text: `Dismissed “${t.name}”.` }) }
  return (
    <NeedCard
      lead={<span className="sl-lead-icon lg" aria-hidden><TrendingUp size={20} /></span>}
      title={at ? <Link to={at}>{t.name}</Link> : t.name}
      meta={<><span>Trend</span><span>{t.networks}</span>{t.search && <span>From “{s.listening.searches.find(x => x.id === t.search)?.name}”</span>}</>}
      aside={<Pill>{t.fit} fit</Pill>}
      why={t.fitWhy}
      agent="echo"
      main={<Btn variant="primary" onClick={() => d({ type: 'listening/trend', id: t.id, hand: true })}><Mark agent="atlas" />Hand to Atlas</Btn>}
      alt={<Btn size="sm" onClick={dismiss}>Dismiss</Btn>}
      open={at && <OpenAt to={at} />}>
      <div className="sl-figure">
        <span className="sl-figure-k">Growth</span>
        <span className="sl-figure-v"><b className="num">{t.growth}</b></span>
      </div>
      <ul className="sl-examples">{t.examples.map(x => <li key={x}>{x}</li>)}</ul>
    </NeedCard>
  )
}

/** Workspace › Watching / Done: what Echo follows without asking, and what was already decided (reopen from here). */
export function Followed({ show }: { show: 'watching' | 'done' }) {
  const { s } = useStore()
  const w = watchingOf(s)
  const dn = doneOf(s)
  const rows = show === 'watching'
    ? [...w.creators.map(c => <CreatorRow key={c.handle} c={c} />), ...w.trends.map(t => <TrendRow key={t.id} t={t} />)]
    : [...dn.events.map(e => <EventDoneRow key={e.id} e={e} />), ...dn.creators.map(c => <CreatorRow key={c.handle} c={c} />), ...dn.trends.map(t => <TrendRow key={t.id} t={t} />)]
  if (!rows.length) return <Empty title={show === 'watching' ? 'Echo isn’t watching any creator or trend yet' : 'Nothing decided yet'} />
  return <section className="card sl-list" aria-label={show === 'watching' ? 'Watching' : 'Done'}><ul className="rows">{rows}</ul></section>
}

/** Behind « Why? » on a competitor move: the proof, the impact in full, and Echo's read. */
export function EventWhy({ e }: { e: CompEvent }) {
  const { s } = useStore()
  const c = competitorOf(s, e.competitor)
  const handle = c?.handle ?? competitorName(s, e.competitor)
  return (
    <div className="stack">
      <p><b>{e.title}</b></p>
      <section className="stack gap-2">
        <div className="faint row tight"><SocialAvatar name={handle} network={e.proof.network} org size={24} />Proof · {NETWORK_LABEL[e.proof.network]} · {handle}</div>
        <blockquote className="ls-quote">{e.proof.text}</blockquote>
        <span className="num faint">{e.proof.metric}</span>
      </section>
      <section className="stack gap-2">
        <div className="section-title flush">Estimated impact <Pill tone={IMPACT_TONE[e.impact]}>{e.impact}</Pill></div>
        <p>{e.impactWhy}</p>
      </section>
      <section className="echo-read"><Mark agent="echo" /><div><div className="section-title flush">Echo’s read</div><p>{e.read}</p></div></section>
      <Link to={`/listening/competitors/${e.id}`} className="btn sm self-start">Open the event</Link>
    </div>
  )
}

function EventDoneRow({ e }: { e: CompEvent }) {
  const { s, d } = useStore()
  const now = useNow()
  const st = eventState(s, e)!
  return (
    <DecisionRow lead={<SocialAvatar name={competitorName(s, e.competitor)} network={e.proof.network} org size={32} />}
      title={<Link to={`/listening/competitors/${e.id}`}>{e.title}</Link>}
      line={<><span className="sl-gist">{st.result}</span><span>{ago(e.at, now)}</span></>}
      acts={s.listening.events[e.id]?.status === 'dismissed' ? <Reopen onUndo={() => d({ type: 'listening/reopen', kind: 'events', id: e.id })} /> : <Pill tone="ok"><Check size={12} />{st.status === 'handed' ? 'Handed over' : 'Handled'}</Pill>} />
  )
}

const CREATOR_STATUS = { listed: 'Shortlisted', proposed: 'DM on your Desk', contacted: 'Contacted' } as const

function CreatorRow({ c }: { c: Creator }) {
  const { s, d } = useStore()
  const [params, setParams] = useSearchParams()
  const st = s.listening.creators[c.handle]
  const open = () => { const p = new URLSearchParams(params); p.set('c', c.handle); setParams(p, { replace: true }) }
  const list = () => { d({ type: 'core/do', agent: 'echo', do: { type: 'listening/creator', handle: c.handle, op: 'list' }, undo: [{ type: 'listening/creator', handle: c.handle, op: 'unlist' }], text: `Shortlisted ${c.handle}.` }) }
  const unlist = () => d({ type: 'listening/creator', handle: c.handle, op: 'unlist' })
  const propose = () => d({ type: 'listening/creator', handle: c.handle, op: 'propose' })
  return (
    <DecisionRow lead={<SocialAvatar name={c.handle} network={MENTION_NET[c.network]} size={32} />}
      title={<><button type="button" className="link-title" onClick={open}>{c.handle}</button><span className="sl-quote">{c.name}</span></>}
      line={<>
        {st && <Pill tone={st === 'contacted' ? 'ok' : undefined}>{CREATOR_STATUS[st]}</Pill>}
        <span>{c.followers.toLocaleString('en-GB')} followers</span><span>{plural(c.mentions.length, 'mention')}</span>
        {c.also.length > 0 && <span className="sl-gist">Also mentions {c.also.map(a => a.competitor).join(', ')}</span>}
        <Why agent="echo" title="Why Echo picked them">{c.fitWhy}</Why>
      </>}
      acts={st && st !== 'listed' ? null : c.fit ? <>
          <Btn size="sm" onClick={propose}>Propose a collab</Btn>
          <More label={c.handle} items={[st === 'listed' ? { label: 'Remove from shortlist', onSelect: unlist } : { label: 'Shortlist', onSelect: list }]} />
        </> : st === 'listed'
          ? <More label={c.handle} items={[{ label: 'Remove from shortlist', onSelect: unlist }]} />
          : <Btn size="sm" onClick={list}>Shortlist</Btn>} />
  )
}

function TrendRow({ t }: { t: Trend }) {
  const { s, d } = useStore()
  const st = s.listening.trends[t.id]
  const dismiss = () => { d({ type: 'core/do', agent: 'echo', do: { type: 'listening/trend', id: t.id, hand: false }, undo: [{ type: 'listening/reopen', kind: 'trends', id: t.id }], text: `Dismissed “${t.name}”.` }) }
  return (
    <DecisionRow lead={<span className="sl-lead-icon" aria-hidden><TrendingUp size={14} /></span>}
      title={t.name}
      line={<>
        {t.fit !== 'High' && <Pill>{t.fit} fit</Pill>}
        <span>{t.growth}</span>
        {t.search ? <Link to={`/listening/mentions?search=${t.search}`}>From “{s.listening.searches.find(x => x.id === t.search)?.name}”</Link> : <span className="sl-gist">{t.networks}</span>}
        <Why agent="echo" title="Why this trend fits"><p>{t.fitWhy}</p><ul className="stack gap-2">{t.examples.map(x => <li key={x}>{x}</li>)}</ul></Why>
      </>}
      acts={st === 'handed' ? <Pill><Check size={12} />With Atlas</Pill>
        : st === 'dismissed' ? <Reopen onUndo={() => d({ type: 'listening/reopen', kind: 'trends', id: t.id })} />
        : <><Btn size="sm" onClick={() => d({ type: 'listening/trend', id: t.id, hand: true })}>Hand to Atlas</Btn><More label={t.name} items={[{ label: 'Dismiss', onSelect: dismiss }]} /></>} />
  )
}

/** A creator's panel (matrix §16): audience, sentiment, history, their mentions. Opened by `?c=` (Desk cards link here). */
export function CreatorSheet({ c, onClose }: { c?: Creator; onClose: () => void }) {
  const { s, d } = useStore()
  const st = c && s.listening.creators[c.handle]
  if (!c) return null
  const net = (MENTION_NET[c.network] ?? c.network) as Network
  const decide = c.fit && !c.signed && st !== 'proposed' && st !== 'contacted'
  return (
    <Sheet open onOpenChange={o => !o && onClose()}
      head={<SocialAvatar name={c.handle} network={net} size={40} />}
      title={c.handle} meta={[c.name, c.network, `${c.followers.toLocaleString('en-GB')} followers`]}
      status={c.signed ? <Pill tone="caution">Signed with {c.signed}</Pill> : st === 'proposed' || st === 'contacted' ? <Pill tone="ok">Collab proposed</Pill> : st === 'listed' ? <Pill>Shortlisted</Pill> : undefined}
      tools={st === 'listed' && <Menu align="end" trigger={<Btn variant="ghost" icon size="sm" aria-label="More actions"><MoreHorizontal size={16} /></Btn>} items={[
        { label: 'Remove from shortlist', onSelect: () => d({ type: 'listening/creator', handle: c.handle, op: 'unlist' }) },
      ]} />}>
      <div className="obj-panel">
        {decide && (
          <Ask agents={['echo']} title={`Work with ${c.handle}?`} actions={<>
            <Btn variant="primary" onClick={() => d({ type: 'listening/creator', handle: c.handle, op: 'propose' })}><MessageSquareReply size={14} />Propose a collab</Btn>
            {!st && <Btn onClick={() => d({ type: 'listening/creator', handle: c.handle, op: 'list' })}>Shortlist</Btn>}
          </>}>
            <p>{gist(c.fitWhy)} <InfoPop label="Who counts">Positive about Fernway, not paid by a brand, and reaching {COLLAB_MIN_REACH.toLocaleString('en-GB')} people or more.</InfoPop></p>
          </Ask>
        )}
        <ObjectBody
          main={<>
            <h3 className="obj-sec-h">Their mentions of Fernway</h3>
            {c.mentions.map(m => <blockquote key={m.id} className="ls-quote">{m.text}</blockquote>)}
          </>}
          aside={<>
            <Props rows={[
              { label: 'Audience', value: <span className="num">{c.followers.toLocaleString('en-GB')} followers on {c.network}</span> },
              { label: 'Sentiment', value: <span className={`ls-mood ${c.mood}`}>{c.mood[0].toUpperCase() + c.mood.slice(1)}</span> },
              { label: 'Also mentions', value: c.also.length ? c.also.map(a => `${a.competitor} (${a.n})`).join(', ') : undefined },
              !decide && { label: 'Echo’s call', value: c.fitWhy },
            ]} />
            <Timeline lines={c.history.map(text => ({ text }))} empty="Echo has no history on this creator yet." />
          </>}
        />
      </div>
    </Sheet>
  )
}
