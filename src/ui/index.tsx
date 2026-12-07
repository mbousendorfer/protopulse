import { forwardRef, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import * as DM from '@radix-ui/react-dropdown-menu'
import * as Dialog from '@radix-ui/react-dialog'
import * as Tooltip from '@radix-ui/react-tooltip'
import * as Popover from '@radix-ui/react-popover'
import { Link, type LinkProps } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, ChartLine, Check, ChevronDown, ChevronUp, CircleHelp, Flame, Image as ImageIcon, Megaphone, MessageCircle, Radar, Search, ShieldCheck, Lightbulb, Star, Target, TrendingUp, TriangleAlert, X } from 'lucide-react'
import { AgentAvatar } from './Avatar'
import { Glyph, ROUND } from './SocialAvatar'
import { EmptyScene, type EmptyKind } from './Illustrations'
import type { AgentId, Flagged, Network } from '../app/types'
import { NETWORK_LABEL, agentName } from '../data/agents'
import './list.css'

/* ---------- Buttons ---------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'xs' | 'sm' | 'md'
  icon?: boolean
  kbd?: string
}
export const Btn = forwardRef<HTMLButtonElement, BtnProps>(function Btn({ variant = 'secondary', size = 'md', icon, kbd, className = '', children, ...rest }, ref) {
  const cls = ['btn', variant !== 'secondary' && variant, size !== 'md' && size, icon && 'icon', className].filter(Boolean).join(' ')
  return (
    <button ref={ref} type="button" className={cls} aria-keyshortcuts={kbd} title={kbd && !rest.title ? `Shortcut: ${kbd}` : rest.title} {...rest}>
      {children}
      {kbd && <Kbd>{kbd}</Kbd>}
    </button>
  )
})

/** A navigation that looks like a button (matrix §1): same variants and sizes as `Btn`, rendered as a router link. */
export function BtnLink({ variant = 'secondary', size = 'md', className = '', ...rest }: LinkProps & { variant?: BtnProps['variant']; size?: BtnProps['size'] }) {
  return <Link className={['btn', variant !== 'secondary' && variant, size !== 'md' && size, className].filter(Boolean).join(' ')} {...rest} />
}

export const Kbd = ({ children }: { children: ReactNode }) => <kbd className="kbd">{children}</kbd>

/* ---------- Identity ---------- */
const MARK_PX = { sm: 22, md: 28, lg: 44, xl: 96 } as const
/** `signature`: play the mark's entrance once on mount (profile header). Nothing moves under reduced motion. */
export function Mark({ agent, size, state, signature }: { agent: AgentId | 'claire'; size?: 'md' | 'lg' | 'xl'; state?: 'on' | 'paused' | 'off'; signature?: boolean }) {
  const name = agentName(agent)
  return (
    <span className={`mark ${size ?? ''} ${signature ? 'sig' : ''}`} aria-label={name} title={name} role="img">
      <AgentAvatar agent={agent} size={MARK_PX[size ?? 'sm']} />
      {state && <span className={`state ${state}`} aria-hidden />}
    </span>
  )
}

/**
 * What an agent suggests, told apart from the actions that are always there: the agent's mark and « Nova suggests » on one
 * line, its suggested actions under it (the recommended one as the primary). Standing actions (Edit, Reject, Snooze,
 * Ask Claire, Take over, Skip, Open, Discuss) never go in here. `label` swaps the verb (« Nova asks »).
 */
export function Suggests({ agent, label, children }: { agent: AgentId; label?: ReactNode; children: ReactNode }) {
  const head = label ?? `${agentName(agent)} suggests`
  return (
    <div className="suggests" role="group" aria-label={typeof head === 'string' ? head : `${agentName(agent)} suggests`}>
      <p className="suggests-head"><Mark agent={agent} />{head}</p>
      <div className="suggests-acts">{children}</div>
    </div>
  )
}

/** A network, shown as its own icon (name in the tooltip and for screen readers). */
export const Net = ({ n, size = 18 }: { n: Network; size?: number }) => (
  <span className="net" role="img" title={NETWORK_LABEL[n]} aria-label={NETWORK_LABEL[n]} style={{ width: size, height: size, borderRadius: ROUND[n] ?? '50%' }}>
    <Glyph n={n} />
  </span>
)

