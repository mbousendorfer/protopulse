import { Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import type { EvidenceItem, PlanItem } from '../../app/types'
import { useStore } from '../../app/store'
import { Net } from '../../ui'
import { StackBar } from '../../ui/charts'
import { Metrics } from '../../ui/ObjectPanel'
import Photo from '../../ui/Photo'
import { SocialAvatar } from '../../ui/SocialAvatar'
import { Kind, lastText, WaitTag } from '../inbox/parts'

const TONE = { ok: 'var(--ok)', caution: 'var(--caution)', alert: 'var(--alert)' } as const

/** The proof on a card, each item as the object it is: a conversation reads like an Inbox row, numbers are named. */
export function EvidenceList({ items }: { items: EvidenceItem[] }) {
  const { s } = useStore()
  return (
    <ul className="ev-list">
      {items.map((x, i) => {
        if (x.kind === 'conv') {
          const c = s.inbox.convs.find(c => c.id === x.id)
          if (!c) return null
          return (
            <li key={x.id} className="ev-conv">
              <SocialAvatar name={c.author} network={c.network} size={32} />
              <div className="ev-main">
                <p className="ev-head">
                  <Link to={`/inbox/${c.id}`} className="ev-who">{c.author}</Link>
                  <Kind t={c.type} />
                  {c.stars ? <span className="ib-stars" aria-label={`${c.stars} of 5 stars`}>{'★'.repeat(c.stars)}<span>{'★'.repeat(5 - c.stars)}</span></span> : null}
                </p>
                <p className="ev-quote">“{lastText(c) || c.messages[0]?.text}”</p>
              </div>
              <span className="ev-side">{x.note ? <span className="ev-note">{x.note}</span> : <WaitTag c={c} fallback />}</span>
            </li>
          )
        }
        if (x.kind === 'stats') return <li key={i} className="ev-block"><Metrics items={x.tiles.map(t => ({ label: t.label, value: t.value, note: t.sub }))} /></li>
        if (x.kind === 'split') return (
          <li key={i} className="ev-block">
            <p className="ev-label">{x.label}</p>
            <StackBar parts={x.parts.map(p => ({ label: p.label, value: p.value, color: p.tone ? TONE[p.tone] : 'var(--ink-3)' }))} format={v => String(v)} />
          </li>
        )
        if (x.kind === 'person') return (
          <li key={i} className="ev-conv">
            <SocialAvatar name={x.name} network={x.network} size={32} />
            <div className="ev-main"><p className="ev-head"><b>{x.name}</b></p><p className="ev-quote">{x.note}</p></div>
            <b className="ev-side num">{x.value}</b>
          </li>
        )
        return <li key={i} className="ev-fact"><ShieldCheck size={16} aria-hidden />{x.text}</li>
      })}
    </ul>
  )
}

/** Ideas of a plan, each with its network, like the calendar shows them. */
export function PlanItems({ items }: { items: PlanItem[] }) {
  return (
    <ul className="ev-list">
      {items.map(x => (
        <li key={x.network + x.title} className="ev-idea">
          <Net n={x.network} size={20} />
          <span className="ev-idea-title">{x.title}</span>
          {x.media && <span className="ev-thumb"><Photo name={x.media} /></span>}
        </li>
      ))}
    </ul>
  )
}
