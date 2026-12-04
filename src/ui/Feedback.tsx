import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Check, TriangleAlert, Undo2, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useNow, useStore } from '../app/store'
import { left } from '../app/time'
import { useTheme } from '../app/theme'
import { Btn, fromDock, Pill } from './index'

/**
 * Feedback after an action: one dock, one place, two states (matrix §7).
 * The dock floats at the bottom centre of the main column. While rows are selected it carries the BulkBar;
 * after an action of yours it turns into the notice (s.notice, from notify): what happened, Undo, the seconds left.
 * The notice stays 10 s, paused while hovered or focused; the journal entry behind its Undo stays undoable 10 min,
 * from the bell and Activity. Only InlineConfirm (a deletion for good) and Reopen (a dismissed row) stay where the action is.
 */
const DockCtx = createContext<{ slot: HTMLElement | null; hold: (on: boolean) => void }>({ slot: null, hold: () => undefined })
export const useDock = () => useContext(DockCtx)

/** Mounted once, in Shell, around the main column. `children` is the column itself. */
export function ActionDock({ children }: { children: ReactNode }) {
  const { s, d } = useStore()
  const nav = useNavigate()
  const now = useNow(1000)
  const [slot, setSlot] = useState<HTMLDivElement | null>(null)
  const [bars, setBars] = useState(0)
  const hold = useCallback((on: boolean) => setBars(n => n + (on ? 1 : -1)), [])
  const panel = useRef<HTMLDivElement>(null)
  // The dock takes the other theme's tokens: dark on the light app, light on the dark one, so it never blends in.
  const [theme] = useTheme()

  const n = s.notice
  const shown = !bars && n && (n.held !== undefined || n.until > now) ? n : undefined
  const on = bars > 0 || !!shown

  // The list under the dock keeps room for it: its last row never sits under the dock.
  useLayoutEffect(() => {
    const el = panel.current
    const root = document.documentElement
    if (!el) return
    const set = () => root.style.setProperty('--dock-space', `${el.offsetHeight ? el.offsetHeight + 16 : 0}px`)
    const ro = new ResizeObserver(set)
    ro.observe(el)
    set()
    return () => { ro.disconnect(); root.style.removeProperty('--dock-space') }
  }, [])

  // ⌘Z / Ctrl+Z undoes the notice on screen, unless you're typing.
  const undo = shown?.undo
  useEffect(() => {
    if (!undo) return
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'z') return
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable="true"]')) return
      // A screen with its own edit history (the Video editor) marks itself `data-own-undo`: ⌘Z is its own there.
      if (document.querySelector('[data-own-undo]')) return
      e.preventDefault()
      d({ type: 'core/undo', id: undo })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, d])

  const holdNotice = (o: boolean) => {
    const el = panel.current
    // Leaving with the pointer while the focus is still inside (or the reverse) keeps it paused.
    if (!o && el && (el.matches(':hover') || el.contains(document.activeElement))) return
    d({ type: 'core/holdNotice', on: o })
  }
  const drop = () => d({ type: 'core/dropNotice' })

  return (
    <DockCtx.Provider value={{ slot, hold }}>
      {children}
      <div className="action-dock" onPointerDownCapture={e => fromDock.add(e.nativeEvent)} onFocusCapture={e => fromDock.add(e.nativeEvent)}>
        <div ref={panel} className={`dock-panel ${on ? 'on' : ''}`} data-theme={theme === 'dark' ? 'light' : 'dark'}
          onMouseEnter={shown ? () => holdNotice(true) : undefined} onMouseMove={shown && shown.held === undefined ? () => holdNotice(true) : undefined} onMouseLeave={shown ? () => holdNotice(false) : undefined}
          onFocus={shown ? () => holdNotice(true) : undefined} onBlur={shown ? () => setTimeout(() => holdNotice(false)) : undefined}>
          <div ref={setSlot} className="dock-slot" />
          {/* Always in the page, so screen readers hear each new notice. The dock never takes the focus. */}
          <div className="dock-live" role="status" aria-live="polite">
            {shown && (
              <div className="dock-notice">
                <Check size={16} className="dock-check" aria-hidden />
                <p>{shown.text}</p>
                {shown.link && <Btn size="sm" variant="ghost" onClick={() => { nav(shown.link!.to); drop() }}>{shown.link.label}</Btn>}
                {shown.undo && <Btn size="sm" onClick={() => d({ type: 'core/undo', id: shown.undo! })}><Undo2 size={14} />Undo</Btn>}
                <span className="left">{left(shown.held !== undefined ? now + shown.held : shown.until, now)}</span>
                <Btn size="sm" variant="ghost" icon aria-label="Dismiss" onClick={drop}><X size={14} /></Btn>
              </div>
            )}
          </div>
        </div>
      </div>
    </DockCtx.Provider>
  )
}

/** Says what can't be taken back (paid spend, permanent deletion) before it happens. */
export function InlineConfirm({ children, confirm, onConfirm, onCancel, danger }: { children: ReactNode; confirm: string; onConfirm: () => void; onCancel: () => void; danger?: boolean }) {
  return (
    <div className="inline-confirm" role="alertdialog" aria-label={confirm}>
      <TriangleAlert size={14} aria-hidden />
      <p>{children}</p>
      <Btn size="xs" variant="ghost" onClick={onCancel}>Cancel</Btn>
      <Btn size="xs" variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>{confirm}</Btn>
    </div>
  )
}

/** A one-click dismissal that can be taken back: the state, then Undo to bring the buttons back. */
export const Reopen = ({ label = 'Dismissed', onUndo }: { label?: string; onUndo: () => void }) => (
  <span className="row tight nowrap"><Pill>{label}</Pill><button type="button" className="link-btn t-sm" onClick={onUndo}>Undo</button></span>
)

/** A number in a chip. Tinted only when it means "needs you". */
export const CountBadge = ({ n, needs, label }: { n: number; needs?: boolean; label?: string }) => (
  <span className={`count-badge ${needs ? 'needs' : ''}`} aria-label={label}>{n}</span>
)