/** A tinted tile with an icon that says what kind of item this is. Colour = the agent who raised it. */
export function TopicIcon({ agent, kind, topic, size = 30, icon }: { agent: AgentId | 'claire'; kind?: string; topic?: string; size?: number; icon?: typeof Lightbulb }) {
  const t = `${kind ?? ''} ${topic ?? ''}`.toLowerCase()
  const I = icon ?? (/promotion|autonomy/.test(t) ? ShieldCheck : /rule|playbook/.test(t) ? BookOpen : /news/.test(t) ? TrendingUp
    : /complaint|refund|reply|question|intent|order|status/.test(t) ? MessageCircle : /review/.test(t) ? Star
    : /press|safety|creator/.test(t) ? Megaphone : /plan|cadence|slot|pillar/.test(t) ? CalendarDays
    : /trend/.test(t) ? Flame : /competitor/.test(t) ? Radar : /anomaly|spike|boost|report/.test(t) ? ChartLine
    : /campaign/.test(t) ? Target : /visual|post|recycle|counter|hook|draft/.test(t) ? ImageIcon
    : /failed/.test(t) ? TriangleAlert : /info|missing/.test(t) ? CircleHelp : Lightbulb)
  return (
    <span className="topic-icon" aria-hidden style={{ width: size, height: size, background: `var(--a-${agent}-wash)`, color: `var(--a-${agent}-ink)` }}>
      <I size={Math.round(size * 0.53)} strokeWidth={2} />
    </span>
  )
}

