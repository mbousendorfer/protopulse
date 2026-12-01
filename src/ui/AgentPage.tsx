import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import type { AgentId } from '../app/types'
import { Btn, Kbd, Mark } from './index'
import './agent-page.css'

/*
 * The one layout every agent page shares (01/12):
 *   PageHead → AgentBrief (the agent's day: one sentence + up to 3 figures) → NeedsStack (what waits on you, one card at a
 *   time, in a darker band) → the module's own workspace (Tabs + content).
 * One brief, one pile, one card type (NeedCard).
 */

export type BriefStat = {
  label: string
  value: ReactNode
  /** Short word after the value: « on target », « scheduled ». */
  unit?: ReactNode
  /** One line under the value. `late` turns it red: it is the line that says something is overdue. */
  sub?: ReactNode
  late?: boolean
  /** A spark or a small chart, right of the value. */
  viz?: ReactNode
}

/** The agent's day at a glance: its own sentence, then at most three figures, each named in text. */
export function AgentBrief({ agent, say, stats }: { agent: AgentId; say: ReactNode; stats: BriefStat[] }) {
  return (
    <section className="card agent-brief" aria-label="Today" style={{ ['--brief-cols' as string]: stats.length }}>
      <div className="agent-brief-say"><Mark agent={agent} size="lg" /><p>{say}</p></div>
      {stats.slice(0, 3).map(st => (
        <div key={st.label} className="agent-brief-stat">
          <span className="agent-brief-k">{st.label}</span>
          <span className="agent-brief-v"><b className="num">{st.value}</b>{st.unit && <span className="agent-brief-unit">{st.unit}</span>}{st.viz && <span className="agent-brief-viz">{st.viz}</span>}</span>
          {st.sub && <span className={`agent-brief-sub ${st.late ? 'late' : ''}`}>{st.sub}</span>}
        </div>
      ))}
    </section>
  )
}

/**
 * What waits on you, decided on the spot. Each child is a `DecisionRow` (ui/Decisions). The first `limit` show, the rest
 * behind « Show all ». `action` is the one bulk action of the head (e.g. « Approve 6 ready »). Nothing waiting: one line.
 */
export function NeedsYou({ rows, action, limit = 5, empty = 'Nothing needs you right now.', title = 'Needs you' }: {
  rows: ReactNode[]; action?: ReactNode; limit?: number; empty?: ReactNode; title?: ReactNode
}) {
  const [all, setAll] = useState(false)
  const shown = all ? rows : rows.slice(0, limit)
  return (
    <section className="card agent-needs" aria-label="Needs you">
      <header className="agent-needs-head">
        <h2>{title}</h2><span className="num agent-needs-n">{rows.length}</span>
        <span className="spacer" />
        {rows.length > 0 && action}
      </header>
      {rows.length
        ? <ul className="agent-needs-rows">{shown}</ul>
        : <p className="agent-needs-empty">{empty}</p>}
      {rows.length > limit && (
        <button type="button" className="link-btn agent-needs-more" onClick={() => setAll(a => !a)}>
          {all ? 'Show less' : `Show all ${rows.length}`}
        </button>
      )}
    </section>
  )
}

/**
 * One thing waiting on you, in full: who / what (head), the thing itself (children: the message, the post, the clip, the
 * chart), why the agent stopped (why), and the decision in the tray: `main` = the recommended decision (one primary),
 * `alt` = the other ways out (Take over, Ask Claire, Snooze…) under a line, `open` = where to see it in full (right).
 */
export function NeedCard({ lead, title, meta, aside, why, children, main, alt, open }: {
  lead?: ReactNode; title: ReactNode; meta?: ReactNode; aside?: ReactNode; why?: ReactNode; children?: ReactNode
  main: ReactNode; alt?: ReactNode; open?: ReactNode
}) {
  return (
    <article className="card need-card">
      <header className="need-card-head">
        {lead && <span className="need-card-lead">{lead}</span>}
        <div className="need-card-who">
          <h2>{title}</h2>
          {meta && <p className="need-card-meta">{meta}</p>}
        </div>
        {aside && <span className="need-card-aside">{aside}</span>}
      </header>
      {children && <div className="need-card-body">{children}</div>}
      {why && <p className="need-card-why">{why}</p>}
      <section className="decide" aria-label="Your decision">
        <div className="decide-main">{main}</div>
        {(alt || open) && <div className="decide-alt">{alt && <span className="decide-or">Or</span>}{alt}<span className="spacer" />{open}</div>}
      </section>
    </article>
  )
}

