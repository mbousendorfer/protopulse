// Listening › the shared agent layout (design-plans/agent-page-layout.md): Echo's brief, then Needs you (one DecisionRow
// per item, decided on the row). Creators and trends Echo doesn't push are « Watching »; what was decided is « Done ».
import { type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Check, ChevronDown, Flame, MessageSquareReply, MoreHorizontal, TrendingUp } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import type { State } from '../../app/state'
import type { Network } from '../../app/types'
import { ago } from '../../app/time'
import { type CompEvent, type Move, type Trend } from '../../data/listening'
import { NETWORK_LABEL } from '../../data/agents'
import { Btn, Delta, Empty, Mark, Menu, Pill, Sheet, type MenuItem } from '../../ui'
import { Spark } from '../../ui/charts'
import { AgentBrief, NeedsYou } from '../../ui/AgentPage'
import { Ask, ObjectBody, Props, Timeline } from '../../ui/ObjectPanel'
import { CardActs, DecisionRow } from '../../ui/Decisions'
import { Reopen } from '../../ui/Feedback'
import { SocialAvatar } from '../../ui/SocialAvatar'
import { gist } from '../../ui/gist'
import { InfoPop, MoreInfo } from '../../ui/More'
import { canReply, MENTION_NET } from './slice'
import { brandWeek, byStrength, echoWeekRead, moodCount, recent, shareOfVoice, sovTrend, WEEK, trendsOf, COLLAB_MIN_REACH, competitorName, competitorOf, creatorsOf, eventState, eventsOf, listeningNeeds, sentimentOf, watchedCount, type Creator } from './model'
import { plural } from './list'

export const IMPACT_TONE = { High: 'alert', Medium: 'caution', Low: undefined } as const

/** The verb for a move, on its button. Every move, in full, is in the menu next to it. */
const VERB: Record<Move['kind'], string> = { counter: 'Hand to Atlas', sage: 'Brief Sage', sales: 'Tell the sales team', nova: 'Hand to Nova', lesson: 'Add to Echo’s lessons', none: 'Nothing to do' }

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

