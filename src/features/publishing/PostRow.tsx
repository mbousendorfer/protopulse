import type { ReactNode } from 'react'
import { CircleAlert, Pause, PenLine, TriangleAlert, UserRound } from 'lucide-react'
import { useStore } from '../../app/store'
import { hhmm } from '../../app/time'
import { NETWORK_LABEL } from '../../data/agents'
import type { Post, PostStatus } from '../../data/publishing'
import { Meta, Net, Pill } from '../../ui'
import { AgentAvatar } from '../../ui/Avatar'
import { DecisionRow } from '../../ui/Decisions'
import { SelectBox } from '../../ui/Selection'
import { STATUS_LABEL, postTone } from './labels'
import { accountById } from './accounts'
import { WINDOW_TOPIC } from './window'

/*
 * A post, drawn two ways only (matrix §4): `PostRow` in the lists (drafts, queues, plan) and `PostChip` in the calendar's
 * cells (week and month). Both name the status with the same map (`postTone`), and only when it asks something of Sam.
 */

/** The statuses a chip names: they ask something of Sam. The rest is the post itself. */
export const NAMED: PostStatus[] = ['needs', 'failed', 'paused', 'draft', 'unapproved']
const ICON: Partial<Record<PostStatus, typeof Pause>> = { needs: CircleAlert, failed: TriangleAlert, paused: Pause, draft: PenLine, unapproved: UserRound }

export const PostPill = ({ status }: { status: PostStatus }) => <Pill tone={postTone(status)}>{STATUS_LABEL[status]}</Pill>

/** One row of a post list: lead (select box, check or network), the words as the open link, one `Meta` line, status, actions. */
export function PostRow({ lead, text, line, onOpen, meta, status, acts, struck }: {
  lead: ReactNode; text: ReactNode; line?: ReactNode; onOpen?: () => void; meta: ReactNode[]; status?: ReactNode; acts?: ReactNode; struck?: boolean
}) {
  return (
    <DecisionRow lead={lead}
      title={onOpen ? <button type="button" className="link-title pub-row-title" onClick={onOpen}>{text}</button> : <span className={struck ? 'pub-struck' : undefined}>{text}</span>}
      line={line} detail={<Meta items={meta} />}
      acts={<>{status}{acts}</>} />
  )
}

const k = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `${n}`)
/** The head of a post's note, before its first colon or full stop (« X refused it »). */
const noteHead = (t: string) => t.split(/[:.](?:\s|$)/)[0]

/** The one line under a post's words: why it needs a look, how it did, or what Atlas changed. Never all three. */
export function postLine(p: Post): { text: string; kind: 'reason' | 'stats' | 'atlas' } | undefined {
  // The gist only (« X refused it », « Missing visual »): the whole reason is in the post's panel, one click away.
  if (p.note && (p.status === 'needs' || p.status === 'failed' || p.status === 'unapproved' || p.status === 'paused')) return { text: noteHead(p.status === 'paused' ? p.note.replace(/^Paused:\s*/, 'During ') : p.note), kind: 'reason' }
  if (p.stats) return { text: `${k(p.stats.reach)} reach · ${p.stats.er}% engagement`, kind: 'stats' }
  const moved = p.note?.match(/^Moved from (\S+) to \S+ by Atlas/)
  if (moved) return { text: `Moved by Atlas from ${moved[1]}`, kind: 'atlas' }
}

export const PostLine = ({ p }: { p: Post }) => {
  const line = postLine(p)
  return line ? <span className={`cal-post-line ${line.kind}`}>{line.kind === 'atlas' && <AgentAvatar agent="atlas" mono size={16} />}{line.text}</span> : null
}

/**
 * A post in a calendar cell. `month`: one line (network, time, words, the status icon in its tone). Week: when and where,
 * the words, the status only when it asks something, then one line if there's something to know. Drag it to move it.
 */
export function PostChip({ p, onOpen, month, checked = false, anySelected = false, onToggle }: { p: Post; onOpen: () => void; month?: boolean; checked?: boolean; anySelected?: boolean; onToggle?: (shift: boolean) => void }) {
  const { s } = useStore()
  const named = NAMED.includes(p.status)
  const label = `Preview ${NETWORK_LABEL[p.network]} ${hhmm(p.at)}${named ? `, ${STATUS_LABEL[p.status].toLowerCase()}` : ''}: ${p.text}`
  if (month) {
    const I = ICON[p.status]
    return (
      <button type="button" className="cal-mini" data-tone={postTone(p.status)} onClick={onOpen} aria-label={label}>
        <Net n={p.network} /><span className="mono">{hhmm(p.at)}</span><span className="cal-mini-text">{p.text}</span>{I && <I size={12} className="cal-mini-flag" aria-hidden />}
      </button>
    )
  }
  const going = s.handoffs.find(h => h.topic === WINDOW_TOPIC && h.ref === p.id)
  const draggable = p.status !== 'published'
  return (
    <article className={`cal-post ${p.status === 'draft' ? 'draft' : ''} ${checked ? 'pub-picked' : ''}`} data-tone={postTone(p.status)} draggable={draggable} title={draggable ? 'Drag it to another day to move it' : undefined}
      onDragStart={e => { e.dataTransfer.setData('text/post', p.id); e.dataTransfer.effectAllowed = 'move' }}>
      {onToggle && <span className="pub-chip-check"><SelectBox checked={checked} visible={anySelected} onToggle={onToggle} label={`Select the ${NETWORK_LABEL[p.network]} post at ${hhmm(p.at)}`} /></span>}
      <button type="button" className="cal-post-btn" onClick={e => (onToggle && (e.shiftKey || anySelected) ? onToggle(e.shiftKey) : onOpen())} aria-label={label}>
        <span className="cal-post-top">
          <Net n={p.network} /><span className="mono">{hhmm(p.at)}</span>
          {p.account && <span className="cal-acc">{accountById(p.account).name.replace(/^Fernway /, '')}</span>}
        </span>
        <span className="cal-post-text">{p.text}</span>
        {/* The status is named only when it asks something of Sam; its reason follows on the same line. */}
        {(named || going) && <span className="cal-post-state">{named && <PostPill status={p.status} />}{going && <Pill tone="caution">{going.title.split(':')[0]}</Pill>}</span>}
        <PostLine p={p} />
      </button>
    </article>
  )
}
