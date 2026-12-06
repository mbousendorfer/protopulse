import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUp, AtSign, BookPlus, CalendarCheck, Check, Rocket, Scissors, Send, X } from 'lucide-react'
import type { AgentId } from '../../app/types'
import { useNow, useStore } from '../../app/store'
import { hhmm } from '../../app/time'
import { AGENTS, agentName } from '../../data/agents'
import { Btn, Delta, Empty, Menu, Mark, Net, Pill, Thinking, TopicIcon } from '../../ui'
import { InlineConfirm } from '../../ui/Feedback'
import { Spark, Bars } from '../../ui/charts'
import { SocialAvatar } from '../../ui/SocialAvatar'
import { AgentAvatar } from '../../ui/Avatar'
import type { Card, Chat, ChatMsg, ChatsAction } from './slice'
import { routeText } from './respond'

type ActKind = Extract<ChatsAction, { type: 'chats/act' }>['action']

const PROMPTS = [
  '@Atlas a post about the weekend sale on Saturday',
  'How did TikTok do last week?',
  'What is Peakline up to?',
  'Best time to post on LinkedIn?',
  'Reply to Léa',
  'Never offer discount codes on complaints',
  'Brief: launch the Storm Jacket in March, 300 pre-orders',
]

/**
 * One message, the same in Chats and in a Desk card's thread: yours on the right in a neutral fill, an agent's (or
 * Claire's) in a bubble that names it once. What it suggests sits inside, as `btn.suggested` (matrix §13).
 */
export function Bubble({ from, at, text, children }: { from: 'you' | AgentId | 'claire'; at: number; text: string; children?: ReactNode }) {
  if (from === 'you') return (
    <div className="msg-row you">
      <div className="bubble you"><p>{text}</p><span className="mono faint">{hhmm(at)}</span></div>
      <SocialAvatar name="Sam Rivera" size={24} />
    </div>
  )
  return (
    <div className="msg-row">
      <Mark agent={from} />
      <div className="bubble agent" style={{ ['--agent-ink' as string]: `var(--a-${from}-ink)` }}>
        <div className="who"><b>{agentName(from)}</b><span className="mono faint">{hhmm(at)}</span></div>
        <p>{text}</p>
        {children}
      </div>
    </div>
  )
}

/** A rule an agent proposes in a conversation: Add to Playbook (its suggestion), or just this time. */
export function RuleCard({ text, agent, status, onAdd, onDismiss }: { text: string; agent: AgentId; status: 'proposed' | 'added' | 'dismissed'; onAdd: () => void; onDismiss?: () => void }) {
  return (
    <div className="ccard">
      <div className="row tight"><TopicIcon agent={agent} topic="rule" size={24} /><b>“{text}”</b></div>
      {status === 'added' ? <Pill tone="ok"><Check size={12} aria-hidden />In the Playbook</Pill>
        : status === 'dismissed' ? <Pill>Only for this time</Pill> : (
          <div className="row ccard-acts">
            <Suggested agent={agent} onClick={onAdd}><BookPlus size={14} aria-hidden />Add to Playbook</Suggested>
            {onDismiss && <Btn size="sm" variant="ghost" onClick={onDismiss}>Just this time</Btn>}
          </div>
        )}
    </div>
  )
}

/** The agent's suggestion on a card inside its own bubble: its mark in the button, no second « X suggests » head. */
function Suggested({ agent, onClick, children }: { agent: AgentId; onClick: () => void; children: ReactNode }) {
  return <Btn size="sm" className="suggested" title={`Suggested by ${agentName(agent)}`} onClick={onClick}><Mark agent={agent} />{children}</Btn>
}

/**
 * The message field, the same in Chats and in a card's thread. `mention`: an « @ » menu beside the field and, once
 * you type, who will answer on its right. `chips`: ready-made messages, sent on click.
 */
