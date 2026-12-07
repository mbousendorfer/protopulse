import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { CalendarCheck, ChartLine, FolderInput, Zap, CalendarClock, Check, ChevronDown, Copy, Hand, ImageUp, MoreHorizontal, Pencil, Play, Plus, RotateCw, Tag, Trash2, TriangleAlert, UserRound } from 'lucide-react'
import type { AgentId, Decision, Flagged, Handoff, Network } from '../../app/types'
import { useNow, useStore } from '../../app/store'
import { DAY, ago, hhmm } from '../../app/time'
import { NETWORK_LABEL, agentName } from '../../data/agents'
import { PUBLISH_NETWORKS, type Post } from '../../data/publishing'
import { Btn, BtnLink, Choice, Empty, Field, Mark, Menu, Modal, Net, Metrics, RadioCards, Seg, Select, Sheet, Tip, Toggles, type MenuItem } from '../../ui'
import { Ask, ObjectBody, Props, Section, Timeline, Who, type By, type Line } from '../../ui/ObjectPanel'
import { BulkBar, type Selection } from '../../ui/Selection'
import { SocialAvatar } from '../../ui/SocialAvatar'
import { InfoPop, Why } from '../../ui/More'
import { useHandoffTray } from '../../ui/Decisions'
import { ActGroups } from '../../ui/AgentPage'
import { PostPill } from './PostRow'
import { NetworkPreview, SLOT } from './Previews'
import type { BulkOp } from './slice'
import { RETRY_OPTIONS, failureCardOf, type Retry } from './failures'
import { FORMAT_LABEL } from './formats'
import { perfOf } from './perf'
import { NOBODY, knownLabels } from './labels'
import { actorOf, cantPublishNow, cardOfPost, waitsFor } from './approvals'
import { ROSTER, type Assignee } from '../../data/inbox'
import { UNCATEGORIZED, categoriesOf } from './drafts'
import { approverOf } from '../settings/team'
import { WINDOW_TOPIC } from './window'
import { captionOf, commentOf, query, shown as shownLink } from './links'
import { accountOf } from './accounts'
import { versionOf } from '../video/model'
import type { State } from '../../app/state'

/** A clip post shows the clip's version for its network (Juno's contract: requests/atlas-from-juno-clip-version). */
const clipAspect = (s: State, p: Post) => { const c = s.video.clips.find(x => `clip:${x.id}` === p.media); return c ? versionOf(c, p.network).aspect : undefined }

/** Open a post's preview: kept in the URL (?post=id) so it works from any tab. */
export function useOpenPost() {
  const nav = useNavigate()
  const loc = useLocation()
  // Other params stay (a day's timeline under it, a landing filter), so closing the post goes back to them.
  return (id: string) => { const q = new URLSearchParams(loc.search); q.set('post', id); nav(`${loc.pathname}?${q}`) }
}

type Dialog = { kind: 'reschedule' | 'duplicate' | 'label' | 'assign' | 'move'; ids: string[] } | null

