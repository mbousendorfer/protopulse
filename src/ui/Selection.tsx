import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, X } from 'lucide-react'
import { Btn, Menu, type MenuItem } from './index'
import { useDock } from './Feedback'

/**
 * Multi-select for any list. Shift-click selects a range, Esc clears.
 * The selection drops ids that leave the list, and resets when `resetKey` changes (view, filters).
 */
export function useSelection(ids: string[], resetKey?: string) {
  const [sel, setSel] = useState<Set<string>>(new Set())
  const anchor = useRef<string | null>(null)
  useEffect(() => { setSel(new Set()); anchor.current = null }, [resetKey])
  useEffect(() => { setSel(prev => { const keep = new Set([...prev].filter(id => ids.includes(id))); return keep.size === prev.size ? prev : keep }) }, [ids])

  const toggle = useCallback((id: string, shift?: boolean) => {
    setSel(prev => {
      const next = new Set(prev)
      if (shift && anchor.current && ids.includes(anchor.current)) {
        const [a, b] = [ids.indexOf(anchor.current), ids.indexOf(id)].sort((x, y) => x - y)
        ids.slice(a, b + 1).forEach(x => next.add(x))
      } else if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
    anchor.current = id
  }, [ids])

  const all = ids.length > 0 && ids.every(id => sel.has(id))
  const api = useMemo(() => ({
    selected: sel,
    count: sel.size,
    has: (id: string) => sel.has(id),
    toggle,
    toggleAll: () => setSel(all ? new Set() : new Set(ids)),
    all,
    some: sel.size > 0 && !all,
    clear: () => setSel(new Set()),
    set: (xs: string[]) => setSel(new Set(xs)),
  }), [sel, toggle, all, ids])

  useEffect(() => {
    if (!sel.size) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !(e.target instanceof Element && e.target.closest('[role="dialog"]'))) setSel(new Set()) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sel.size])
  return api
}

export type Selection = ReturnType<typeof useSelection>

/** A row checkbox: visible on hover, always visible once anything is selected. */
export function SelectBox({ checked, onToggle, label, visible }: { checked: boolean; onToggle: (shift: boolean) => void; label: string; visible?: boolean }) {
  return (
    <label className={`select-box ${checked || visible ? 'on' : ''}`} onClick={e => e.stopPropagation()}>
      <input type="checkbox" className="check" checked={checked} aria-label={label}
        onChange={() => undefined} onClick={e => { e.stopPropagation(); onToggle(e.shiftKey) }} />
    </label>
  )
}

/** "Select all" for a list header, with the mixed state. */
export function SelectAll({ sel, label = 'Select all' }: { sel: Selection; label?: string }) {
  return (
    <label className="select-box on" title={label}>
      <input type="checkbox" className="check" aria-label={label} checked={sel.all} ref={el => { if (el) el.indeterminate = sel.some }} onChange={sel.toggleAll} />
    </label>
  )
}

/**
 * One bulk action. `items`: a menu (Assign ▾, Label ▾); in More it is flattened into a section, ADS has no nested menu.
 * `note`: why some of the selection is left out, said on screen under the actions.
 */
export type BulkAction = {
  label: ReactNode; onRun?: () => void; primary?: boolean; note?: string; disabled?: boolean; icon?: ReactNode
  items?: MenuItem[]; danger?: boolean; title?: string
  /** A ready-made trigger shown while the action is visible (a popover such as Label, with its New label field); `items` stand in for it in More. */
  control?: ReactNode
  /** A routine list CTA: blue. Without it the primary is orange (an agent's work, Approve, Send). */
  blue?: boolean
}

const MAX_VISIBLE = 3
const plain = (x: ReactNode) => (typeof x === 'string' ? x : '')

/**
 * The selection toolbar. It shows in the dock (ActionDock), at the bottom of the main column, never in the list:
 * the count, one primary action, at most 3 others, the rest in More, then × to clear. Below 480 px: the primary and More.
 * `children`: extra controls after the visible actions (rare; prefer an action with `items`).
 */
export function BulkBar({ count, noun = 'selected', actions, onClear, children }: { count: number; noun?: string; actions: BulkAction[]; onClear: () => void; children?: ReactNode }) {
  const { slot, hold } = useDock()
  const narrow = useNarrow()
  const on = count > 0
  useLayoutEffect(() => { if (!on) return; hold(true); return () => hold(false) }, [on, hold])
  if (!on) return null
  const primary = actions.find(a => a.primary)
  const rest = actions.filter(a => a !== primary)
  const visible = narrow ? [] : rest.slice(0, MAX_VISIBLE)
  const more = narrow ? rest : rest.slice(MAX_VISIBLE)
  const moreItems: MenuItem[] = more.flatMap((a, i): MenuItem[] => a.items
    ? [...(i > 0 ? ['sep' as const] : []), { heading: plain(a.label) || 'More' }, ...a.items]
    : [{ label: a.danger ? <span className="danger-ink">{a.label}</span> : a.label, icon: a.icon, disabled: a.disabled, onSelect: () => a.onRun?.() }])
  const btn = (a: BulkAction, i: number, variant: 'primary' | 'ghost') => a.control ? <span key={i} className="contents">{a.control}</span> : a.items
    ? <Menu key={i} align="start" trigger={<Btn size="sm" variant={variant} className={variant === 'primary' && a.blue ? 'blue' : ''} disabled={a.disabled} title={a.title}>{a.icon}{a.label}<ChevronDown size={12} /></Btn>} items={a.items} />
    : <Btn key={i} size="sm" variant={variant} className={variant === 'primary' && a.blue ? 'blue' : a.danger ? 'danger' : ''} disabled={a.disabled} title={a.title} onClick={a.onRun}>{a.icon}{a.label}</Btn>
  const notes = actions.filter(a => a.note)
  const bar = (
    <div className="dock-bar" role="toolbar" aria-label={`${count} ${noun}: actions`}>
      <div className="dock-bar-row">
        <b className="num dock-count">{count} {noun}</b>
        {primary && btn(primary, -1, 'primary')}
        {visible.map((a, i) => btn(a, i, 'ghost'))}
        {!narrow && children}
        {moreItems.length > 0 && <Menu align="end" trigger={<Btn size="sm" variant="ghost">More<ChevronDown size={12} /></Btn>} items={moreItems} />}
        <span className="spacer" />
        <Btn size="sm" variant="ghost" icon aria-label="Clear selection" onClick={onClear}><X size={14} /></Btn>
      </div>
      {/* Why some items are skipped is said on screen, not in a tooltip. */}
      {notes.map((a, i) => <p key={i} className="bulk-note">{a.note}</p>)}
    </div>
  )
  return slot ? createPortal(bar, slot) : bar
}

/** Below 480 px the dock keeps only the primary action and More. */
function useNarrow() {
  const q = '(max-width: 480px)'
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches)
  useEffect(() => {
    const m = window.matchMedia?.(q)
    if (!m) return
    const on = () => setNarrow(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return narrow
}