export function Composer({ id, label, placeholder, onSend, mention, chips }: {
  id: string; label: string; placeholder: string; onSend: (t: string) => void; mention?: boolean; chips?: string[]
}) {
  const [text, setText] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)
  const send = (t: string) => { if (!t.trim()) return; onSend(t.trim()); setText('') }
  const at = (a: AgentId) => { setText(t => (t.includes(`@${agentName(a)}`) ? t : `@${agentName(a)} ${t}`)); setTimeout(() => field.current?.focus()) }
  const next = mention && text.trim() ? routeText(text) : null
  return (
    <form className="chat-composer" onSubmit={e => { e.preventDefault(); send(text) }}>
      {!!chips?.length && <div className="chat-chips" aria-label="Suggestions">{chips.map(x => <Btn key={x} size="xs" onClick={() => send(x)}>{x}</Btn>)}</div>}
      <div className="chat-field">
        {mention && <Menu align="start" items={AGENTS.map(a => ({ label: a.name, hint: a.dept, icon: <AgentAvatar agent={a.id} size={16} mono />, checked: next?.mentioned === a.id, onSelect: () => at(a.id) }))}
          trigger={<Btn variant="ghost" icon aria-label="Mention an agent" title="Mention an agent"><AtSign size={16} /></Btn>} />}
        <label htmlFor={id} className="sr-only">{label}</label>
        <textarea ref={field} id={id} className="textarea" rows={2} value={text} placeholder={placeholder} onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(text) } }} />
        {next && <span className="chat-route" role="status"><AgentAvatar agent={next.agent} size={16} mono />{agentName(next.agent)} will answer</span>}
        <Btn variant="primary" icon type="submit" aria-label="Send" disabled={!text.trim()}><ArrowUp size={16} /></Btn>
      </div>
    </form>
  )
}

export default function ChatThread({ chat, compact }: { chat: Chat; compact?: boolean }) {
  const { d } = useStore()
  const end = useRef<HTMLDivElement>(null)
  const [, tick] = useState(0)
  const wall = Date.now()
  const now = useNow(1000)

  // Replies are timestamped slightly in the future: show "thinking" until then, re-render to reveal them.
  const pending = chat.messages.filter(m => m.at > now)
  useEffect(() => {
    if (!pending.length) return
    const t = setTimeout(() => tick(x => x + 1), Math.max(200, Math.min(...pending.map(m => m.at - now))))
    return () => clearTimeout(t)
  }, [pending.length, now, wall])
  const visible = chat.messages.filter(m => m.at <= now)
  useEffect(() => { end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }) }, [visible.length, pending.length])
  useEffect(() => { if (chat.unread) d({ type: 'chats/read', id: chat.id }) }, [chat.unread, chat.id, d])

  const send = (t: string) => {
    d({ type: 'chats/send', id: chat.id, text: t })
    d({ type: 'core/track', kind: 'chat', detail: { text: t } })
  }

  return (
    <div className={`chat ${compact ? 'compact' : ''}`}>
      {chat.context && <div className="chat-context"><span className="faint">Context</span><span className="chip">{chat.context.label}</span></div>}
      <div className="chat-msgs" aria-live="polite">
        {!chat.messages.length && (
          <div className="chat-start">
            <Empty inline title="Ask the team anything." body="Your message goes to the right agent; pick one with @." />
            <div className="chat-chips">{PROMPTS.map(p => <Btn key={p} size="sm" onClick={() => send(p)}>{p}</Btn>)}</div>
          </div>
        )}
        {visible.map(m => <Bubble key={m.id} from={m.from} at={m.at} text={m.text}>{m.from !== 'you' && m.card && <CardView chat={chat} m={m} card={m.card} agent={m.from} />}</Bubble>)}
        {pending.length > 0 && <div className="msg-row"><Mark agent={pending[0].from as AgentId} /><Thinking label={`${agentName(pending[0].from as AgentId)} is thinking…`} /></div>}
        <div ref={end} />
      </div>
      <Composer id={`chat-${chat.id}`} label="Message the team" placeholder="Ask the team, or @mention an agent…" onSend={send} mention />
    </div>
  )
}