/** Reschedule, duplicate, label, assign and move dialogs, shared by the bulk bar and the preview panel. Delete has none: the dock's Undo takes it back (matrix §7). */
function Dialogs({ dialog, onClose, onDone }: { dialog: Dialog; onClose: () => void; onDone?: () => void }) {
  const { s, d } = useStore()
  const [mode, setMode] = useState<'shift' | 'date'>('shift')
  const [days, setDays] = useState(1)
  const [dt, setDt] = useState('')
  const now = useNow()
  const [net, setNet] = useState<Network>('instagram')
  const [picked, setPicked] = useState<string[]>([])
  const [fresh, setFresh] = useState('')
  const posts = s.publishing.posts.filter(p => dialog?.ids.includes(p.id))
  useEffect(() => { if (dialog && posts[0]) { const x = new Date(posts[0].at + DAY); setDt(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}T${hhmm(posts[0].at)}`); setNet(posts[0].network === 'instagram' ? 'tiktok' : 'instagram') } }, [dialog?.ids.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!dialog) return null
  const n = dialog.ids.length
  const run = (op: BulkOp, extra: { shiftDays?: number; at?: number; network?: Network } = {}) => { d({ type: 'publishing/bulk', ids: dialog.ids, op, ...extra }); onClose(); onDone?.() }
  const noun = `${n} post${n > 1 ? 's' : ''}`

  if (dialog.kind === 'label') {
    const add = [...picked, ...(fresh.trim() ? [fresh.trim()] : [])]
    const close = () => { setPicked([]); setFresh(''); onClose() }
    return (
      <Modal open onOpenChange={o => !o && close()} title={`Label ${noun}`}
        footer={<><span className="spacer" /><Btn variant="ghost" onClick={close}>Cancel</Btn><Btn variant="primary" disabled={!add.length} onClick={() => { d({ type: 'publishing/labels', ids: dialog.ids, add }); close(); onDone?.() }}><Tag size={14} />Add {add.length > 1 ? `${add.length} labels` : 'label'}</Btn></>}>
        <div className="stack">
          <Toggles label="Labels" values={picked} onChange={setPicked} items={knownLabels(s).map(l => ({ value: l, label: l }))} />
          <Field id="new-label" label="New label"><input id="new-label" className="input" value={fresh} onChange={e => setFresh(e.target.value)} placeholder="Black Friday" /></Field>
        </div>
      </Modal>
    )
  }
  if (dialog.kind === 'move') {
    const move = (category?: string) => { d({ type: 'publishing/moveDrafts', ids: dialog.ids, category }); setFresh(''); onClose(); onDone?.() }
    return (
      <Modal open onOpenChange={o => !o && onClose()} title={`Move ${noun} to a category`}
        footer={<><span className="spacer" /><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="primary" disabled={!fresh.trim()} onClick={() => move(fresh)}><FolderInput size={14} />Move to “{fresh.trim() || 'new category'}”</Btn></>}>
        <div className="stack">
          <div className="options">
            {[...categoriesOf(s), UNCATEGORIZED].map(c => <Choice key={c} lead={<FolderInput size={14} aria-hidden />} onClick={() => move(c === UNCATEGORIZED ? undefined : c)}>{c}</Choice>)}
          </div>
          <Field id="new-cat" label="New category"><input id="new-cat" className="input" value={fresh} onChange={e => setFresh(e.target.value)} placeholder="Black Friday" /></Field>
        </div>
      </Modal>
    )
  }
  if (dialog.kind === 'assign') {
    const assign = (to?: Assignee) => { d({ type: 'publishing/assign', ids: dialog.ids, to }); onClose(); onDone?.() }
    return (
      <Modal open onOpenChange={o => !o && onClose()} title={`Assign ${noun}`}
        footer={<><span className="spacer" /><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="ghost" onClick={() => assign(undefined)}>Unassign</Btn></>}>
        <p className="muted">Who owns {n > 1 ? 'them' : 'it'} next. It shows on the post and in Filters › Assigned to.</p>
        <div className="options">{(Object.keys(ROSTER) as Assignee[]).map(k => (
          <Choice key={k} lead={<UserRound size={14} aria-hidden />} onClick={() => assign(k)}>{ROSTER[k].name}<span className="muted t-sm"> · {ROSTER[k].role}</span></Choice>
        ))}</div>
      </Modal>
    )
  }
  if (dialog.kind === 'duplicate') return (
    <Modal open onOpenChange={o => !o && onClose()} title={`Duplicate ${noun}`}
      footer={<><span className="spacer" /><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={() => run('duplicate', { network: net })}><Copy size={14} />Duplicate to {NETWORK_LABEL[net]}</Btn></>}>
      <p className="muted">Copies land in Drafts for {NETWORK_LABEL[net]}, same slot.</p>
      <RadioCards name="pub-dup-net" label="Network" layout="list" value={net} onChange={setNet} options={PUBLISH_NETWORKS.map(x => ({ value: x, label: NETWORK_LABEL[x], media: <Net n={x} /> }))} />
    </Modal>
  )
  return (
    <Modal open onOpenChange={o => !o && onClose()} title={`Reschedule ${noun}`}
      footer={<><span className="spacer" /><Btn variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn variant="primary" onClick={() => (mode === 'shift' ? run('reschedule', { shiftDays: days }) : run('reschedule', { at: new Date(dt).getTime() }))} disabled={mode === 'date' && (!dt || new Date(dt).getTime() < now)}><CalendarClock size={14} />Reschedule</Btn></>}>
      <div className="stack">
        <Seg name="resched" label="How" value={mode} onChange={setMode} options={[{ value: 'shift', label: 'Shift by days' }, { value: 'date', label: 'Pick a date and time' }]} />
        {mode === 'shift' ? (
          <Field id="pub-shift" label="Days (negative = earlier)" hint="Each post keeps its time of day. Published posts don’t move.">
            <input id="pub-shift" type="number" className="input w-120" value={days} min={-14} max={30} onChange={e => setDays(+e.target.value || 0)} />
          </Field>
        ) : (
          <Field id="pub-dt" label="New date and time" error={dt && new Date(dt).getTime() < now ? 'That slot is in the past. Pick today or later.' : undefined} hint={n > 1 ? `All ${n} posts go to this exact slot.` : undefined}>
            <input id="pub-dt" type="datetime-local" className="input w-240" value={dt} onChange={e => setDt(e.target.value)} aria-invalid={!!dt && new Date(dt).getTime() < now} />
          </Field>
        )}
      </div>
    </Modal>
  )
}

/** The bar shown in the dock while posts are selected. Its notice (and Undo) comes from the journal, in the dock too. */
export function PostsBulk({ sel, posts, drafts }: { sel: Selection; posts: Post[]; drafts?: boolean }) {
  const { s, d } = useStore()
  const [dialog, setDialog] = useState<Dialog>(null)
  const picked = posts.filter(p => sel.has(p.id))
  const open = picked.filter(p => p.status === 'needs' || p.status === 'draft')
  // A post that still waits for a code, a visual or a video isn't approved in bulk: its card says what's missing.
  const held = [...new Set(open.map(p => waitsFor(s, p)).filter(Boolean))]
  const approvable = open.filter(p => !waitsFor(s, p)).length
  const ids = [...sel.selected]
  const publishable = picked.filter(p => !cantPublishNow(s, p)).length
  const why = held.length ? `the rest still wait for ${held.join(' or ')}` : 'the rest are already scheduled or published'
  return (
    <>
      <BulkBar count={sel.count} noun={sel.count > 1 ? 'posts selected' : 'post selected'} onClear={sel.clear} actions={[
        { label: `Approve${approvable && approvable < sel.count ? ` ${approvable}` : ''}`, icon: <Check size={14} />, primary: true, disabled: !approvable, note: approvable < sel.count ? `${approvable} of ${sel.count} can be approved, ${why}` : undefined, onRun: () => { d({ type: 'publishing/bulk', ids, op: 'approve' }); sel.clear() } },
        { label: 'Reschedule', icon: <CalendarClock size={14} />, onRun: () => setDialog({ kind: 'reschedule', ids }) },
        ...(publishable ? [{ label: `Publish now${publishable < sel.count ? ` ${publishable}` : ''}`, icon: <Zap size={14} />, onRun: () => { d({ type: 'publishing/publishNow', ids }); sel.clear() } }] : []),
        { label: 'Label', icon: <Tag size={14} />, onRun: () => setDialog({ kind: 'label', ids }) },
        ...(drafts ? [{ label: 'Move to category', icon: <FolderInput size={14} />, onRun: () => setDialog({ kind: 'move', ids }) }] : []),
        { label: 'Assign', icon: <UserRound size={14} />, onRun: () => setDialog({ kind: 'assign', ids }) },
        ...(approverOf(s).status === 'active' ? [{ label: 'Ask Claire', icon: <UserRound size={14} />, onRun: () => { d({ type: 'publishing/bulk', ids, op: 'claire' }); sel.clear() } }] : []),
        { label: 'Duplicate', icon: <Copy size={14} />, onRun: () => setDialog({ kind: 'duplicate', ids }) },
        { label: 'Delete', icon: <Trash2 size={14} />, danger: true, onRun: () => { d({ type: 'publishing/bulk', ids, op: 'delete' }); sel.clear() } },
      ]} />
      <Dialogs dialog={dialog} onClose={() => setDialog(null)} onDone={sel.clear} />
    </>
  )
}

/** A post's labels: remove one, add a known one, or type a new one. */
function LabelsEdit({ p }: { p: Post }) {
  const { s, d } = useStore()
  const [typing, setTyping] = useState(false)
  const [v, setV] = useState('')
  const others = knownLabels(s).filter(l => !p.labels?.includes(l))
  const add = (l: string) => { if (l.trim()) d({ type: 'publishing/labels', ids: [p.id], add: [l] }); setV(''); setTyping(false) }
  return (
    <span className="pub-labels">
      {!!p.labels?.length && <Toggles removable label="Labels" values={p.labels} items={p.labels.map(l => ({ value: l, label: l }))}
        onChange={keep => d({ type: 'publishing/labels', ids: [p.id], remove: p.labels!.filter(l => !keep.includes(l)) })} />}
      {typing
        ? <form onSubmit={e => { e.preventDefault(); add(v) }}><input autoFocus className="input" aria-label="New label" value={v} onChange={e => setV(e.target.value)} onBlur={() => (v.trim() ? add(v) : setTyping(false))} placeholder="New label" /></form>
        : <Menu align="start" trigger={<Btn size="xs" variant="ghost"><Plus size={12} />Add<ChevronDown size={12} /></Btn>}
            items={[...others.map(l => ({ label: l, onSelect: () => add(l) })), ...(others.length ? ['sep' as const] : []), { label: 'New label…', onSelect: () => setTyping(true) }]} />}
    </span>
  )
}

const longWhen = (t: number) => `${new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} at ${hhmm(t)}`
const shortWhen = (t: number) => `${new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, ${hhmm(t)}`
/** "in 2 days", "in 3 h", "tomorrow"; "3 h ago", "8 days ago" for the past. */
const until = (t: number, now: number) => {
  if (t <= now) return now - t < DAY ? ago(t, now) : `${Math.round((now - t) / DAY)} days ago`
  const h = Math.round((t - now) / 3_600_000)
  if (h < 1) return 'in less than an hour'
  if (h < 24) return `in ${h} h`
  const d = Math.round((t - now) / DAY)
  return d === 1 ? 'tomorrow' : `in ${d} days`
}
const flat = (parts: Flagged[]) => parts.map(x => (typeof x === 'string' ? x : x.text)).join('')

/** The Ask of a post whose decision is a Desk card: the Desk's own tray (Atlas suggests, the other options), as on its Needs-you card. */
function TrayAsk({ h, agents, title, children }: { h: Handoff; agents?: By[]; title: ReactNode; children?: ReactNode }) {
  const tray = useHandoffTray(h)
  return <Ask agents={agents} title={title}>{children}<div className="obj-ask-acts">{tray.main}{(tray.alt || tray.later) && <ActGroups answer={tray.alt} later={tray.later} />}</div></Ask>
}
const APPROVAL: Record<NonNullable<Post['approval']>['state'], string> = { pending: 'Waiting on Claire', approved: 'Approved by Claire', changes: 'Claire asked for changes', declined: 'Declined by Claire' }

/**
 * One post, as an object panel (matrix §16): the header says which post it is and holds what you can always do to it;
 * the Ask says what it waits for from Sam, only when it does; then the post as the network shows it, its details,
 * its results, and everything that happened to it.
 */
export function PostPreview() {
  const { s, d } = useStore()
  const now = useNow(60_000)
  const nav = useNavigate()
  const loc = useLocation()
  const id = new URLSearchParams(loc.search).get('post')
  const p = s.publishing.posts.find(x => x.id === id)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [answer, setAnswer] = useState('')
  useEffect(() => setAnswer(''), [id])
  const without = () => { const q = new URLSearchParams(loc.search); q.delete('post'); return q }
  const close = () => { const q = without(); nav(`${loc.pathname}${q.size ? `?${q}` : ''}`) }
  const go = (to?: Post) => { if (!to) return; const q = without(); q.set('post', to.id); nav(`${loc.pathname}?${q}`, { replace: true }) }
  const net = p ? NETWORK_LABEL[p.network] : ''

  // Previous / next: the calendar's order, by publish time.
  const order = [...s.publishing.posts].sort((a, b) => a.at - b.at)
  const at = p ? order.findIndex(x => x.id === p.id) : -1
  const account = p && accountOf(p)
  const kind = p ? FORMAT_LABEL[p.format ?? 'post'].toLowerCase() : ''

  // A published post's results lead somewhere: a second run (Recycle, or its idea already in Ideas), Insights.
  const perf0 = p?.status === 'published' ? perfOf(s, p) : undefined
  const idea0 = perf0?.worth ? s.publishing.ideas.find(i => i.key === `recycle-${p!.id}`) : undefined
  // Frequent actions stay in view (matrix §1: published_now_an_item ~4,000/day; reschedule and duplicate have no
  // event, so no evidence they are rare). Only the destructive Delete goes in ⋯ (it undoes from the dock).
  const blocked = p && cantPublishNow(s, p)
  const more: MenuItem[] = p ? [
    { label: 'Delete', danger: true, icon: <Trash2 size={14} />, onSelect: () => { d({ type: 'publishing/bulk', ids: [p.id], op: 'delete' }); close() } },
  ] : []

  return (
    <>
      <Sheet wide open={!!id} onOpenChange={o => !o && close()}
        head={account && <SocialAvatar name={account.name} network={p!.network} org size={40} />}
        title={p && account ? `${account.name} · ${net} ${kind}` : 'Post not found'}
        meta={p ? [shortWhen(p.at), `${p.pillar} pillar`] : undefined}
        status={p && <PostPill status={p.status} />}
        nav={p ? { noun: 'post', prev: at > 0 ? () => go(order[at - 1]) : undefined, next: at < order.length - 1 ? () => go(order[at + 1]) : undefined } : undefined}
        tools={p && <>
          {p.status !== 'published' && <Tip label="Edit post"><Btn variant="ghost" icon size="sm" aria-label="Edit post" onClick={() => nav(`/publishing/post/${p.id}`, { state: { from: loc.pathname + loc.search } })}><Pencil size={16} /></Btn></Tip>}
          {p.status !== 'published' && <Tip label="Reschedule"><Btn variant="ghost" icon size="sm" aria-label="Reschedule" onClick={() => setDialog({ kind: 'reschedule', ids: [p.id] })}><CalendarClock size={16} /></Btn></Tip>}
          {['scheduled', 'draft', 'needs'].includes(p.status) && <Tip label={blocked ? `Publish now: not yet, ${blocked}` : 'Publish now'}><Btn variant="ghost" icon size="sm" aria-label="Publish now" aria-disabled={!!blocked || undefined} onClick={() => !blocked && d({ type: 'publishing/publishNow', ids: [p.id] })}><Zap size={16} /></Btn></Tip>}
          <Tip label="Duplicate"><Btn variant="ghost" icon size="sm" aria-label="Duplicate" onClick={() => setDialog({ kind: 'duplicate', ids: [p.id] })}><Copy size={16} /></Btn></Tip>
          <Menu align="end" trigger={<Btn variant="ghost" icon size="sm" aria-label="More actions"><MoreHorizontal size={16} /></Btn>} items={more} />
        </>}>
        {!p || !account ? <p className="muted">This post no longer exists.</p> : (() => {
          const card = cardOfPost(s, p)
          const pending = card?.preview?.type === 'post' ? card.preview : undefined
          const perf = perfOf(s, p)
          const queue = p.queue && s.publishing.queues.find(q => q.id === p.queue)
          const edit = <Btn onClick={() => nav(`/publishing/post/${p.id}`, { state: { from: loc.pathname + loc.search } })}><Pencil size={14} />Edit</Btn>
          const resolve = (decision: Decision) => card && d({ type: 'core/resolve', id: card.id, decision })
          const approveAlone = () => d({ type: 'publishing/bulk', ids: [p.id], op: 'approve' })

          // The Ask: what this post waits for from Sam, why, and the one thing that moves it. Nothing when it waits for no one.
          let ask: { agents?: By[]; title: string; body?: ReactNode; acts?: ReactNode; alt?: ReactNode; tray?: Handoff } | null = null
          if (p.status === 'failed') {
            const fail = failureCardOf(s, p.id)
            const retry = (mode: Retry) => {
              const i = RETRY_OPTIONS.findIndex(o => o.mode === mode)
              d(fail ? { type: 'core/resolve', id: fail.id, decision: { kind: 'option', index: i, option: RETRY_OPTIONS[i].label } } : { type: 'publishing/retry', id: p.id, mode })
            }
            ask = {
              agents: ['atlas'], title: p.failure ? `${net} refused it at ${hhmm(p.failure.at)}` : 'Publishing failed',
              body: <p>{p.failure?.text ?? p.note}{fail?.why && <> <Why agent="atlas" title="Why it failed">{fail.why}</Why></>}</p>,
              // The same tray as its Needs-you card; without a card (Atlas retries alone), the three ways out as buttons.
              tray: fail,
              acts: <>
                <Btn variant="primary" onClick={() => retry('fix')}><RotateCw size={14} />{RETRY_OPTIONS[0].label}</Btn>
                <Btn onClick={() => retry('nolink')}>{RETRY_OPTIONS[1].label}</Btn>
                <Btn variant="ghost" onClick={() => retry('skip')}>{RETRY_OPTIONS[2].label}</Btn>
              </>,
            }
          } else if (p.status === 'paused' && s.publishing.hold) {
            ask = { title: 'You paused all publishing', body: <p>Nothing goes out until you resume.</p>, acts: <Btn variant="primary" onClick={() => d({ type: 'publishing/resumeAll' })}><Play size={14} />Resume publishing</Btn> }
          } else if (p.status === 'paused') {
            ask = { agents: ['atlas'], title: 'Paused by Atlas', body: <p>{p.note} It goes out on its own once the alert is over.</p>, acts: <Btn variant="primary" onClick={() => d({ type: 'publishing/resume', ids: [p.id] })}><Play size={14} />Resume this post</Btn> }
          } else if (card?.topic === WINDOW_TOPIC && card.options) {
            // The send window: Atlas scheduled it alone, Sam can still stop it. The reason is the Desk card's option.
            ask = {
              agents: ['atlas'], title: card.title, body: <p>{card.why}</p>,
              acts: <>
                <Menu align="start" trigger={<Btn variant="primary"><Hand size={14} />Stop it<ChevronDown size={14} /></Btn>} items={[
                  { heading: 'What’s wrong with it?' },
                  ...card.options.slice(1).map((o, i) => ({ label: o.label.replace('Stop: ', '').replace(/^./, c => c.toUpperCase()), onSelect: () => resolve({ kind: 'option', index: i + 1, option: o.label }) })),
                ]} />
                <Btn variant="ghost" onClick={() => resolve({ kind: 'option', index: 0, option: card.options![0].label })}>Let it go out</Btn>
              </>,
            }
          } else if (p.status === 'unapproved' || card?.lane === 'claire') {
            // With Claire: nothing is asked of Sam, but Sam can decide in her place (Agorapulse: force approve / reject).
            ask = {
              title: `Waiting on Claire${p.approval?.state === 'pending' ? ` since ${hhmm(p.approval.at)}` : ''}`,
              body: <p>Nothing to do: it goes out once she approves. You can also decide in her place; Atlas tells her in the post’s comments.</p>,
              acts: <>
                <Btn onClick={() => d({ type: 'publishing/force', id: p.id, verdict: 'approve' })}><Check size={14} />Approve anyway</Btn>
                <Menu align="start" trigger={<Btn variant="ghost">Reject<ChevronDown size={14} /></Btn>} items={[
                  { heading: 'Why?' },
                  ...['Off brand', 'Wrong timing', 'Wrong facts'].map(reason => ({ label: reason, onSelect: () => d({ type: 'publishing/force', id: p.id, verdict: 'reject', reason }) })),
                ]} />
              </>,
            }
          } else if (card) {
            const chain: AgentId[] = card.chain?.length ? card.chain : [card.agent]
            const last = card.thread?.at(-1)
            let acts: ReactNode
            let alt: ReactNode
            if (card.field) {
              acts = (
                <form onSubmit={e => { e.preventDefault(); if (answer.trim()) { resolve({ kind: 'answer', text: answer.trim() }); setAnswer('') } }}>
                  <label htmlFor="pd-answer">{card.field.label}</label>
                  <input id="pd-answer" className="input" value={answer} onChange={e => setAnswer(e.target.value)} placeholder={card.field.placeholder} autoComplete="off" />
                  <Btn type="submit" variant="primary" disabled={!answer.trim()}><Check size={14} />Add {card.field.label.toLowerCase().replace(/^promo /, '')} and schedule</Btn>
                </form>
              )
            } else if (card.options?.length) {
              acts = undefined
            } else {
              acts = <Btn variant="primary" onClick={() => resolve({ kind: 'approve' })}><Check size={14} />Approve and schedule</Btn>
              // Asking for a rewrite is your answer, not Atlas's suggestion (matrix §18 « Action groups »).
              alt = pending && <Menu align="start" trigger={<Btn size="sm">Request changes<ChevronDown size={14} /></Btn>} items={[
                { heading: `Ask ${agentName(card.agent)} to rewrite it` },
                ...['Make it shorter', 'Make it warmer', 'Make it more formal'].map(text => ({ label: text, onSelect: () => d({ type: 'core/thread', id: card.id, text }) })),
              ]} />
            }
            ask = {
              agents: chain, title: card.kind === 'approval' ? `${agentName(card.agent)} needs your approval` : card.title,
              body: <>
                <p><b>{chain.map(agentName).join(' → ')}:</b> {card.context}{card.kind === 'approval' && p.at > now && <> It goes out <b>{longWhen(p.at)}</b> once you approve.</>}
                  {/* The setting, the Playbook rule and the confidence: one click away (matrix §13). Already in a sheet, so a popover. */}
                  {(card.why || !!card.rules?.length || !!card.confidence) && <> <Why agent={card.agent} title={`Why ${agentName(card.agent)} asks`} rules={card.rules} confidence={card.confidence}>{card.why && <p>{card.why}</p>}</Why></>}
                </p>
                {last?.from === 'agent' && card.thread!.some(m => m.from === 'you') && <p aria-live="polite"><b>{agentName(card.agent)}:</b> {last.text}</p>}
              </>,
              acts, alt,
              // Options of a Desk card: the Desk's own tray (the field keeps its local form: it fills the preview live).
              tray: card.options?.length && !card.field ? card : undefined,
            }
          } else if (p.status === 'needs') {
            ask = {
              agents: ['atlas'], title: p.waiting === 'visual' ? 'Atlas needs a visual' : 'Atlas needs your approval', body: p.note && <p>{p.note}</p>,
              acts: p.waiting === 'visual'
                ? <BtnLink variant="primary" to={`/publishing/media?for=${p.id}`}><ImageUp size={14} />Upload it in Media</BtnLink>
                : <Btn variant="primary" onClick={approveAlone}><Check size={14} />Approve and schedule</Btn>,
              alt: p.waiting !== 'visual' && edit,
            }
          } else if (p.status === 'draft' && waitsFor(s, p)) {
            ask = { title: 'This draft isn’t ready', body: <p>It still needs {waitsFor(s, p)} before it can be scheduled.</p>, acts: edit }
          } else if (p.status === 'draft') {
            ask = {
              title: p.at > now ? 'Schedule this draft?' : 'Its slot has passed',
              body: <p>{p.note ? `${p.note} ` : ''}{p.at > now ? <>Scheduling puts it out <b>{longWhen(p.at)}</b>.</> : 'Pick a new time to schedule it.'}</p>,
              acts: p.at > now
                ? <Btn variant="primary" onClick={approveAlone}><CalendarCheck size={14} />Schedule it</Btn>
                : <Btn variant="primary" onClick={() => setDialog({ kind: 'reschedule', ids: [p.id] })}><CalendarClock size={14} />Pick a new time</Btn>,
            }
          }


          // Activity: the Desk card, its thread, the post's history and comments, oldest first.
          const commentAt = new Set((p.comments ?? []).map(c => c.at))
          const lines: Line[] = [
            ...(card?.at && card.lane !== 'claire' && card.topic !== WINDOW_TOPIC ? [{ at: card.at, by: card.agent as By, named: true, text: card.kind === 'approval' ? 'asked for your approval on the Desk' : 'asked you on the Desk' }] : []),
            ...(card?.thread ?? []).filter(m => !(m.from === 'agent' && m.text === card!.why)).map(m => ({ at: m.at, by: (m.from === 'agent' ? card!.agent : m.from) as By, named: m.from === 'you', said: m.from !== 'you', text: m.from === 'you' ? `asked “${m.text}”` : m.text })),
            ...(p.history ?? []).filter(h => !commentAt.has(h.at)).map(h => ({ at: h.at, by: actorOf(h.text), text: h.text })),
            ...(p.comments ?? []).map(c => ({ at: c.at, by: c.from as By, said: true, text: c.text })),
            ...(p.status === 'published' ? [{ at: p.at, text: `Published on ${net}` }] : []),
          ].sort((a, b) => a.at! - b.at!)
          const flags = pending?.text.filter((x): x is Exclude<Flagged, string> => typeof x !== 'string') ?? []

          // Live fill: what Sam types into a missing slot shows in the preview, where it will land.
          const typed = card?.field ? answer.trim().toUpperCase() : ''
          const caption = pending ? flat(pending.text) : captionOf(p)
          const shown = typed ? caption.replace(SLOT, typed) : caption

          const approval = p.approval?.forced ? (p.approval.state === 'approved' ? `Approved by you, without Claire, ${shortWhen(p.approval.at)}` : `Rejected by you, ${shortWhen(p.approval.at)}`)
            : p.approval ? `${APPROVAL[p.approval.state]}${p.approval.state === 'pending' ? ` since ${hhmm(p.approval.at)}` : `, ${shortWhen(p.approval.at)}`}`
            : card?.kind === 'approval' || (p.status === 'needs' && !card?.field && p.waiting !== 'visual') ? 'Waiting on you' : 'Not needed'

          return (
            <div className="obj-panel">
              {ask && (ask.tray ? <TrayAsk h={ask.tray} agents={ask.agents} title={ask.title}>{ask.body}</TrayAsk> : <Ask agents={ask.agents} title={ask.title} actions={ask.acts} alt={ask.alt}>{ask.body}</Ask>)}
              <ObjectBody
                main={<>
                  <NetworkPreview network={p.network} who={account} aspect={clipAspect(s, p)} text={shown} fill={typed ? [typed] : []} media={pending?.media ?? p.media} words={[]} stats={p.stats} status={p.status} at={p.at} format={p.format} firstComment={commentOf(p)} />
                  {pending && flat(pending.text) !== p.text && <p className="obj-note">You see the version on the Desk card: approving schedules this text.</p>}
                  {flags.map(f => <p key={f.text} className="obj-note"><TriangleAlert size={14} aria-hidden /><span>Atlas isn’t sure about “{f.text}”: {f.note}</span></p>)}
                </>}
                aside={<>
                  {p.status === 'published' && (
                    <Section title="Results">
                      {perf ? <>
                        <Metrics items={[
                          { label: 'Reach', value: perf.reach.toLocaleString('en-GB'), note: `${perf.ratio}× your ${net} median (${Math.round(perf.medianReach).toLocaleString('en-GB')})` },
                          { label: 'Engagement rate', value: `${perf.er}%`, note: `${perf.er >= perf.medianEr ? 'Above' : 'Below'} the median (${perf.medianEr}%)` },
                        ]} />
                        <p className="obj-note"><Mark agent="atlas" /><span><b>Atlas:</b> {perf.reading}</span></p>
                      </> : p.stats
                        ? <Metrics items={[{ label: 'Reach', value: p.stats.reach.toLocaleString('en-GB') }, { label: 'Engagement rate', value: `${p.stats.er}%` }]} />
                        : <Empty inline title="No results yet." />}
                      {/* The results' own next steps stay in sight: a second run, then Insights. */}
                      <div className="row tight">
                        {perf0?.worth && (idea0 ? <BtnLink to={`/publishing/ideas/${idea0.id}`}>In Ideas: review it</BtnLink>
                          : <Btn className="suggested" title="Suggested by Atlas: he writes a fresh take for Ideas" onClick={() => d({ type: 'publishing/recycle', id: p.id })}><Mark agent="atlas" />Recycle it</Btn>)}
                        {!loc.pathname.startsWith('/insights') && <BtnLink variant="ghost" to="/insights/explore"><ChartLine size={14} />See in Insights</BtnLink>}
                      </div>
                    </Section>
                  )}
                  <Props rows={[
                    { label: p.status === 'published' ? 'Published' : 'Publishes', value: <><span>{longWhen(p.at)}</span><span className="muted t-sm">{until(p.at, now)}</span>{p.status !== 'published' && <Tip label="Reschedule"><Btn size="xs" variant="ghost" icon aria-label="Reschedule" onClick={() => setDialog({ kind: 'reschedule', ids: [p.id] })}><CalendarClock size={12} /></Btn></Tip>}</> },
                    { label: 'Profile', value: <><SocialAvatar name={account.name} network={p.network} org size={24} /><span>{account.name}</span>{account.handle !== account.name && <span className="muted">{account.handle}</span>}<span className="muted">· {net}</span></> },
                    { label: 'Format', value: FORMAT_LABEL[p.format ?? 'post'] },
                    { label: 'Pillar', value: p.pillar },
                    { label: 'Campaign', value: p.campaign && (p.campaignId ? <Link to={`/strategy/campaigns/${p.campaignId}`}>{p.campaign}</Link> : p.campaign) },
                    queue && { label: 'Queue', value: <Link to="/publishing/queues">{queue.name}</Link> },
                    { label: 'Assigned to', value: <Select label="Assigned to" value={p.assignee ?? NOBODY} onChange={v => d({ type: 'publishing/assign', ids: [p.id], to: v === NOBODY ? undefined : v as Assignee })}
                      options={[{ value: NOBODY, label: 'Nobody' }, ...(Object.keys(ROSTER) as Assignee[]).map(k => ({ value: k, label: ROSTER[k].name, hint: ROSTER[k].role }))]} /> },
                    p.link && { label: 'Link', value: <span className="pd-link mono">{shownLink(p.link)}</span> },
                    p.firstComment && { label: 'First comment', value: p.firstComment },
                    { label: 'Labels', value: p.labels?.length ? <LabelsEdit p={p} /> : undefined, empty: <LabelsEdit p={p} /> },
                  ]} />
                  {/* Who wrote it, where approval stands, the link's tracking: one click away (matrix §13, a popover inside a sheet). */}
                  <InfoPop label="More info">
                    <dl className="obj-props">
                      <div><dt>Written by</dt><dd><Who by={p.author === 'atlas' ? 'atlas' : 'you'} /><span>{p.author === 'atlas' ? 'Atlas' : 'You'}</span></dd></div>
                      <div><dt>Approval</dt><dd>{approval}</dd></div>
                      {p.link?.utm && <div><dt>Link tracking</dt><dd className="pd-link">{p.link.url}?{query(p.link)}</dd></div>}
                    </dl>
                  </InfoPop>
                  <Timeline lines={lines} empty="No activity recorded on this post yet." composer={{ placeholder: 'Comment for the team or Atlas…', onSend: text => d({ type: 'publishing/comment', id: p.id, text }) }} />
                </>}
              />
            </div>
          )
        })()}
      </Sheet>
      <Dialogs dialog={dialog} onClose={() => setDialog(null)} />
    </>
  )
}
