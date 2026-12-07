import { useState, type MouseEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, ChevronDown, Clock, UserRound } from 'lucide-react'
import type { Decision, Handoff } from '../app/types'
import { useStore } from '../app/store'
import { agentName } from '../data/agents'
import { DAY, MIN } from '../app/time'
import { now as appTime } from '../app/core'
import { approverOf } from '../features/settings/team'
import { Btn, Mark, Menu, MoreMenu, Suggests, type MenuItem } from './index'
import './decisions.css'

/**
 * One decision: who, what, why in one line, and the decision itself on the right. `detail` folds under the line (proof).
 * `onOpen`: the title becomes the open link and a click anywhere else on the row opens it too. `selected`: the row is in
 * the selection (`--signal-wash`). `id`: an anchor other parts of the page scroll and move focus to.
 */
export function DecisionRow({ lead, title, line, acts, detail, onOpen, selected, id }: {
  lead: ReactNode; title: ReactNode; line?: ReactNode; acts: ReactNode; detail?: ReactNode; onOpen?: () => void; selected?: boolean; id?: string
}) {
  // Clicks on the row's own controls, and on menus portalled out of it (React still bubbles them here), don't open it.
  const rowClick = onOpen && ((e: MouseEvent<HTMLLIElement>) => {
    const t = e.target as Element
    if (e.currentTarget.contains(t) && !t.closest('button, a, input, label, textarea, [role="menuitem"]')) onOpen()
  })
  return (
    <li className={`dec-row ${selected ? 'on' : ''}`} id={id} tabIndex={id ? -1 : undefined} data-open={onOpen ? '' : undefined} onClick={rowClick}>
      <span className="dec-lead">{lead}</span>
      <div className="dec-main">
        <p className="dec-title">{onOpen ? <button type="button" className="link-title" onClick={onOpen}>{title}</button> : title}</p>
        {line && <p className="dec-line">{line}</p>}
        {detail}
      </div>
      <div className="dec-acts">{acts}</div>
    </li>
  )
}

/** When a card can come back: the Desk's Snooze choices, shared by every tray that can snooze a Desk card. */
export const SNOOZE = (now: number) => {
  const d = new Date(now)
  const at = (day: number, h: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + day, h, 0).getTime()
  return [
    { label: 'in 1 hour', until: now + 60 * MIN },
    { label: d.getHours() < 14 ? 'this afternoon (14:00)' : 'this evening (18:00)', until: d.getHours() < 14 ? at(0, 14) : at(0, 18) },
    { label: 'tomorrow 08:00', until: at(1, 8) },
    { label: 'next Monday 08:00', until: at(((8 - d.getDay()) % 7) || 7, 8) },
  ].filter(x => x.until > now && x.until < now + 8 * DAY)
}

/**
 * The decision on one Desk card, on a department row (matrix §14): the agent's recommended answer is the one visible
 * button; the other answers, Reject and « Review on Desk » sit in one « More » menu. Same verbs as the Desk, same
 * `core/resolve`, so a card decides the same way wherever it shows. `primary` renames the approve button.
 */
export function CardActs({ h, primary }: { h: Handoff; primary?: ReactNode }) {
  const { d } = useStore()
  const nav = useNavigate()
  const [answer, setAnswer] = useState('')
  const resolve = (decision: Decision) => d({ type: 'core/resolve', id: h.id, decision })
  const opts = h.options ?? []
  const rec = Math.max(0, opts.findIndex(o => o.recommended))
  // The menu keeps the tray's groups (matrix §18): the agent's other suggestions under its name, then your answers
  // (« I'll handle it myself », Reject last), then where to go.
  const others = opts.map((o, i) => ({ o, i })).filter(x => x.i !== rec)
  const sugg = others.filter(x => !x.o.self)
  const answers: MenuItem[] = [
    ...others.filter(x => x.o.self).map(({ o, i }) => ({ label: o.label, onSelect: () => resolve({ kind: 'option', index: i, option: o.label }) })),
    ...(!h.field && h.kind !== 'news' && h.kind !== 'promotion' ? [{ label: 'Reject', onSelect: () => resolve({ kind: 'reject', reason: 'Not now' }) }] : []),
  ]
  const more: MenuItem[] = [
    ...(sugg.length ? [{ heading: `${agentName(h.agent)} suggests` }, ...sugg.map(({ o, i }) => ({ label: o.label, icon: <Mark agent={h.agent} />, onSelect: () => resolve({ kind: 'option', index: i, option: o.label }) }))] : []),
    ...(answers.length ? [...(sugg.length ? ['sep' as const] : []), ...answers] : []),
    ...(sugg.length || answers.length ? ['sep' as const] : []),
    { label: 'Review on Desk', onSelect: () => nav(`/?card=${h.id}`) },
  ]
  const menu = <MoreMenu items={more} aria-label={`More for ${h.title}`} />
  if (h.field && !opts.length) return <>
    <form className="dec-answer" onSubmit={e => { e.preventDefault(); if (answer.trim()) resolve({ kind: 'answer', text: answer.trim() }) }}>
      <input className="input" aria-label={h.field.label} placeholder={h.field.placeholder} value={answer} onChange={e => setAnswer(e.target.value)} />
      <Btn size="sm" type="submit" disabled={!answer.trim()}>Send</Btn>
    </form>
    {menu}
  </>
  return <>
    {opts.length
      ? <Btn size="sm" className="suggested" title={`${opts[rec].recommended ? 'Recommended' : 'Suggested'} by ${agentName(h.agent)}`} onClick={() => resolve({ kind: 'option', index: rec, option: opts[rec].label })}><Mark agent={h.agent} />{opts[rec].label}</Btn>
      : <Btn size="sm" className="suggested" title={`Suggested by ${agentName(h.agent)}`} onClick={() => resolve({ kind: 'approve' })}><Mark agent={h.agent} />{primary ?? 'Approve'}</Btn>}
    {menu}
  </>
}

