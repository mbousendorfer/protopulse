import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import type { Handoff } from '../../app/types'
import { useHandoffTray } from '../../ui/Decisions'
import { groupOf } from '../../app/reducer'
import { useStore } from '../../app/store'
import { hhmm } from '../../app/time'
import { NETWORK_LABEL, agentName } from '../../data/agents'
import { Btn, FlagText, Mark, Net, Pill } from '../../ui'
import { NeedCard } from '../../ui/AgentPage'
import { Why } from '../../ui/More'
import Photo from '../../ui/Photo'
import { gist } from '../../ui/gist'
import { URGENCY_LABEL } from '../desk/parts'
import { PAUSE_TOPIC } from './guards'
import { useOpenPost } from './Bulk'

/*
 * Needs you on Publishing (design-plans/agent-page-layout.md §3): one card of the pile per Atlas card the rail badge
 * counts. The post (or the plan) as it stands, Atlas's reason, and the decision in the tray, same `core/resolve` as the Desk.
 */
type Gesture = 'fix' | 'paused' | 'approve' | 'answer' | 'plan'
export const gestureOf = (h: Handoff): Gesture =>
  h.topic === 'Publishing failed' ? 'fix' : h.topic === PAUSE_TOPIC ? 'paused' : h.preview?.type === 'plan' ? 'plan' : h.field || h.options?.length ? 'answer' : 'approve'

/** Atlas's cards in Needs you: the same filter as the rail badge (Shell), so both always count the same. */
export const atlasNeeds = (handoffs: Handoff[]) => handoffs.filter(h => h.agent === 'atlas' && !h.lane && groupOf(h) === 'need')

/** One Atlas card of the pile: decided on the spot, opening it is never required. */
export function NeedPostCard({ h }: { h: Handoff }) {
  const { s } = useStore()
  const nav = useNavigate()
  const openPost = useOpenPost()
  const g = gestureOf(h)
  // The post the decision is about: the card's own preview, or the failed / paused post it points at.
  const ref = h.ref ? s.publishing.posts.find(p => p.id === h.ref) : undefined
  const pv = h.preview?.type === 'post' ? h.preview : undefined
  const post = pv ? { network: pv.network, when: pv.slot, text: pv.text, media: pv.media }
    : ref ? { network: ref.network, when: hhmm(ref.at), text: [ref.text], media: ref.media } : undefined
  const plan = h.preview?.type === 'plan' ? h.preview : undefined
  // « Why? » only when it adds something to the visible line: the rest of the context, or the agent's reasoning.
  const more = (!!h.context && gist(h.context) !== h.context.trim()) || !!h.why
  // Paused: each held post as a row, network and time first; failed: the post and what the network said.
  const held = g === 'paused' ? s.publishing.posts.filter(p => p.status === 'paused').sort((a, b) => a.at - b.at) : []
  const facts = held.length ? held.map(p => ({ label: <span className="row tight"><Net n={p.network} size={16} /><span className="num">{hhmm(p.at)}</span></span>, value: <span className="ellipsis">{p.text}</span> }))
    : g === 'fix' && ref?.failure ? [{ label: NETWORK_LABEL[ref.network], value: ref.failure.text }] : undefined
  // The title opens what the decision is about: the failed post, the plan, or the card on the Desk.
  const openIt = g === 'fix' && h.ref ? () => openPost(h.ref!) : g === 'plan' ? () => nav('/publishing/plan') : () => nav(`/?card=${h.id}`)
  const title = g === 'fix' && h.ref ? <button type="button" className="dq-name" onClick={openIt}>{h.title}</button>
    : <Link to={g === 'plan' ? '/publishing/plan' : `/?card=${h.id}`}>{h.title}</Link>
  const tray = useHandoffTray(h, { primary: g === 'plan' ? 'Approve the plan' : undefined })

  return (
    <NeedCard
      lead={post ? <Net n={post.network} size={44} /> : <Mark agent="atlas" size="lg" />}
      title={title}
      meta={post ? (h.title.includes(post.when) ? NETWORK_LABEL[post.network] : `${post.when} · ${NETWORK_LABEL[post.network]}`) : plan?.title ?? h.topic}
      aside={g === 'fix' ? <Pill tone="alert">Failed</Pill> : g === 'paused' ? <Pill tone="caution">Paused</Pill> : URGENCY_LABEL[h.urgency]}
      why={h.context ? <>{gist(h.context)}{more && <Why agent={h.agent} title={`Why ${agentName(h.agent)} raised this`} facts={facts} rules={h.rules} sources={h.sources} confidence={h.confidence}>{h.why && <p>{h.why}</p>}</Why>}</> : undefined}
      main={tray.main} alt={tray.alt} later={tray.later}
      open={<Btn size="sm" variant="ghost" onClick={openIt}><ArrowUpRight size={14} aria-hidden />{g === 'fix' || g === 'plan' ? 'Open' : 'Review on Desk'}</Btn>}>
      {post && (
        <div className="well post-prev">
          {post.media && <span className="post-photo post-thumb"><Photo name={post.media} /></span>}
          <p><FlagText parts={post.text} /></p>
        </div>
      )}
      {plan && <div className="well"><ul className="plan-lines">{plan.lines.map(l => <li key={l}>{l}</li>)}</ul></div>}
    </NeedCard>
  )
}
