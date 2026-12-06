import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Undo2 } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import { groupOf } from '../../app/reducer'
import { Btn, PageHead } from '../../ui'
import Detail from './Detail'
import { AllClear, Progress, Row } from './Desk'
import { byPriority, useHandoffActions } from './parts'
import './desk.css'
import './today.css'
import './focus.css'

/** Full screen, one Needs-you item at a time. Decision keys live in Detail; this handles moving and undo. */
export default function Focus() {
  const { s } = useStore()
  const nav = useNavigate()
  const act = useHandoffActions()
  const queue = useMemo(() => s.handoffs.filter(h => !h.lane && groupOf(h) === 'need').sort(byPriority), [s.handoffs])
  const [currentId, setCurrentId] = useState<string | undefined>(queue[0]?.id)
  const doneAtStart = useRef(s.desk.done.length)
  const total = useRef(queue.length)
  const handled = s.desk.done.length - doneAtStart.current
  total.current = Math.max(total.current, handled + queue.length)

  const idx = Math.max(0, queue.findIndex(h => h.id === currentId))
  const h = queue.find(x => x.id === currentId) ?? queue[Math.min(idx, queue.length - 1)]
  useEffect(() => { if (h && h.id !== currentId) setCurrentId(h.id) }, [h, currentId])

  const undo = () => {
    const last = s.desk.done[0]
    if (!last || handled <= 0) return
    act.restore(last.h)
    setCurrentId(last.h.id)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target instanceof Element ? e.target : null
      if (t?.closest('input, textarea, [role="dialog"]')) return
      const k = e.key.toLowerCase()
      if ((e.metaKey || e.ctrlKey) && k === 'z') { e.preventDefault(); undo(); return }
      if (e.metaKey || e.ctrlKey || e.altKey) return
      // Esc leaves Focus only when the card is idle; in Edit, Reject or Snooze it just steps back.
      if (k === 'escape' && document.querySelector('.detail')?.getAttribute('data-mode') === 'idle') { nav('/'); return }
      if (k === 'j' || k === 'arrowdown') { e.preventDefault(); setCurrentId(queue[Math.min(queue.length - 1, idx + 1)]?.id) }
      if (k === 'k' || k === 'arrowup') { e.preventDefault(); setCurrentId(queue[Math.max(0, idx - 1)]?.id) }
      if (k === 'z') { e.preventDefault(); undo() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const now = useNow(60000)
  const oldest = queue.length ? Math.min(...queue.map(x => x.at)) : undefined
  const next = queue[idx + 1]?.id

  return (
    <div className="focus">
      {/* The page head (matrix §2): back to the Desk (Esc), the session's progress, Undo (Z, ⌘Z): Focus has no dock. */}
      <div className="focus-top">
        <PageHead title="Focus" back={{ to: '/', label: 'Desk' }} meta={[<Progress key="p" done={handled} total={total.current} oldest={oldest} now={now} />]}>
          <Btn variant="ghost" onClick={undo} disabled={handled <= 0} kbd="Z"><Undo2 size={14} aria-hidden />Undo</Btn>
        </PageHead>
      </div>

      {!h ? (
        <div className="focus-summary"><AllClear action={<Btn variant="primary" onClick={() => nav('/')}>Back to the Desk</Btn>} /></div>
      ) : (
        <div className="review card focus-body" data-open="true">
          <nav className="review-list" aria-label="Queue">
            <ul className="day-rows">
              {queue.map(x => <Row key={x.id} e={{ key: x.id, group: 'need', h: x }} now={now} active={x.id === h.id} onClick={() => setCurrentId(x.id)} />)}
            </ul>
          </nav>
          <section className="review-pane">
            <Detail key={h.id} h={h} big docked position={`${idx + 1} of ${queue.length}`} onSkip={next ? () => setCurrentId(next) : undefined}
              onSettled={() => setCurrentId(queue[idx + 1]?.id ?? queue[idx - 1]?.id)} />
          </section>
        </div>
      )}
    </div>
  )
}
