// The Inbox's shapes (matrix §15): the day's numbers for Nova's brief, the conversation to answer first, and the pieces every
// conversation row shares (who · type · mood, Nova's reply on her wash, the wait against its target).
import type { ReactNode } from 'react'
import { AtSign, Frown, Mail, Megaphone, Meh, MessageSquare, Smile, Star } from 'lucide-react'
import type { Network } from '../../app/types'
import { useNow, useStore } from '../../app/store'
import type { State } from '../../app/state'
import { hhmm } from '../../app/time'
import { TEAMMATES, type ConvType, type Conversation, type Sentiment } from '../../data/inbox'
import { AgentAvatar } from '../../ui/Avatar'
import { SocialAvatar } from '../../ui/SocialAvatar'
import { gist } from '../../ui/gist'
import { dur, PUBLIC, waitOf, waitingOn } from './slice'

export const TYPE_LABEL: Record<ConvType, string> = { comment: 'Comment', dm: 'Message', mention: 'Mention', review: 'Review', ad: 'Ad comment' }
export const SENT: Record<Sentiment, string> = { positive: 'Positive', neutral: 'Neutral', negative: 'Negative' }
const TYPE_ICON: Record<ConvType, typeof Mail> = { comment: MessageSquare, dm: Mail, mention: AtSign, review: Star, ad: Megaphone }
const SENT_ICON: Record<Sentiment, typeof Smile> = { positive: Smile, neutral: Meh, negative: Frown }

/** What it is: a public comment, a private message, a review… Information, so text and icon, no fill. */
export const Kind = ({ t }: { t: ConvType }) => { const I = TYPE_ICON[t]; return <span className="ib-kind"><I size={14} aria-hidden />{TYPE_LABEL[t]}</span> }
/** How it feels: the mood's colour on its icon and word. */
export const Mood = ({ s }: { s: Sentiment }) => { const I = SENT_ICON[s]; return <span className={`ib-mood ${s}`}><I size={14} aria-hidden />{SENT[s]}</span> }

/** What a conversation needs: send what Nova is sure of, check the passage she doubts, decide what she never answers. */
export type Need = 'ready' | 'check' | 'call' | 'yours' | 'claire' | 'team'
export const flagsOf = (c: Conversation) => (c.draft ?? []).filter((x): x is Exclude<typeof x, string> => typeof x !== 'string')
export const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
export const needOf = (c: Conversation): Need => c.assignee && TEAMMATES.includes(c.assignee) && c.status !== 'claire' ? 'team' : c.status === 'claire' ? 'claire' : c.status === 'takeover' ? 'yours' : c.status === 'escalated' ? 'call' : flagsOf(c).length ? 'check' : 'ready'
export const NEED_RANK: Record<Need, number> = { call: 0, yours: 1, check: 2, ready: 3, claire: 4, team: 5 }
export const lastText = (c: Conversation) => c.messages.filter(m => m.from === 'them').slice(-1)[0]?.text ?? ''
/** Why Nova stops on an escalation, in a few words: the Playbook rule, else the topic. */
export const reasonOf = (c: Conversation) => gist(c.rules?.[0] ?? cap((c.note ?? 'A topic Nova never answers herself').split(' · ')[0]), 8)

/**
 * The conversation to answer first (matrix §15 hierarchy): an escalation before anything else, then the furthest past its
 * target, then the longest wait. Nothing past its target and no escalation: none is set apart.
 */
export function leadOf(s: State, list: Conversation[], now: number) {
  const over = (c: Conversation) => { const w = waitOf(s, c, now); return w ? w.waited - w.target : -Infinity }
  return list
    .filter(c => needOf(c) === 'call' || waitOf(s, c, now)?.over)
    .sort((a, b) => Number(needOf(b) === 'call') - Number(needOf(a) === 'call') || over(b) - over(a))[0]
}