/**
 * The same decision as `CardActs`, laid out for a `NeedCard` tray: `main` = what the agent suggests, under its name (the
 * recommended option first, the other options after; or Approve, renamed by `primary`), or the answer field;
 * `alt` = the standing ways out (« I'll handle it myself », Reject); `open` = « Review on Desk ». One place for every
 * agent page, so a Desk card decides the same way on all of them.
 */
export function useHandoffTray(h: Handoff, { primary }: { primary?: ReactNode } = {}) {
  const { s, d } = useStore()
  const nav = useNavigate()
  const [answer, setAnswer] = useState('')
  const resolve = (decision: Decision) => d({ type: 'core/resolve', id: h.id, decision })
  const opts = h.options ?? []
  const rec = Math.max(0, opts.findIndex(o => o.recommended))
  const pick = (i: number) => resolve({ kind: 'option', index: i, option: opts[i].label })
  const main = opts.length ? (
      <Suggests agent={h.agent}>
        <Btn variant="primary" onClick={() => pick(rec)}>{opts[rec].label}</Btn>
        {opts.map((o, i) => i === rec || o.self ? null : <Btn key={o.label} size="sm" onClick={() => pick(i)}>{o.label}</Btn>)}
      </Suggests>
    ) : h.field ? (
      <form className="need-answer" onSubmit={e => { e.preventDefault(); if (answer.trim()) resolve({ kind: 'answer', text: answer.trim() }) }}>
        <input className="input" aria-label={h.field.label} placeholder={h.field.placeholder} value={answer} onChange={e => setAnswer(e.target.value)} />
        <Btn variant="primary" type="submit" disabled={!answer.trim()}>Send</Btn>
      </form>
    ) : <Suggests agent={h.agent}><Btn variant="primary" onClick={() => resolve({ kind: 'approve' })}>{primary ?? 'Approve'}</Btn></Suggests>
  // Your other answers, Reject last; then put it off or hand it on, as on the Desk (matrix §18 « Action groups »).
  const self = opts.map((o, i) => i === rec || !o.self ? null : <Btn key={o.label} size="sm" onClick={() => pick(i)}>{o.label}</Btn>).filter(Boolean)
  // Same gates as the Desk tray: no Reject on news or an autonomy request, no Snooze / Ask Claire on news or once it waits on Claire.
  const rejectable = !h.field && h.kind !== 'news' && h.kind !== 'promotion'
  const alt = self.length || rejectable ? <>{self}{rejectable && <Btn size="sm" onClick={() => resolve({ kind: 'reject', reason: 'Not now' })}>Reject</Btn>}</> : undefined
  const later = h.kind === 'news' || h.lane === 'claire' ? undefined : <>
    <Menu align="start" trigger={<Btn size="sm"><Clock size={14} aria-hidden />Snooze<ChevronDown size={12} aria-hidden /></Btn>}
      items={SNOOZE(appTime(s)).map(o => ({ label: o.label, onSelect: () => d({ type: 'core/snooze', id: h.id, until: o.until, label: o.label }) }))} />
    {approverOf(s).status === 'active' && <Btn size="sm" onClick={() => d({ type: 'core/askClaire', id: h.id })} title="If Claire approves, it goes out"><UserRound size={14} aria-hidden />Ask Claire</Btn>}
  </>
  const open = <Btn size="sm" variant="ghost" onClick={() => nav(`/?card=${h.id}`)}><ArrowUpRight size={14} aria-hidden />Review on Desk</Btn>
  return { main, alt, later, open }
}
