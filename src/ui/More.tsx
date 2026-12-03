import { useRef, useState, type ReactNode } from 'react'
import { BookOpen, Link2 } from 'lucide-react'
import { Confidence, Pop, Sheet } from './index'
import { AgentAvatar } from './Avatar'
import { AGENTS, agentName } from '../data/agents'
import type { AgentId } from '../app/types'

/**
 * Text levels (PROMPT §10, matrix §13): what isn't needed to understand or decide leaves the screen and stays one click away.
 * `MoreInfo`: a link at the end of the visible line opens a side panel with the full reasoning, proof, rule or history.
 * `InfoPop`: a link opens a small popover with a definition, a source or the breakdown of a number.
 * `Why`: every « Why? » opens the same rich popover: who says it, then the full reasoning, proof, rules and sources.
 */
export function MoreInfo({ label = 'More info', title, children, footer }: { label?: ReactNode; title: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  // The Sheet is controlled, so focus goes back to the link by hand when it closes.
  const change = (o: boolean) => { setOpen(o); if (!o) setTimeout(() => trigger.current?.focus()) }
  return (
    <>
      <button ref={trigger} type="button" className="link-btn t-sm" aria-haspopup="dialog" onClick={e => { e.stopPropagation(); setOpen(true) }}>{label}</button>
      <Sheet open={open} onOpenChange={change} title={title} footer={footer}>{children}</Sheet>
    </>
  )
}

export function InfoPop({ label, children, align = 'start' }: { label: ReactNode; children: ReactNode; align?: 'start' | 'end' | 'center' }) {
  return (
    <Pop align={align} trigger={<button type="button" className="link-btn t-sm" onClick={e => e.stopPropagation()}>{label}</button>}>
      <div className="t-sm">{children}</div>
    </Pop>
  )
}

/** A « Why? » can carry more than text: facts as label / value rows, the Playbook rules applied, the sources, the confidence. */
export type WhyFact = { label: ReactNode; value: ReactNode }

export function Why({ agent, title = 'Why?', label = 'Why?', children, facts, rules, sources, confidence, align = 'start' }: {
  agent?: AgentId | 'claire'; title?: ReactNode; label?: ReactNode; children?: ReactNode; align?: 'start' | 'end' | 'center'
  facts?: WhyFact[]; rules?: string[]; sources?: { label: string; from?: string }[]; confidence?: number
}) {
  return (
    <Pop align={align} className="why-pop" trigger={<button type="button" className="link-btn t-sm" onClick={e => e.stopPropagation()}>{label}</button>}>
      {/* Brandbook: the agent says who (32px wash tile, name, department in its ink), never a band; the rest is ADS. */}
      {agent && <div className="why-pop-who">
        <AgentAvatar agent={agent} size={32} />
        <div><b>{agentName(agent)}</b><span style={{ color: `var(--a-${agent}-ink)` }}>{agent === 'claire' ? 'Head of Brand' : AGENTS.find(a => a.id === agent)?.dept}</span></div>
      </div>}
      <div className="why-pop-body t-sm">
        <b className="why-pop-title">{title}</b>
        {children}
        {!!facts?.length && <dl className="why-facts">{facts.map((f, i) => <div key={i}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>}
        {!!confidence && <Confidence v={confidence} />}
        {!!rules?.length && <div className="why-rules"><BookOpen size={14} aria-hidden /><span>Playbook: {rules.map(r => `“${r}”`).join(' · ')}</span></div>}
      </div>
      {!!sources?.length && <div className="why-sources"><Link2 size={14} aria-hidden /><ul aria-label="Sources">{sources.map(x => <li key={x.label}>{x.from ? `${x.from}: ` : ''}{x.label}</li>)}</ul></div>}
    </Pop>
  )
}