/** How long the customer has waited on the team, named in words, red once past the target for its type. */
export function WaitTag({ c, fallback }: { c: Conversation; fallback?: boolean }) {
  const { s } = useStore()
  const now = useNow(30_000)
  const w = waitOf(s, c, now)
  if (!w) return fallback ? <span className="mono faint ib-time">{hhmm(c.at)}</span> : null
  return <span className={`ib-wait ${w.over ? 'over' : ''}`} title={`Waiting since ${hhmm(w.since)} · ${dur(w.target)} target`}>Waiting {dur(w.waited)}{w.over ? ` · over ${dur(w.target)}` : ''}</span>
}

/** Nova's (or a teammate's) reply, previewed on the row in the replier's colour. */
export function ReplyLine({ by = 'nova', children }: { by?: 'nova' | string; children: ReactNode }) {
  return <p className="ib-said">{by === 'nova' ? <AgentAvatar agent="nova" mono size={16} title="Nova" /> : <SocialAvatar name={by} size={16} />}<span className="ib-said-text">{children}</span></p>
}

/** The words that made Nova escalate, marked in the customer's message. */
export function Trigger({ text, words }: { text: string; words: string }) {
  const i = text.toLowerCase().indexOf(words.toLowerCase())
  if (i < 0) return <>{text}</>
  return <>{text.slice(0, i)}<mark className="ib-trigger">{text.slice(i, i + words.length)}</mark>{text.slice(i + words.length)}</>
}

/** Why Nova escalated: the rule, what matched and where, who the fan is, what she won't do. */
export function WhyEscalated({ c, fan }: { c: Conversation; fan?: string }) {
  const rule = c.rules?.[0]
  const open = PUBLIC.includes(c.type)
  return (
    <ul className="ib-why" aria-label="Why Nova escalated">
      {rule && <li><b>Rule</b><span>{rule}</span></li>}
      {c.trigger && <li><b>Why</b><span>“{c.trigger}” in {open ? `a public ${c.type}` : c.type === 'dm' ? 'a DM' : `a ${c.type}`}</span></li>}
      {fan && <li><b>Who</b><span>{fan}</span></li>}
      {open && <li><b>Never</b><span>Refunds or liability in public. The answer goes by DM.</span></li>}
    </ul>
  )
}

const dayStart = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }

/** Today in numbers: what came in (per hour, per network), how fast first replies went out against their target. */
export function dayStats(s: State, all: Conversation[], now: number) {
  const from = dayStart(now)
  const today = all.filter(c => c.at >= from && c.at <= now)
  const hours = Array.from({ length: new Date(now).getHours() + 1 }, () => 0)
  for (const c of today) hours[new Date(c.at).getHours()]++
  const nets = new Map<Network, number>()
  for (const c of today) nets.set(c.network, (nets.get(c.network) ?? 0) + 1)
  // First replies sent today, each against the target of its type; a conversation waiting past its target counts as missed.
  const gaps = all.flatMap(c => {
    const q = c.messages.find(m => m.from === 'them')
    const a = q && c.messages.find(m => m.from !== 'them' && m.at >= q.at && !m.undone)
    return q && a && a.at >= from ? [{ gap: a.at - q.at, ok: a.at - q.at <= (s.inbox.targets?.[c.type] ?? 0) * 60_000 }] : []
  })
  const late = all.filter(c => waitOf(s, c, now)?.over).length
  const sorted = gaps.map(g => g.gap).sort((a, b) => a - b)
  return {
    total: today.length,
    hours,
    nets: [...nets.entries()].sort((a, b) => b[1] - a[1]),
    alone: today.filter(c => c.status === 'auto').length,
    onTarget: gaps.length + late ? Math.round((gaps.filter(g => g.ok).length / (gaps.length + late)) * 100) : 100,
    median: sorted.length ? sorted[Math.floor(sorted.length / 2)] : undefined,
  }
}

/** For the rows of the other states: the latest answer (Nova's, or a person's), to show on the row. */
export function lastAnswer(c: Conversation) {
  if (!waitingOn(c)) return [...c.messages].reverse().find(m => m.from !== 'them' && !m.undone && m.text.trim())
}