function CardView({ chat, m, card, agent }: { chat: Chat; m: ChatMsg; card: Card; agent: AgentId }) {
  const { d } = useStore()
  const nav = useNavigate()
  const [edit, setEdit] = useState<string | null>(null)
  const [confirmBoost, setConfirmBoost] = useState(false)
  const act = (action: ActKind, text?: string) => d({ type: 'chats/act', id: chat.id, msg: m.id, action, text })

  switch (card.type) {
    case 'chart': return (
      <div className="ccard">
        <div className="row between items-end">
          <div><div className="faint">{card.label}</div><div className="row tight"><b className="big num">{card.value}</b><Delta v={card.delta} down={card.down} /></div></div>
          {card.labels ? <div className="ccard-bars"><Bars data={card.series} labels={card.labels} h={70} label={card.label} color={`var(--a-${agent})`} /></div>
            : <Spark data={card.series} w={180} h={44} color={`var(--a-${agent})`} label={card.label} />}
        </div>
        <p className="faint sources">Sources: {card.sources.join(' · ')}</p>
      </div>
    )
    case 'post': return (
      <div className={`ccard ${card.status === 'discarded' ? 'dim' : ''}`}>
        <div className="row tight faint"><Net n={card.network} />{card.slot}</div>
        {edit !== null ? <textarea className="textarea" rows={3} value={edit} onChange={e => setEdit(e.target.value)} aria-label="Edit the post" autoFocus /> : <p className="ctext">{card.text}</p>}
        {card.status === 'scheduled' ? <Pill tone="ok"><CalendarCheck size={12} aria-hidden />Scheduled for {card.slot}</Pill>
          : card.status === 'discarded' ? <Pill>Discarded</Pill> : (
          <div className="row ccard-acts">
            <Suggested agent={agent} onClick={() => { act('schedule', edit ?? undefined); setEdit(null) }}><CalendarCheck size={14} aria-hidden />Schedule</Suggested>
            {edit === null ? <Btn size="sm" onClick={() => setEdit(card.text)}>Edit</Btn> : <Btn size="sm" variant="ghost" onClick={() => setEdit(null)}>Cancel edit</Btn>}
            <Btn size="sm" variant="ghost" onClick={() => act('shorter')}><Scissors size={14} aria-hidden />Shorter</Btn>
            <Btn size="sm" variant="ghost" onClick={() => act('discard')}><X size={14} aria-hidden />Discard</Btn>
          </div>
        )}
      </div>
    )
    case 'reply': return (
      <div className="ccard">
        <div className="row tight"><SocialAvatar name={card.author} network={card.network} size={24} /><span className="faint">{card.author}</span></div>
        <p className="quote">“{card.quote}”</p>
        {edit !== null ? <textarea className="textarea" rows={3} value={edit} onChange={e => setEdit(e.target.value)} aria-label="Edit the reply" autoFocus /> : <p className="ctext">{card.text}</p>}
        {card.status === 'sent' ? <Pill tone="ok"><Check size={12} aria-hidden />Sent</Pill> : (
          <div className="row ccard-acts">
            <Suggested agent={agent} onClick={() => { act('send', edit ?? undefined); setEdit(null) }}><Send size={14} aria-hidden />Send</Suggested>
            {edit === null ? <Btn size="sm" onClick={() => setEdit(card.text)}>Edit</Btn> : <Btn size="sm" variant="ghost" onClick={() => setEdit(null)}>Cancel edit</Btn>}
            {card.convo && <Btn size="sm" variant="ghost" onClick={() => nav(`/inbox/${card.convo}`)}>Open in Inbox</Btn>}
          </div>
        )}
      </div>
    )
    case 'rule': return <RuleCard text={card.text} agent={card.agent} status={card.status} onAdd={() => act('addRule')} onDismiss={() => act('dismissRule')} />
    case 'brief': return (
      <div className="ccard">
        <p className="ctext">“{card.text}”</p>
        {card.status === 'started' ? <Pill tone="ok"><Check size={12} aria-hidden />Sage is on it</Pill> : (
          <div className="row ccard-acts"><Suggested agent={agent} onClick={() => { act('startBrief'); nav(`/strategy/new?brief=${encodeURIComponent(card.text)}&auto=1`) }}><Rocket size={14} aria-hidden />Build the campaign plan</Suggested></div>
        )}
      </div>
    )
    case 'list': return (
      <ul className="ccard list">
        {card.items.map((it, i) => (
          <li key={i}>
            <TopicIcon agent={it.agent} topic={it.title} size={24} />
            <span className="txt"><span>{it.title}</span>{it.meta && <span className="faint">{it.meta}</span>}</span>
            {it.link && <Btn size="xs" variant="ghost" onClick={() => nav(it.link!)}>Open</Btn>}
          </li>
        ))}
      </ul>
    )
    case 'boost': return (
      <div className="ccard">
        <p className="ctext">Boost “{card.post}…” with <b>€{card.amount}</b> for 3 days</p>
        {card.status === 'boosted' ? <Pill tone="ok"><Check size={12} aria-hidden />Boost set up</Pill> : card.status === 'declined' ? <Pill>No boost</Pill> : (
          confirmBoost ? (
          // Paid spend never goes out on one click.
          <InlineConfirm confirm="Confirm boost" onCancel={() => setConfirmBoost(false)} onConfirm={() => { act('boost'); setConfirmBoost(false) }}>€{card.amount} of paid ad spend over 3 days, billed to Fernway’s ad account.</InlineConfirm>
        ) : <div className="row ccard-acts"><Suggested agent={agent} onClick={() => setConfirmBoost(true)}>Boost €{card.amount}</Suggested><Btn size="sm" variant="ghost" onClick={() => act('decline')}>Not this one</Btn></div>
        )}
      </div>
    )
    case 'done': return <Pill tone="ok"><Check size={12} aria-hidden />{card.text}</Pill>
  }
}