export const Avatar = ({ name }: { name: string }) => (
  <span className="avatar" aria-hidden>{name.replace(/^@/, '').split(/[\s._]+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('')}</span>
)

/* ---------- Status ---------- */
export const Pill = ({ tone, dot, children }: { tone?: 'alert' | 'caution' | 'ok'; dot?: boolean; children: ReactNode }) => (
  <span className={`pill ${tone ?? ''}`}>{dot && <span className="dot" aria-hidden />}{children}</span>
)

export const Confidence = ({ v }: { v: number }) => (
  <span className={`conf ${v < 70 ? 'low' : ''}`} title={`${v}% confident`}>
    {v}% confident <i style={{ ['--v' as string]: `${v}%` }} aria-hidden />
  </span>
)

export const Delta = ({ v, down, invert }: { v: string; down?: boolean; invert?: boolean }) => {
  const bad = invert ? !down : down
  return <span className={`delta ${bad ? 'down' : 'up'}`}>{v}</span>
}

/* ---------- Text with uncertain spans ---------- */
export function FlagText({ parts }: { parts: Flagged[] }) {
  return (
    <>
      {parts.map((p, i) => typeof p === 'string' ? <span key={i}>{p}</span> : (
        <Tip key={i} label={p.note}><span className="flag" tabIndex={0} data-flag>{p.text}</span></Tip>
      ))}
    </>
  )
}

/* ---------- Controls ---------- */
export function Seg<T extends string>({ name, value, options, onChange, size, label }: {
  name: string; value: T; options: { value: T; label: ReactNode; disabled?: boolean }[]; onChange: (v: T) => void; size?: 'sm'; label: string
}) {
  return (
    <div className={`seg ${size ?? ''}`} role="radiogroup" aria-label={label}>
      {options.map(o => (
        <label key={o.value}>
          <input type="radio" name={name} value={o.value} checked={value === o.value} disabled={o.disabled} onChange={() => onChange(o.value)} />
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  )
}

export function Switch({ checked, onChange, label, hideLabel, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; hideLabel?: boolean; disabled?: boolean }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)} />
      <span className="track" aria-hidden />
      <span className={hideLabel ? 'sr-only' : ''}>{label}</span>
    </label>
  )
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { value: T; label: ReactNode; count?: number }[] }) {
  const strip = useRef<HTMLDivElement>(null)
  // On a phone the strip scrolls sideways: keep the current tab in view (horizontally only, the page doesn't move).
  useEffect(() => {
    const el = strip.current, t = el?.querySelector<HTMLElement>('.tab.active')
    if (!el || !t) return
    const tr = t.getBoundingClientRect(), sr = el.getBoundingClientRect()
    el.scrollLeft += tr.right > sr.right ? tr.right - sr.right : tr.left < sr.left ? tr.left - sr.left : 0
  }, [value])
  return (
    <div className="tabs" role="tablist" ref={strip}>
      {items.map(it => (
        <button key={it.value} role="tab" aria-selected={value === it.value} className={`tab ${value === it.value ? 'active' : ''}`} onClick={() => onChange(it.value)}>
          {it.label}{it.count !== undefined && <span className="count">{it.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Filters<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: { value: T; label: ReactNode; count?: number }[]; label: string }) {
  return (
    <div className="filters" role="group" aria-label={label}>
      {items.map(it => (
        <button key={it.value} className="filter" aria-pressed={value === it.value} onClick={() => onChange(it.value)}>
          {it.label}{it.count !== undefined && <span className="count">{it.count}</span>}
        </button>
      ))}
    </div>
  )
}

/* ---------- Floating ---------- */
export function Tip({ label, children, side = 'top' }: { label: ReactNode; children: ReactNode; side?: 'top' | 'bottom' | 'left' | 'right' }) {
  return (
    <Tooltip.Root delayDuration={250}>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content className="tip" side={side} sideOffset={6}>{label}</Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

/**
 * Pointer and focus events that started in the action dock. It floats over open sheets: using its Undo must not
 * close them. Marked at the source because on touch Radix checks "outside" on click, once Undo has re-rendered the dock.
 */
export const fromDock = new WeakSet<Event>()
const keepForDock = (e: CustomEvent<{ originalEvent: Event }>) => { if (fromDock.has(e.detail.originalEvent)) e.preventDefault() }

/** `hint`: a short value on the right (count, date). `desc`: one line of context under the label. `checked`: the current choice. `danger`: a sensitive action (red). */
export type MenuItem = { label: ReactNode; onSelect: () => void; hint?: ReactNode; desc?: ReactNode; icon?: ReactNode; disabled?: boolean; danger?: boolean; checked?: boolean } | 'sep' | { heading: string }
export function Menu({ trigger, items, align = 'end' }: { trigger: ReactNode; items: MenuItem[]; align?: 'start' | 'end' | 'center' }) {
  return (
    <DM.Root>
      <DM.Trigger asChild>{trigger}</DM.Trigger>
      <DM.Portal>
        <DM.Content className="menu" align={align} sideOffset={4} collisionPadding={8}>
          {items.map((it, i) => it === 'sep' ? <DM.Separator key={i} className="menu-sep" />
            : 'heading' in it ? <DM.Label key={i} className="menu-label">{it.heading}</DM.Label>
            : <DM.Item key={i} className={`menu-item${it.danger ? ' danger' : ''}${it.checked ? ' on' : ''}`} disabled={it.disabled} onSelect={it.onSelect}>
              {it.icon}{it.desc ? <span className="menu-text">{it.label}<span className="desc">{it.desc}</span></span> : it.label}
              {it.hint && <span className="hint">{it.hint}</span>}{it.checked && <Check size={14} className="menu-check" aria-label="Current" />}
            </DM.Item>)}
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  )
}

export function Pop({ trigger, children, align = 'end', open, onOpenChange, className }: { trigger: ReactNode; children: ReactNode; align?: 'start' | 'end' | 'center'; open?: boolean; onOpenChange?: (o: boolean) => void; className?: string }) {
  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className={`pop ${className ?? ''}`} align={align} sideOffset={6} collisionPadding={16}>{children}</Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

/**
 * A side sheet. Object sheets (matrix §16) also pass `meta` (a " · " line under the title), `status` (a Pill),
 * `tools` (the object's standing actions, before ✕) and `nav` (previous / next object, ‹ › and J / K).
 */
export function Sheet({ open, onOpenChange, title, children, footer, wide, head, meta, status, tools, nav }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean; head?: ReactNode
  meta?: ReactNode[]; status?: ReactNode; tools?: ReactNode; nav?: { prev?: () => void; next?: () => void; noun?: string }
}) {
  const shown = meta?.filter(Boolean) ?? []
  const keys = (e: React.KeyboardEvent) => {
    if (!nav || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]')) return
    if (e.key === 'j' && nav.next) { e.preventDefault(); nav.next() }
    if (e.key === 'k' && nav.prev) { e.preventDefault(); nav.prev() }
  }
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className={`sheet ${wide ? 'wide' : ''}`} aria-describedby={undefined} onKeyDown={keys} onPointerDownOutside={keepForDock} onInteractOutside={keepForDock}>
          <div className={`sheet-head ${shown.length ? 'obj' : ''}`}>
            {head}
            <div className="sheet-title">
              <div className="sheet-title-row">
                <Dialog.Title asChild><h2>{title}</h2></Dialog.Title>
                {status}
              </div>
              {shown.length > 0 && <p className="sheet-meta">{shown.map((m, i) => <span key={i}>{m}</span>)}</p>}
            </div>
            <div className="sheet-tools">
              {nav && <>
                <Tip label={<>Previous {nav.noun ?? 'item'} <Kbd>K</Kbd></>}><Btn variant="ghost" icon size="sm" aria-label={`Previous ${nav.noun ?? 'item'}`} disabled={!nav.prev} onClick={nav.prev}><ChevronUp size={16} /></Btn></Tip>
                <Tip label={<>Next {nav.noun ?? 'item'} <Kbd>J</Kbd></>}><Btn variant="ghost" icon size="sm" aria-label={`Next ${nav.noun ?? 'item'}`} disabled={!nav.next} onClick={nav.next}><ChevronDown size={16} /></Btn></Tip>
                <span className="sheet-tools-sep" aria-hidden />
              </>}
              {tools}
              <Dialog.Close asChild><Btn variant="ghost" icon size="sm" aria-label="Close"><X size={16} /></Btn></Dialog.Close>
            </div>
          </div>
          <div className="sheet-body">{children}</div>
          {footer && <div className="sheet-foot">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function Modal({ open, onOpenChange, title, children, footer }: { open: boolean; onOpenChange: (o: boolean) => void; title: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="modal" aria-describedby={undefined} onPointerDownOutside={keepForDock} onInteractOutside={keepForDock}>
          <div className="sheet-head">
            <Dialog.Title asChild><h2>{title}</h2></Dialog.Title>
            <Dialog.Close asChild><Btn variant="ghost" icon size="sm" aria-label="Close"><X size={16} /></Btn></Dialog.Close>
          </div>
          <div className="sheet-body">{children}</div>
          {footer && <div className="sheet-foot">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/* ---------- Layout ---------- */
/**
 * The page header (matrix §2): one h1 per page, actions on the right. An object page (a campaign, an event, a clip, a
 * report, an agent) also passes `back` (the parent list), `lead` (its thumbnail or avatar), `meta` (a « · » line) and
 * `status` (one Pill); the module's tabs are not shown under it.
 */
export function PageHead({ title, lede, children, agent, back, lead, meta, status }: {
  title: ReactNode; lede?: ReactNode; children?: ReactNode; agent?: AgentId
  back?: { to: string; label: ReactNode }; lead?: ReactNode; meta?: ReactNode[]; status?: ReactNode
}) {
  return (
    <header className="page-head">
      <div className="who">
        {agent && <Mark agent={agent} size="lg" />}
        {lead}
        <div className="page-title">
          {back && <Link className="page-back" to={back.to}><ArrowLeft size={14} aria-hidden />{back.label}</Link>}
          <div className="page-title-row"><h1>{title}</h1>{status}</div>
          {meta && <Meta items={meta} />}
          {lede && <p>{lede}</p>}
        </div>
      </div>
      {children && <div className="row">{children}</div>}
    </header>
  )
}

/** A section of a page or a sheet (matrix §5): its title, a count, one action on the right. */
export function SectionHead({ title, count, action, as: H = 'h2', id }: { title: ReactNode; count?: ReactNode; action?: ReactNode; as?: 'h2' | 'h3' | 'h4'; id?: string }) {
  return (
    <div className="section-head">
      <H className="section-title flush" id={id}>{title}{count !== undefined && <span className="section-count num">{count}</span>}</H>
      {action && <div className="section-acts">{action}</div>}
    </div>
  )
}

/** Metadata (matrix §6): items joined by « · », empty ones dropped. */
export function Meta({ items, className = '' }: { items: ReactNode[]; className?: string }) {
  const shown = items.filter(m => m !== false && m !== null && m !== undefined && m !== '')
  return shown.length ? <p className={`meta ${className}`}>{shown.map((m, i) => <span key={i}>{m}</span>)}</p> : null
}

/** `inline`: inside a section or a panel, one muted line, no scene (matrix §8). */
export function Empty({ icon, title, body, action, scene, inline }: { icon?: ReactNode; title: string; body?: ReactNode; action?: ReactNode; scene?: EmptyKind; inline?: boolean }) {
  if (inline) return <p className="empty-line"><span>{title}{body && <> {body}</>}</span>{action}</p>
  return (
    <div className="empty">
      <EmptyScene kind={scene ?? (icon ? 'quiet' : 'search')} />
      <h3>{title}</h3>
      {body && <p>{body}</p>}
      {action}
    </div>
  )
}

export const Thinking = ({ label }: { label: string }) => (
  <span className="thinking" role="status"><span className="spin" aria-hidden /><span>{label}</span></span>
)

/* ---------- Metrics (matrix §17) ---------- */
export type MetricItem = { label: ReactNode; value: ReactNode; note?: ReactNode; delta?: ReactNode }
/** A named number: its name above, the value, an optional delta and one line of comparison. `lg` in a brief or overview. */
export const Metric = ({ label, value, note, delta, size }: MetricItem & { size?: 'lg' }) => (
  <div className={`metric ${size ?? ''}`}>
    <dt>{label}</dt>
    <dd><span className="metric-v"><b className="num">{value}</b>{delta}</span>{note && <span className="metric-note">{note}</span>}</dd>
  </div>
)
export const Metrics = ({ items, size }: { items: MetricItem[]; size?: 'lg' }) => (
  <dl className="metrics">{items.map((m, i) => <Metric key={typeof m.label === 'string' ? m.label : i} {...m} size={size} />)}</dl>
)

/** Progress toward a goal: a bar, an optional target tick. The value is always also said in text next to it. */
export function Meter({ value, max = 100, target, tone, label }: { value: number; max?: number; target?: number; tone?: 'ok' | 'caution' | 'alert'; label: string }) {
  const at = (v: number) => `${Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100))}%`
  return (
    <span className={`meter ${tone ?? ''}`} role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <i style={{ width: at(value) }} />
      {target !== undefined && <b style={{ left: at(target) }} aria-hidden />}
    </span>
  )
}

/* ---------- Menus and fields ---------- */
/** « More ▾ »: a ghost button with its label and a chevron, never an icon-only chevron (matrix §9). `label` names what it holds. */
export function MoreMenu({ items, label = 'More', align = 'end', size = 'sm', ...rest }: { items: MenuItem[]; label?: ReactNode; align?: 'start' | 'end' | 'center'; size?: 'xs' | 'sm' | 'md'; 'aria-label'?: string }) {
  return <Menu align={align} items={items} trigger={<Btn size={size} variant="ghost" aria-label={rest['aria-label']}>{label}<ChevronDown size={12} aria-hidden /></Btn>} />
}

/**
 * The trigger that looks like a select (matrix §3): a value and a chevron. `Select` uses it; pass it to a `Pop` or a grouped
 * `Menu` when the choice needs more than a list of values (a filter popover, views with headings).
 */
export const SelectBtn = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { block?: boolean; invalid?: boolean }>(function SelectBtn({ block, invalid, className = '', children, ...rest }, ref) {
  return (
    <button ref={ref} type="button" className={['select-btn', block && 'block', invalid && 'invalid', className].filter(Boolean).join(' ')} aria-invalid={invalid || undefined} {...rest}>
      {children}<ChevronDown size={14} aria-hidden />
    </button>
  )
})

/** One value out of several (matrix §3): a button that says the value, a menu with the current one ticked. Never a native select. */
export function Select<T extends string>({ value, options, onChange, label, placeholder, block, id, invalid, align = 'start' }: {
  value: T | null; options: readonly { value: T; label: ReactNode; hint?: ReactNode }[]; onChange: (v: T) => void; label: string
  placeholder?: ReactNode; block?: boolean; id?: string; invalid?: boolean; align?: 'start' | 'end'
}) {
  const cur = options.find(o => o.value === value)
  return (
    <Menu align={align} items={options.map(o => ({ label: o.label, hint: o.hint, checked: o.value === value, onSelect: () => onChange(o.value) }))} trigger={
      <SelectBtn id={id} block={block} invalid={invalid} aria-label={id ? undefined : label}>
        <span className={cur ? 'select-v' : 'select-ph'}>{cur?.label ?? placeholder ?? label}</span>
      </SelectBtn>
    } />
  )
}

/** A labelled field: label, control, then its error or its hint (matrix §8). Pass the control's `id`. */
export function Field({ id, label, error, hint, children }: { id: string; label: ReactNode; error?: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p id={`${id}-err`} className="field-error" role="alert">{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  )
}

export function SearchField({ value, onChange, placeholder = 'Search', label }: { value: string; onChange: (v: string) => void; placeholder?: string; label?: string }) {
  return (
    <label className="search-field">
      <Search size={14} aria-hidden />
      <input className="input" type="search" value={value} placeholder={placeholder} aria-label={label ?? placeholder} onChange={e => onChange(e.target.value)} />
    </label>
  )
}

/**
 * Several independent on/off criteria (matrix §3): chips, each pressed or not. `removable`: the values already on (active
 * filters, labels, tags), each pressed with ✕; a click takes it off. Name the chips with `title` when their label isn't text.
 */
export function Toggles<T extends string>({ values, onChange, items, label, removable }: { values: readonly T[]; onChange: (v: T[]) => void; items: { value: T; label: ReactNode; count?: number; title?: string }[]; label: string; removable?: boolean }) {
  return (
    <div className="filters" role="group" aria-label={label}>
      {items.map(it => {
        const on = values.includes(it.value)
        return (
          <button key={it.value} type="button" className="filter" aria-pressed={on} title={removable ? `Remove ${it.title ?? (typeof it.label === 'string' ? it.label : '')}`.trim() : undefined}
            onClick={() => onChange(on ? values.filter(v => v !== it.value) : [...values, it.value])}>
            {on && !removable && <Check size={12} aria-hidden />}{it.label}{it.count !== undefined && <span className="count">{it.count}</span>}{removable && <X size={12} aria-hidden />}
          </button>
        )
      })}
    </div>
  )
}

/** Picking one of several visual options (a framing, a template, a preset): cards that are radios (matrix §18). */
/** `more`: what the picked option needs (a file, a text, a page), shown right under it. `className` sizes the grid. */
export function RadioCards<T extends string>({ name, value, options, onChange, label, layout = 'grid', className = '' }: {
  name: string; value: T | null; options: readonly { value: T; label: ReactNode; desc?: ReactNode; media?: ReactNode; disabled?: boolean; more?: ReactNode }[]
  onChange: (v: T) => void; label: string; layout?: 'grid' | 'list'; className?: string
}) {
  return (
    <div className={`radio-cards ${layout} ${className}`} role="radiogroup" aria-label={label}>
      {options.map(o => (
        <div key={o.value} className="contents">
          <label className="radio-card">
            <input type="radio" name={name} value={o.value} checked={value === o.value} disabled={o.disabled} onChange={() => onChange(o.value)} />
            {o.media && <span className="radio-card-media">{o.media}</span>}
            <span className="radio-card-text"><b>{o.label}</b>{o.desc && <span>{o.desc}</span>}</span>
          </label>
          {value === o.value && o.more && <div className="radio-card-more">{o.more}</div>}
        </div>
      ))}
    </div>
  )
}

/**
 * Something folded away that waits one click (matrix §13): a ghost toggle that says what it shows, its chevron turning.
 * `title`: a card whose head carries the title and the toggle on its right; without it, the toggle and the content under it.
 * `openLabel`: the toggle's label once open (« Hide »); it keeps `label` otherwise.
 */
export function Fold({ label, openLabel, title, defaultOpen = false, children }: { label: ReactNode; openLabel?: ReactNode; title?: ReactNode; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  const id = useId()
  const toggle = (
    <Btn size="sm" variant="ghost" className="fold-btn" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
      {open ? openLabel ?? label : label}<ChevronDown size={14} className="fold-chev" aria-hidden />
    </Btn>
  )
  const body = <div id={id} className="fold-body" hidden={!open}>{open && children}</div>
  return title
    ? <section className="card"><div className="card-head">{title}{toggle}</div>{body}</section>
    : <div className="fold">{toggle}{body}</div>
}

/** An option of a decision (matrix §18): its key, its label, « Recommended », an arrow. Bind the key wherever `kbd` shows. */
export function Choice({ children, onClick, rec, kbd, lead, disabled }: { children: ReactNode; onClick: () => void; rec?: boolean; kbd?: string; lead?: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" className={`choice ${rec ? 'rec' : ''}`} onClick={onClick} disabled={disabled} aria-keyshortcuts={kbd}>
      {lead}{kbd && <Kbd>{kbd}</Kbd>}
      <span className="choice-label">{children}</span>
      {rec && <span className="rec-tag"><Star size={12} aria-hidden />Recommended</span>}
      <ArrowRight size={16} className="go" aria-hidden />
    </button>
  )
}

/** The Agorapulse wordmark (§10 Identity): live text, the logo's own colours. In a collapsed rail only the « a » stays. */
export const Wordmark = () => (
  <span className="wordmark" aria-label="Agorapulse v2">
    <span className="wm-agora">a<span className="hide-collapsed">gora</span></span><span className="wm-pulse hide-collapsed">pulse</span><span className="v2 hide-collapsed" aria-hidden>v2</span>
  </span>
)

export { Status, stop, plural } from './List'