export type StackItem = { key: string; card: ReactNode }

/** The pile's order: kept as it was, items gone dropped, new ones at the back. */
export function syncPile(prev: string[], keys: string[]) {
  const live = new Set(keys)
  const kept = prev.filter(k => live.has(k))
  return [...kept, ...keys.filter(k => !kept.includes(k))]
}

/**
 * Needs you as a pile, in a darker band across the page: one card on screen (centred), the next ones peeking behind.
 * Decide on the card (its tray, or A for its primary), or pass it: Skip (J) sends it to the back, Previous (K) brings
 * the last one back. Deciding removes the item from `items`, so the next card comes up by itself.
 */
export function NeedsStack({ items, action, hidden, empty = 'Nothing needs you right now.', title = 'Needs you' }: {
  items: StackItem[]; action?: ReactNode; hidden?: boolean; empty?: ReactNode; title?: ReactNode
}) {
  const keys = items.map(i => i.key)
  const [pile, setPile] = useState(keys)
  const [seen] = useState(() => new Set(keys))
  const sig = keys.join('|')
  useEffect(() => { keys.forEach(k => seen.add(k)); setPile(p => syncPile(p, keys)) }, [sig]) // eslint-disable-line react-hooks/exhaustive-deps
  const byKey = new Map(items.map(i => [i.key, i]))
  const shown = pile.filter(k => byKey.has(k))
  const front = byKey.get(shown[0] ?? '')
  const total = Math.max(seen.size, shown.length)
  const done = total - shown.length

  const [out, setOut] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const back = () => setPile(p => (p.length > 1 ? [p[p.length - 1], ...p.slice(0, -1)] : p))
  // Skip: the card slides off to the left, then goes under the pile.
  const pass = () => {
    if (shown.length < 2 || out) return
    setOut(true)
    window.setTimeout(() => { setPile(p => [...p.filter(k => k !== shown[0]), shown[0]]); setOut(false) }, 240)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target instanceof Element ? e.target : null
      if (hidden || !front || e.defaultPrevented || t?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], [role="menu"]') || e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (k === 'j') { e.preventDefault(); pass() }
      else if (k === 'k') { e.preventDefault(); back() }
      else if (k === 'a') { const b = cardRef.current?.querySelector<HTMLButtonElement>('.decide-main .btn'); if (b) { e.preventDefault(); b.click() } }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    // Hidden, not unmounted, while an item is open: closing it comes back to the same card.
    <section className="needs-band" hidden={hidden} aria-label={typeof title === 'string' ? title : 'Needs you'}>
      <div className="needs-stack">
        <header className="needs-stack-top">
          <h2>{title}</h2>
          {front && <span className="num needs-stack-count" aria-live="polite">{done + 1} of {total}</span>}
          {front && <span className="needs-stack-bar" aria-hidden><i style={{ transform: `scaleX(${done / Math.max(1, total)})` }} /></span>}
          <span className="spacer" />
          {front && action}
        </header>
        {front ? <>
          <div className="needs-stack-pile">
            {shown.slice(1, 3).map((k, i) => <div key={k} className={`card needs-stack-ghost g${i + 1}`} aria-hidden />).reverse()}
            <div key={front.key} ref={cardRef} className={`needs-stack-front ${out ? 'out' : ''}`}>{front.card}</div>
          </div>
          <nav className="needs-stack-nav" aria-label="Move through Needs you">
            <Btn size="sm" variant="ghost" onClick={back} disabled={shown.length < 2} kbd="K"><ArrowLeft size={14} />Previous</Btn>
            <Btn size="sm" variant="ghost" onClick={pass} disabled={shown.length < 2} kbd="J">Skip</Btn>
            <span className="faint t-sm needs-stack-hint"><Kbd>A</Kbd> takes the first decision</span>
          </nav>
        </> : <p className="needs-stack-empty">{empty}</p>}
      </div>
    </section>
  )
}
