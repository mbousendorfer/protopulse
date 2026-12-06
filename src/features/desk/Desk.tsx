import { Fragment, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowLeft, Check } from 'lucide-react'
import type { AgentId, Decision, DoneItem, Handoff } from '../../app/types'
import { useNow, useStore } from '../../app/store'
import { approverOf } from '../settings/team'
import { hhmm } from '../../app/time'
import { groupOf } from '../../app/reducer'
import { agentName } from '../../data/agents'
import { Btn, Empty, Filters, Meta, Meter, Metrics, Pill, SectionHead, Select, Toggles, TopicIcon } from '../../ui'
import Detail from './Detail'
import BatchDetail, { batchesOf, type Batch } from './Batch'
import Thread from './Thread'
import { SNOOZE, byPriority, useHandoffActions } from './parts'
import { BulkBar, SelectBox, useSelection } from '../../ui/Selection'
import { CountBadge, Reopen } from '../../ui/Feedback'
import { Brief, needCount } from './widgets'
import './desk.css'
import './today.css'
import { AllClearScene } from '../../ui/Illustrations'
import { Checklist, Welcome } from './Day1'
import { firstBriefAt } from '../onboarding/day1'

/** The list's states (matrix §14): one Filters row with counts, the empty ones hidden (Needs you always shows). */
type Show = 'need' | 'look' | 'good' | 'claire' | 'later' | 'done'
const SHOW_LABEL: Record<Show, string> = { need: 'Needs you', look: 'Worth a look', good: 'Good news', claire: 'Waiting on Claire', later: 'Later', done: 'Done' }
export type Entry = { key: string; group: Exclude<Show, 'done'>; h?: Handoff; b?: Batch }
const size = (e: Entry) => (e.b ? e.b.items.length : 1)
const groupOfCard = (h: Handoff): Entry['group'] => h.lane === 'claire' ? 'claire' : h.lane === 'snoozed' ? 'later' : groupOf(h)
const RANK = { urgent: 0, today: 1, week: 2 }
const urgencyOf = (e: Entry) => e.b?.urgency ?? e.h!.urgency
/** Needs you, by gesture (matrix §14): a choice or an answer only you can give, then what to approve. */
type Gesture = 'call' | 'approve'
const GESTURE: Record<Gesture, string> = { call: 'Your call', approve: 'To approve' }
const gestureOf = (e: Entry): Gesture => (e.b || e.h!.kind === 'approval' ? 'approve' : 'call')