/** Everything waiting on you, one row each, the spike first. Many mentions to answer are one batch row. */
export function EchoNeeds() {
  const { s } = useStore()
  const needs = listeningNeeds(s)
  const rows: ReactNode[] = [
    ...needs.urgent.map(h => <UrgentRow key={h.id} h={h} />),
    ...[...needs.events].sort(byStrength).map(e => <EventNeedRow key={e.id} e={e} />),
    ...(needs.mentions.length > 1 ? [<MentionsBatch key="mentions" ms={needs.mentions} />] : needs.mentions.map(m => <MentionRow key={m.id} m={m} />)),
    ...needs.creators.map(c => <CreatorRow key={c.handle} c={c} />),
    ...needs.trends.map(t => <TrendRow key={t.id} t={t} />),
  ]
  return <NeedsYou rows={rows} empty={`Nothing needs you. Echo watches ${watchedCount(s)} competitors, your mentions and the trends around you.`} />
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

/** One competitor event: Echo's recommended move on the row, every move in the menu next to it. Also on Desk links. */
export function EventNeedRow({ e }: { e: CompEvent }) {
  const { s, d } = useStore()
  const name = competitorName(s, e.competitor)
  const rec = e.moves.findIndex(m => m.kind !== 'none')
  const pick = (i: number) => d({ type: 'listening/move', event: e.id, index: i })
  const dismiss = () => { d({ type: 'core/do', agent: 'echo', do: { type: 'listening/dismiss', event: e.id }, undo: [{ type: 'listening/reopen', kind: 'events', id: e.id }], text: `Dismissed “${e.title}”. Echo keeps watching ${name}.` }) }
  return (
    <DecisionRow lead={<SocialAvatar name={name} network={e.proof.network} org size={32} />}
      title={<Link to={`/listening/competitors/${e.id}`}>{e.title}</Link>}
      line={<><Pill tone={IMPACT_TONE[e.impact]}>{e.impact} impact</Pill><span className="sl-gist">{gist(e.impactWhy)}</span>
        <MoreInfo label="Why?" title={`Why Echo raised ${name}’s ${e.type.toLowerCase()}`}><EventWhy e={e} /></MoreInfo></>}
      acts={<>
        {rec >= 0 && <Btn size="sm" title={e.moves[rec].label} onClick={() => pick(rec)}>{VERB[e.moves[rec].kind]}</Btn>}
        <More label={e.title} items={[
          { heading: 'Echo’s moves' },
          ...e.moves.map((m, i) => ({ label: m.label, icon: m.kind !== 'none' ? <Mark agent={m.agent} /> : undefined, hint: i === rec ? 'Recommended' : undefined, onSelect: () => pick(i) })),
          'sep', { label: 'Dismiss', onSelect: dismiss },
        ]} />
      </>} />
  )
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

function UrgentRow({ h }: { h: ReturnType<typeof listeningNeeds>['urgent'][number] }) {
  return (
    <DecisionRow lead={<span className="sl-lead-icon urgent" aria-hidden><Flame size={14} /></span>}
      title={<Link to={h.link ?? '/listening/mentions'}>{h.title}</Link>}
      line={<><Pill tone="alert">Urgent</Pill><span className="sl-gist">{gist(h.why)}</span>
        <MoreInfo label="Why?" title="Why Echo stopped here"><p>{h.why}</p>{h.context && <p className="muted">{h.context}</p>}</MoreInfo></>}
      acts={<CardActs h={h} />} />
  )
}

/** Every mention waiting for a reply, as one row: who, how many, the one bulk verb, and the way in to read them first. */
function MentionsBatch({ ms }: { ms: ReturnType<typeof listeningNeeds>['mentions'] }) {
  const { s, d } = useStore()
  const nav = useNavigate()
  const read = () => nav('/listening/mentions')
  const now = useNow()
  const risk = ms.filter(m => m.risk).length
  const negative = ms.filter(m => sentimentOf(s, m) === 'negative').length
  const who = [...new Set(ms.map(m => m.author))].slice(0, 3).join(', ')
  const answerable = ms.filter(canReply)
  return (
    <DecisionRow lead={<span className="sl-lead-icon" aria-hidden><MessageSquareReply size={14} /></span>}
      title={<Link to="/listening/mentions">{answerable.length === ms.length ? `${ms.length} mentions waiting for a reply` : `${ms.length} mentions need you`}</Link>}
      line={<>{risk > 0 && <Pill tone="alert">{risk} at risk</Pill>}{negative > 0 && <Pill tone="caution">{negative} negative</Pill>}<span className="sl-gist">{who}{ms.length > 3 ? ` and ${ms.length - 3} more` : ''}</span><span>newest {ago(ms[0].at, now)}</span></>}
      acts={<>
        {answerable.length > 0
          ? <><Btn size="sm" onClick={() => d({ type: 'listening/mentions', ids: answerable.map(m => m.id), op: 'nova' })}><MessageSquareReply size={14} />Ask Nova to reply to {answerable.length}</Btn>
            <More label="these mentions" items={[{ label: 'Read them first', onSelect: read }]} /></>
          : <Btn size="sm" onClick={read}>Read them</Btn>}
      </>} />
  )
}

function MentionRow({ m }: { m: ReturnType<typeof listeningNeeds>['mentions'][number] }) {
  const { s, d } = useStore()
  const now = useNow()
  const mood = sentimentOf(s, m)
  const seen = () => { d({ type: 'core/do', agent: 'echo', do: { type: 'listening/seen', ids: [m.id] }, undo: [{ type: 'listening/unseen', ids: [m.id] }], text: `Marked ${m.author}’s mention as seen. It stays in Mentions.` }) }
  return (
    <DecisionRow lead={<SocialAvatar name={m.author} network={MENTION_NET[m.network]} org={!m.author.startsWith('@')} size={32} />}
      title={<><Link to="/listening/mentions">{m.author}</Link><span className="sl-quote">“{m.text}”</span></>}
      line={<>
        {m.risk ? <Pill tone="alert">At risk</Pill> : mood === 'negative' ? <Pill tone="caution">Negative</Pill> : <Pill>A question</Pill>}
        <span>Reach {m.reach.toLocaleString('en-GB')}</span><span>{ago(m.at, now)}</span>
      </>}
      acts={<>
        {canReply(m) ? <Btn size="sm" onClick={() => d({ type: 'listening/mentions', ids: [m.id], op: 'nova' })} aria-label={`Ask Nova to reply to ${m.author}`}><MessageSquareReply size={14} />Reply</Btn>
          : <Btn size="sm" onClick={seen} title={`Nova can’t answer on ${m.network} from here`}><Check size={14} />Mark seen</Btn>}
        <More label={`${m.author}’s mention`} items={[
          ...(canReply(m) ? [{ label: 'Mark seen', onSelect: seen }] : []),
          { label: 'Hand to Atlas', onSelect: () => d({ type: 'listening/mentions', ids: [m.id], op: 'atlas' }) },
          { label: 'Hide', onSelect: () => d({ type: 'listening/mentions', ids: [m.id], op: 'hide' }) },
        ]} />
      </>} />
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
        <InfoPop label="Why?">{c.fitWhy}</InfoPop>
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
        <InfoPop label="Why?"><p>{t.fitWhy}</p><ul className="stack gap-2">{t.examples.map(x => <li key={x} className="muted">{x}</li>)}</ul></InfoPop>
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
