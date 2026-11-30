import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { ArrowLeft, Send, Undo2 } from 'lucide-react'
import { useStore } from '../../app/store'
import type { Conversation } from '../../data/inbox'
import { Btn, Kbd } from '../../ui'
import { FeaturedConv, needOf, syncPile } from './parts'

const FLING = 120
const OUT_MS = 240

/**
 * Needs you as a pile: one conversation on screen, the next ones peeking behind. Decide on the card (its buttons, or A / E),
 * or pass it: Skip, J, or a swipe either way sends it to the back. A swipe never sends a reply.
 */
export function NeedsStack({ list, lead, hidden, onOpen }: { list: Conversation[]; lead?: Conversation; hidden?: boolean; onOpen: (c: Conversation, edit?: boolean) => void }) {
  const { s, d } = useStore()
  const ids = useMemo(() => (lead ? [lead.id, ...list.filter(c => c.id !== lead.id).map(c => c.id)] : list.map(c => c.id)), [list, lead])
  // Every id the pile has held since the page opened: the progress counts against it, and an Undo is recognised by it.
  const [seen] = useState(() => new Set(ids))
  const [pile, setPile] = useState<string[]>(ids)
  useEffect(() => {
    const before = new Set(seen)
    ids.forEach(id => seen.add(id))
    setPile(p => syncPile(p, ids, before))
  }, [ids, seen])

  const byId = new Map(list.map(c => [c.id, c]))
  const shown = pile.filter(id => byId.has(id))
  const front = byId.get(shown[0] ?? '')
  const total = seen.size
  const done = total - shown.length
  const ready = list.filter(c => needOf(c) === 'ready')

  const [dx, setDx] = useState(0)
  const [out, setOut] = useState<0 | 1 | -1>(0)
  const start = useRef<number | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  const skip = () => setPile(p => (p.length > 1 ? [...p.slice(1), p[0]] : p))
  const back = () => setPile(p => (p.length > 1 ? [p[p.length - 1], ...p.slice(0, -1)] : p))
  const fling = (dir: 1 | -1) => {
    if (shown.length < 2) { setDx(0); return }
    setOut(dir)
    window.setTimeout(() => { skip(); setOut(0); setDx(0) }, OUT_MS)
  }

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest('button, a, input, textarea, [role="menu"]')) return
    start.current = e.clientX
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent<HTMLDivElement>) => { if (start.current !== null) setDx(e.clientX - start.current) }
  const up = () => {
    if (start.current === null) return
    start.current = null
    if (Math.abs(dx) > FLING) fling(dx > 0 ? 1 : -1)
    else setDx(0)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target instanceof Element ? e.target : null
      if (hidden || e.defaultPrevented || t?.closest('input, textarea, [contenteditable="true"], [role="dialog"], [role="menu"]') || e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (k === 'j' || k === 'arrowright') { e.preventDefault(); fling(-1) }
      else if (k === 'k' || k === 'arrowleft') { e.preventDefault(); back() }
      else if (k === 'a') { e.preventDefault(); cardRef.current?.querySelector<HTMLButtonElement>('.ib-feature-acts .btn.primary')?.click() }
      else if (k === 'e' && front?.draft?.length) { e.preventDefault(); onOpen(front, true) }
      else if (k === 'z' && s.inbox.undo) { e.preventDefault(); d({ type: 'inbox/undo' }) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!front) return null
  const style = out ? undefined : dx ? { transform: `translateX(${dx}px) rotate(${dx / 24}deg)` } : undefined
  return (
    // Hidden, not unmounted, while a conversation is open: closing it comes back to the same card.
    <section className="ib-stack-wrap" hidden={hidden} aria-label="Needs you, one at a time">
      <div className="ib-stack-top">
        <span className="num ib-stack-count" aria-live="polite">{done + 1} of {total}</span>
        <span className="ib-stack-bar" aria-hidden><i style={{ transform: `scaleX(${done / Math.max(1, total)})` }} /></span>
        <span className="spacer" />
        {s.inbox.undo && <Btn size="sm" variant="ghost" onClick={() => d({ type: 'inbox/undo' })} kbd="Z"><Undo2 size={14} />Undo</Btn>}
        {ready.length > 1 && <Btn size="sm" onClick={() => d({ type: 'inbox/bulk', ids: ready.map(c => c.id), op: 'approve' })}><Send size={14} />Send all {ready.length} ready</Btn>}
      </div>
      <div className="ib-stack">
        {shown.slice(1, 3).map((id, i) => <div key={id} className={`card ib-stack-ghost g${i + 1}`} aria-hidden />).reverse()}
        <div key={front.id} ref={cardRef} className={`ib-stack-front ${start.current !== null ? 'dragging' : ''} ${out ? (out > 0 ? 'out-right' : 'out-left') : ''}`} style={style}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <FeaturedConv c={front} onOpen={edit => onOpen(front, edit)} />
        </div>
      </div>
      <div className="ib-stack-nav">
        <Btn size="sm" variant="ghost" onClick={back} disabled={shown.length < 2} kbd="K"><ArrowLeft size={14} />Previous</Btn>
        <Btn size="sm" variant="ghost" onClick={() => fling(-1)} disabled={shown.length < 2} kbd="J">Skip</Btn>
        <span className="faint t-sm ib-stack-hint"><Kbd>A</Kbd> send · <Kbd>E</Kbd> edit · swipe to skip</span>
      </div>
    </section>
  )
}