export default function Desk() {
  const { s, d } = useStore()
  const [agent, setAgent] = useState<'all' | AgentId>('all')
  const [selected, setSelected] = useState<string | null>(null)
  const [thread, setThread] = useState<string | null>(null)
  const [pick, setShow] = useState<Show>('need')

  const entries = useMemo(() => {
    const mine = s.handoffs.filter(h => agent === 'all' || h.agent === agent)
    const open = mine.filter(h => !h.lane).sort(byPriority)
    const { batches, rest } = batchesOf(open.filter(h => groupOf(h) === 'need'))
    // Needs you: batches and single cards, by gesture, then by urgency.
    const need: Entry[] = [...batches.map((b): Entry => ({ key: `b:${b.id}`, group: 'need', b })), ...rest.map((h): Entry => ({ key: `h:${h.id}`, group: 'need', h }))]
      .sort((x, y) => Number(gestureOf(x) === 'approve') - Number(gestureOf(y) === 'approve') || RANK[urgencyOf(x)] - RANK[urgencyOf(y)])
    const one = (h: Handoff): Entry => ({ key: `h:${h.id}`, group: groupOfCard(h), h })
    return [...need, ...open.filter(h => groupOf(h) !== 'need').map(one), ...mine.filter(h => h.lane === 'claire' || h.lane === 'snoozed').map(one)]
  }, [s.handoffs, agent])
  const done = s.desk.done

  const counts = Object.fromEntries((Object.keys(SHOW_LABEL) as Show[]).map(k => [k, k === 'done' ? done.length : entries.filter(e => e.group === k).reduce((n, e) => n + size(e), 0)])) as Record<Show, number>
  const shown = (Object.keys(SHOW_LABEL) as Show[]).filter(k => k === 'need' || counts[k] > 0)
  const show = shown.includes(pick) ? pick : 'need'
  // The decision to take first is set apart by being first in the list and open in the detail pane (matrix §15).
  // « Urgent » narrows Needs you to what is urgent; any other state ignores it.
  const [urgentOnly, setUrgentOnly] = useState(false)
  const rows = show === 'done' ? [] : entries.filter(e => e.group === show && (!urgentOnly || show !== 'need' || urgencyOf(e) === 'urgent'))
  const keys = show === 'done' ? done.map(x => `d:${x.id}`) : rows.map(e => e.key)

  // Links from other pages ("Review on Desk") open that card directly, in its state; a card in a batch opens its batch.
  const [params, setParams] = useSearchParams()
  const cardParam = params.get('card')
  useEffect(() => {
    if (!cardParam) return
    const h = s.handoffs.find(x => x.id === cardParam)
    if (h) { setAgent('all'); setShow(groupOfCard(h)); setSelected(entries.find(e => e.b?.items.some(x => x.id === h.id))?.key ?? `h:${h.id}`) }
    setParams({}, { replace: true })
  }, [cardParam]) // eslint-disable-line react-hooks/exhaustive-deps

  // Keep a valid selection: if the selected item left the list, take the one now at the same position.
  // Nothing needs you: All clear shows until the user picks another state.
  const [lastIndex, setLastIndex] = useState(0)
  const current = entries.find(e => e.key === selected && e.group === show)
  const doneSel = show === 'done' ? done.find(x => `d:${x.id}` === selected) : undefined
  useEffect(() => {
    if (cardParam) return // the link's card wins over the default selection
    if (selected && keys.includes(selected)) { setLastIndex(keys.indexOf(selected)); return }
    const next = keys[Math.min(lastIndex, keys.length - 1)] ?? null
    if (next !== selected) setSelected(next)
  }, [keys.join(), selected, lastIndex]) // eslint-disable-line react-hooks/exhaustive-deps

  // ↑/↓, J/K move inside the state on screen. Decisions are handled by the detail pane; F opens Focus (app shortcut).
  const move = useCallback((dir: 1 | -1) => {
    const i = keys.indexOf(selected ?? '')
    const n = keys[Math.max(0, Math.min(keys.length - 1, i + dir))]
    if (n) setSelected(n)
  }, [keys, selected])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target instanceof Element ? e.target : null
      if (t?.closest('input, textarea, [role="dialog"], [role="menu"]') || e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (k === 'arrowdown' || k === 'j') { e.preventDefault(); move(1) }
      if (k === 'arrowup' || k === 'k') { e.preventDefault(); move(-1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [move])

  // Multi-select over the open items (a batch row selects all its cards).
  const pickable = useMemo(() => (['need', 'look', 'good'].includes(show) ? rows.map(e => e.key) : []), [rows.map(e => e.key).join(), show]) // eslint-disable-line react-hooks/exhaustive-deps
  const sel = useSelection(pickable, `${agent}|${show}`)
  const picked = rows.filter(e => sel.has(e.key)).flatMap(e => (e.b ? e.b.items : [e.h!]))
  const approvable = picked.filter(h => (h.kind === 'approval' || h.kind === 'promotion' || h.kind === 'news') && !h.field && !h.options)
  const runBulk = (ids: string[], extra: { decision?: Decision; snooze?: { until: number; label: string }; claire?: boolean }, summary: string) => {
    if (!ids.length) return
    d({ type: 'core/bulk', ids, ...extra, summary, agent: picked[0]?.agent ?? 'iris' })
    sel.clear()
  }
  const tomorrow = SNOOZE(useHandoffActions().now()).find(x => x.label.startsWith('tomorrow'))

  const headed = new Set(rows.map(gestureOf)).size > 1
  const nowT = useNow(60000)
  const idx = keys.indexOf(selected ?? '')
  const position = idx >= 0 ? `${idx + 1} of ${keys.length}` : undefined
  // The session in one line: how much of today's Needs you is handled, and how long the oldest one has waited.
  const needItems = entries.filter(e => e.group === 'need').flatMap(e => (e.b ? e.b.items : [e.h!]))
  const oldest = needItems.length ? Math.min(...needItems.map(h => h.at)) : undefined
  // Phone: one pane at a time, the list first; opening a row shows the item with a way back.
  const [open, setOpen] = useState(false)
  const pickRow = (k: string) => { setSelected(k); setOpen(true) }
  const pickShow = (v: Show) => { setShow(v); setLastIndex(0); setSelected(null) }

  const urgent = entries.filter(e => e.group === 'need' && urgencyOf(e) === 'urgent').reduce((n, e) => n + size(e), 0)
  const narrowed = agent !== 'all' || (urgentOnly && show === 'need')
  const pickAgent = (a: 'all' | AgentId) => { setAgent(a); setLastIndex(0); setSelected(null) }

  return (
    <div className="page today">
      {s.phase === 'day1' && nowT < firstBriefAt(s.setup.startedAt ?? nowT) ? <Welcome /> : <Brief agent={agent} urgentOnly={urgentOnly && show === 'need'} onAgent={pickAgent}
        onNeed={() => { setUrgentOnly(false); pickAgent('all'); pickShow('need') }} onUrgent={() => { const on = !(urgentOnly && show === 'need'); pickShow('need'); setUrgentOnly(on) }} />}
      {s.phase === 'day1' && <Checklist />}

      <div className="review card" data-open={open}>
        {/* One head for the list (matrix §3, §14): its states, then the agent, Urgent and the session's progress. */}
        <div className="desk-list-head">
          <h2 className="sr-only">Your day</h2>
          <Filters label="Your day" value={show} onChange={pickShow}
            items={shown.map(k => ({ value: k, label: SHOW_LABEL[k], count: counts[k] }))} />
          <div className="desk-list-tools">
            <Select label="Agent" value={agent} onChange={pickAgent}
              options={[{ value: 'all' as const, label: 'All agents', hint: needCount(s) || undefined }, ...s.agents.map(a => ({ value: a.id, label: a.name, hint: a.status !== 'on' ? 'Paused' : needCount(s, a.id) || undefined }))]} />
            {show === 'need' && (urgent > 0 || urgentOnly) && <Toggles label="Urgency" values={urgentOnly ? ['urgent'] : []} onChange={v => { setUrgentOnly(v.includes('urgent')); setLastIndex(0); setSelected(null) }} items={[{ value: 'urgent', label: 'Urgent only', count: urgent }]} />}
            {narrowed && <Btn size="xs" variant="ghost" onClick={() => { setUrgentOnly(false); pickAgent('all') }}>Clear</Btn>}
            <span className="spacer" />
            <Progress done={done.length} total={done.length + counts.need} oldest={oldest} now={nowT} />
          </div>
        </div>
        <nav className="review-list" aria-label={SHOW_LABEL[show]}>
          <BulkBar count={picked.length} noun={picked.length === 1 ? 'item' : 'items'} onClear={sel.clear} actions={[
            { label: approvable.length < picked.length ? `Approve ${approvable.length} of ${picked.length}` : `Approve ${picked.length}`, primary: true, disabled: !approvable.length,
              note: approvable.length < picked.length ? 'decisions and missing info need you one by one' : undefined,
              onRun: () => runBulk(approvable.map(h => h.id), { decision: { kind: 'approve' } }, `Approved ${approvable.length} items from your Desk`) },
            { label: 'Snooze to tomorrow', onRun: () => tomorrow && runBulk(picked.map(h => h.id), { snooze: { until: tomorrow.until, label: tomorrow.label } }, `Snoozed ${picked.length} items until tomorrow 08:00`) },
            ...(approverOf(s).status === 'active' ? [{ label: 'Ask Claire', onRun: () => runBulk(picked.map(h => h.id), { claire: true }, `Asked Claire about ${picked.length} items`) }] : []),
            { label: 'Reject', onRun: () => { const ids = picked.filter(h => !h.options).map(h => h.id); runBulk(ids, { decision: { kind: 'reject', reason: 'Not now' } }, `Rejected ${ids.length} items`) } },
          ]} />
          <ul className="day-rows">
            {show === 'done'
              ? done.map(x => (
                <li key={x.id}>
                  <button className={`day-row done ${selected === `d:${x.id}` ? 'active' : ''}`} onClick={() => pickRow(`d:${x.id}`)}>
                    <span className="check" aria-hidden><Check size={12} /></span>
                    <span className="txt"><span className="day-title">{x.title}</span><span className="day-type">{x.text}</span></span>
                    <span className="day-age num">{hhmm(x.at)}</span>
                  </button>
                </li>
              ))
              : rows.map((e, i) => {
                  const select = pickable.includes(e.key) ? { checked: sel.has(e.key), any: sel.count > 0, toggle: (shift: boolean) => sel.toggle(e.key, shift) } : undefined
                  const g = gestureOf(e)
                  // A short header where the gesture changes, only when Needs you mixes both (matrix §14).
                  const head = show === 'need' && headed && (i === 0 || gestureOf(rows[i - 1]) !== g)
                  return (
                    <Fragment key={e.key}>
                      {head && <li className="desk-group" role="presentation"><SectionHead as="h3" title={GESTURE[g]} count={rows.filter(x => gestureOf(x) === g).reduce((n, x) => n + size(x), 0)} /></li>}
                      <Row e={e} now={nowT} active={e.key === selected} onClick={() => pickRow(e.key)} select={select} />
                    </Fragment>
                  )
                })}
          </ul>
          {!keys.length && <div className="desk-empty"><Empty inline title={agent !== 'all' ? `Nothing from ${agentName(agent)} here.` : 'Nothing needs you.'}
            action={narrowed ? <Btn size="sm" variant="ghost" onClick={() => { setUrgentOnly(false); pickAgent('all') }}>{agent !== 'all' ? 'All agents' : 'Show all'}</Btn> : undefined} /></div>}
        </nav>

        <section className="review-pane" aria-live="polite">
          <Btn size="sm" variant="ghost" className="pane-back" onClick={() => setOpen(false)}><ArrowLeft size={14} />{SHOW_LABEL[show]}</Btn>
          {doneSel ? <DoneView x={doneSel} onNext={idx < keys.length - 1 ? () => move(1) : undefined} />
            : current?.b ? <BatchDetail b={current.b} onBulk={() => setSelected(null)} onDiscuss={setThread} />
            : current?.h ? <Detail key={current.h.id} h={current.h} position={position} docked onDiscuss={setThread} onSkip={idx < keys.length - 1 ? () => move(1) : undefined} onSettled={() => setSelected(null)} />
            : show === 'need' && agent === 'all' && !urgentOnly ? <AllClear />
            : <div className="desk-empty"><Empty inline title="Nothing to show." /></div>}
        </section>
      </div>

      <Thread id={thread} onClose={() => setThread(null)} />
    </div>
  )
}

/** How long something has waited, short: 28m, 2h, 3d. */
export const waited = (t: number, now: number) => {
  const m = Math.max(0, Math.round((now - t) / 60000))
  return m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`
}

/** The session in one line: a `Meter`, « 3 of 21 handled · oldest 2h », the oldest wait in warning ink. */
export function Progress({ done, total, oldest, now }: { done: number; total: number; oldest?: number; now: number }) {
  return (
    <span className="desk-progress" aria-live="polite">
      <Meter value={done} max={Math.max(1, total)} tone="ok" label={`${done} of ${total} handled`} />
      <span className="num"><b>{done}</b> of {total} handled</span>
      {oldest !== undefined && <span>· oldest <b className="late num">{waited(oldest, now)}</b></span>}
    </span>
  )
}

type RowSelect = { checked: boolean; any: boolean; toggle: (shift: boolean) => void }
/** A quiet row: the agent's tile, the title on one line, its type under it, its age on the right. Only Urgent is named. */
export function Row({ e, active, onClick, select, now }: { e: Entry; active: boolean; onClick: () => void; select?: RowSelect; now: number }) {
  const box = select && <SelectBox checked={select.checked} visible={select.any} onToggle={select.toggle} label={`Select ${e.b?.title ?? e.h?.title}`} />
  if (e.b) return (
    <li className={`day-li ${select?.checked ? 'picked' : ''}`}>
      {box}
      <button className={`day-row ${active ? 'active' : ''}`} onClick={onClick}>
        <TopicIcon agent={e.b.agent} topic={e.b.id === 'rules' ? 'rule' : e.b.id === 'nova' ? 'reply' : 'post'} size={32} />
        <span className="txt">
          <span className="day-title">{e.b.title}</span>
          <span className="day-type">{e.b.urgency === 'urgent' && <Pill tone="alert">Urgent</Pill>}<span className="ellipsis">{e.b.meta}</span></span>
        </span>
        <span className="day-end"><CountBadge n={e.b.items.length} /><span className="day-age num">{waited(Math.min(...e.b.items.map(h => h.at)), now)}</span></span>
      </button>
    </li>
  )
  const h = e.h!
  const type = e.group === 'later' && h.snoozedUntil ? `Back at ${hhmm(h.snoozedUntil)}` : e.group === 'claire' ? (h.claire?.reply ? 'Claire answered' : 'Claire is looking') : `${agentName(h.agent)} · ${h.topic}`
  return (
    <li className={`day-li ${select?.checked ? 'picked' : ''}`}>
      {box}
      <button className={`day-row ${active ? 'active' : ''} ${h.fresh ? 'fresh' : ''}`} onClick={onClick}>
        <TopicIcon agent={h.agent} kind={h.kind} topic={h.topic} size={32} />
        <span className="txt">
          <span className="day-title">{h.title}</span>
          <span className="day-type">{e.group === 'need' && h.urgency === 'urgent' && <Pill tone="alert">Urgent</Pill>}<span className="ellipsis">{type}</span></span>
        </span>
        <span className="day-age num">{waited(h.at, now)}</span>
      </button>
    </li>
  )
}

function DoneView({ x, onNext }: { x: DoneItem; onNext?: () => void }) {
  const act = useHandoffActions()
  return (
    <div className="done-view">
      {/* What this card became, like the detail stamp: it describes the object, so it stays here, not in the dock. */}
      <div className="desk-done-head">
        <Reopen label={x.text} onUndo={() => act.restore(x.h)} />
        <Meta items={[`Settled at ${hhmm(x.at)}`]} />
        <span className="spacer" />
        {onNext && <Btn size="sm" variant="ghost" onClick={onNext}>Next item</Btn>}
      </div>
      <div className="dimmed" aria-hidden><Detail h={x.h} keys={false} /></div>
    </div>
  )
}

/** Shown when nothing needs you. Also used at the end of Focus. */
export function AllClear({ action }: { action?: ReactNode }) {
  const { s } = useStore()
  const now = useNow()
  const ids = new Set(s.desk.done.map(x => x.id))
  const decisions = s.tester.filter(t => (t.kind === 'desk/decision' || t.kind === 'focus/decision') && ids.has(String((t.detail as { id?: string })?.id)))
  const ms = decisions.reduce((a, t) => a + Number((t.detail as { ms?: number })?.ms ?? 0), 0)
  const alone = s.log.filter(l => l.at > s.brief.since && l.at <= now && (l.status === 'done' || l.status === 'redone')).length
  const mins = Math.max(0, Math.round(ms / 60000)), secs = Math.round((ms % 60000) / 1000)
  return (
    <div className="all-clear">
      <div className="all-clear-scene"><AllClearScene /></div>
      <h2>All clear</h2>
      <p className="muted">Nothing needs you right now. Your agents will tap you when something does.</p>
      <Metrics items={[
        { label: 'Handled by you', value: s.desk.done.length },
        { label: 'Your time', value: `${mins ? `${mins} min ` : ''}${secs} s` },
        { label: 'Handled by your agents', value: alone },
      ]} />
      {action}
    </div>
  )
}
