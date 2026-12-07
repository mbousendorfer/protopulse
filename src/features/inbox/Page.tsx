import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { MapPin,
  Settings2, ArrowUpRight, CheckCheck, ChevronDown, ChevronUp, ListFilter, EyeOff, Eye, Hand, Mail, MessageSquare, MoreHorizontal,
  Ban, Heart, ListChecks, MessageSquareText, OctagonAlert, Trash2, Paperclip, Plus, Send, ShoppingBag, StickyNote, Tag, Undo2, UserRound, X,
} from 'lucide-react'
import type { Network } from '../../app/types'
import { useNow, useStore } from '../../app/store'
import { ago, DAY, hhmm, left } from '../../app/time'
import { NETWORK_LABEL } from '../../data/agents'
import { assignNoteOf, CONTACTS, hiddenOf, isSpam, ROSTER, TEAMMATES, withTeam, type HiddenBy, type Assignee, type ConvStatus, type ConvType, type Conversation, type Sentiment } from '../../data/inbox'
import { Btn, BtnLink, Empty, Filters as StateFilters, FlagText, Kbd, Mark, Menu, Meta, Metrics, Net, PageHead, Pill, Pop, SearchField, SectionHead, Select, SelectBtn, Seg, Suggests, Switch, Tabs, Tip, Toggles, type MenuItem } from '../../ui'
import { Ask, Props, Section, Who } from '../../ui/ObjectPanel'
import { CountBadge, InlineConfirm } from '../../ui/Feedback'
import { SocialAvatar } from '../../ui/SocialAvatar'
import { AgentAvatar } from '../../ui/Avatar'
import { BulkBar, SelectAll, SelectBox, useSelection } from '../../ui/Selection'
import { AgentBrief, NeedCard, NeedsStack } from '../../ui/AgentPage'
import { Spark } from '../../ui/charts'
import { canModerate, claireOn, deleteWarning, dur, dmId, fanOf, PUBLIC, needsYou, type ModOp, virtualConvs, waitOf, waitSince, waitingOn, type BulkOp } from './slice'
import { RulesSheet } from './RulesSheet'
import { translate } from './translate'
import { ACCOUNTS, accountById, accountLabel } from '../publishing/accounts'
import { DATES, describe, fromSearch, HIDDEN_BY, isEmpty, matchFilters, postKey, toSearch, type Filters } from './filters'
import { SavedSheet } from './SavedSheet'
import { LabelsSheet } from './LabelsSheet'
import { fill, toTemplate } from './saved'
import { thenText, whenText } from './rules'
import { historyOf, type Actor, type HistoryLine } from './history'
import { itemsOf, personOf } from './person'
import './inbox.css'
import { MoreInfo, Why } from '../../ui/More'
import { gist } from '../../ui/gist'
import { cap, dayStats, escalationFacts, flagsOf, Kind, lastAnswer, lastText, leadOf, Mood, NEED_RANK, needOf, reasonOf, ReplyLine, SENT, Trigger, TYPE_LABEL, WaitTag } from './parts'

type View = 'team' | 'approve' | 'review' | 'leo' | 'yanis' | 'handled' | 'hidden' | 'all' | 'claire' | 'mine' | 'negative'
/** Views that are one person's work. */
const PEOPLE: Partial<Record<View, Assignee>> = { mine: 'sam', claire: 'claire', leo: 'leo', yanis: 'yanis' }
/** The states in the Filters row (matrix §14); the other views are in the Views menu. */
const STATES: View[] = ['all', 'team', 'approve', 'review', 'handled', 'hidden']
const DAY_START = (t: number) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() }
const onTeam = (c: Conversation) => waitingOn(c) && !needsYou(c)
const VIEWS: { id: View; label: string; match: (c: Conversation, now: number) => boolean; saved?: boolean }[] = [
  // Waiting on Claire, or assigned to Léo or Yanis: nothing for Sam to do.
  { id: 'team', label: 'With the team', match: onTeam },
  // Agorapulse's « To approve »: what waits on Claire's OK.
  { id: 'approve', label: 'Waiting on Claire', match: c => c.status === 'claire' },
  // Agorapulse's core status: not looked at by anyone yet. Nova reviews what she settles alone.
  { id: 'review', label: 'To review', match: c => !c.reviewed },
  { id: 'handled', label: 'Handled by Nova', match: c => c.status === 'auto' },
  { id: 'hidden', label: 'Hidden', match: c => c.status === 'hidden' },
  { id: 'all', label: 'All', match: () => true },
  // The team: one view per person (listed under Team, not Saved views).
  { id: 'mine', label: 'You', match: c => c.assignee === 'sam' },
  { id: 'claire', label: 'Claire Dubois', match: c => c.assignee === 'claire' },
  { id: 'leo', label: 'Léo Marchand', match: c => c.assignee === 'leo' },
  { id: 'yanis', label: 'Yanis Haddad', match: c => c.assignee === 'yanis' },
  { id: 'negative', label: 'Negative today', match: (c, now) => c.sentiment === 'negative' && c.at >= DAY_START(now), saved: true },
]

const dayLabel = (t: number, now: number) => DAY_START(t) === DAY_START(now) ? 'Today' : DAY_START(t) === DAY_START(now - DAY) ? 'Yesterday' : new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

type Chip = { k: string; t: ReactNode; n?: number; off: () => void }
type Sort = 'newest' | 'oldest' | 'urgent' | 'intent' | 'waiting'
const REVIEWS_STAY = 'Reviews can’t be hidden, reported or deleted'
const SORTS: { id: Sort; label: string }[] = [{ id: 'waiting', label: 'Waiting longest' }, { id: 'newest', label: 'Newest first' }, { id: 'oldest', label: 'Oldest first' }, { id: 'urgent', label: 'Most urgent' }, { id: 'intent', label: 'Buying intent' }]
const URGENCY: Record<ConvStatus, number> = { escalated: 0, draft: 1, claire: 2, takeover: 3, new: 4, you: 5, auto: 6, hidden: 7 }

const STATUS: Record<ConvStatus, { label: string; tone?: 'alert' | 'caution' | 'ok' }> = {
  auto: { label: 'Auto-replied', tone: 'ok' }, draft: { label: 'Draft ready', tone: 'caution' }, escalated: { label: 'Escalated', tone: 'alert' },
  hidden: { label: 'Hidden' }, new: { label: 'New' }, you: { label: 'You replied' }, claire: { label: 'Waiting on Claire' }, takeover: { label: 'You took over' },
}
function AssigneeFace({ who, size = 24 }: { who?: Assignee; size?: 16 | 24 }) {
  if (!who) return null
  return who === 'claire' ? <span title="Assigned to Claire">{size === 16 ? <AgentAvatar agent="claire" mono size={16} title="Claire" /> : <Mark agent="claire" />}</span> : <span title={who === 'sam' ? 'Assigned to you' : `Assigned to ${ROSTER[who].name}`}><SocialAvatar name={ROSTER[who].name} size={size === 16 ? 16 : 24} /></span>
}
/** The status, said with the right person: "Léo replied", "Yanis is replying", "With Léo". One tone map for row and panel. */
function statusOf(c: Conversation) {
  if (onTeam(c) && needOf(c) === 'team') return { label: `With ${ROSTER[c.assignee!].short}` }
  const by = [...c.messages].reverse().find(m => m.from === 'you')?.by
  if (c.status === 'you' && by && by !== 'sam') return { ...STATUS.you, label: `${ROSTER[by].short} replied` }
  if (c.status === 'takeover' && c.assignee && c.assignee !== 'sam') return { ...STATUS.takeover, label: `${ROSTER[c.assignee].short} is replying` }
  if (c.status === 'auto' && c.choice?.did === 'like') return { ...STATUS.auto, label: 'Liked, no reply' }
  if (c.status === 'auto' && c.queued) return { ...STATUS.auto, label: `Replies at ${hhmm(c.queued.at)}` }
  if (c.status === 'claire' && c.nudged) return { ...STATUS.claire, label: `Waiting on Claire · nudged ${hhmm(c.nudged)}` }
  const hid = hiddenOf(c)
  if (hid) { const who = hid === 'rule' ? 'a rule' : HIDDEN_BY[hid]; return { ...STATUS.hidden, label: c.removed ? `Deleted by ${who}` : isSpam(c) ? `Spam · ${cap(who)}` : `Hidden by ${who}` } }
  return STATUS[c.status]
}

export default function InboxPage() {
  const { s, d } = useStore()
  const params = useParams()
  const nav = useNavigate()
  const now = useNow(5000)
  const id = params['*'] || undefined
  const [params2] = useSearchParams()
  const asked = VIEWS.find(x => x.id === params2.get('view'))?.id
  const [view, setView] = useState<View>(asked ?? 'all')
  // A link can open a view (the Desk's spam lane opens Hidden).
  useEffect(() => { if (asked) { setView(asked); setLabel(null); setPost(undefined) } }, [asked])
  const [label, setLabel] = useState<string | null>(params2.get('label'))
  // A link can open one label (Sage's campaign page opens its campaign label).
  const askedLabel = params2.get('label')
  useEffect(() => { if (askedLabel) { setLabel(askedLabel); setView('all') } }, [askedLabel])
  const [network, setNetwork] = useState<Network | 'all'>('all')
  const [type, setType] = useState<ConvType | 'all'>('all')
  const [sentiment, setSentiment] = useState<Sentiment | 'all'>('all')
  const [intent, setIntent] = useState(false)
  const [q, setQ] = useState('')
  const [date, setDate] = useState<Filters['date']>()
  const [post, setPost] = useState<string>()
  const [account, setAccount] = useState<string>()
  const [who, setWho] = useState<Filters['who']>()
  const [review, setReview] = useState<Filters['review']>()
  const [hiddenBy, setHiddenBy] = useState<HiddenBy>()
  const [spam, setSpam] = useState(false)
  const [removed, setRemoved] = useState(false)
  const f: Filters = { network: network === 'all' ? undefined : network, type: type === 'all' ? undefined : type, sentiment: sentiment === 'all' ? undefined : sentiment, intent, date, who, review, label: label ?? undefined, q, post, account, hiddenBy, spam, removed }
  const apply = (x: Filters, to: View = 'all') => {
    setNetwork(x.network ?? 'all'); setType(x.type ?? 'all'); setSentiment(x.sentiment ?? 'all'); setIntent(!!x.intent)
    setDate(x.date); setWho(x.who); setReview(x.review); setPost(x.post); setAccount(x.account); setLabel(x.label ?? null); setQ(x.q ?? ''); setHiddenBy(x.hiddenBy); setSpam(!!x.spam); setRemoved(!!x.removed)
    // « Waiting on Claire » and « To review » are states, not filters (matrix §3): a link or a saved view that asks for one opens the state.
    setView(x.approval ? 'approve' : to)
  }
  // ⌘K opens the Inbox with filters in the URL ("negative Instagram DMs this week").
  const asking = params2.toString()
  useEffect(() => { const x = fromSearch(params2); if (x) apply(x) }, [asking]) // eslint-disable-line react-hooks/exhaustive-deps
  const askedSort = SORTS.find(x => x.id === params2.get('sort'))?.id
  const [sort, setSort] = useState<Sort>(askedSort ?? 'newest')
  useEffect(() => { if (askedSort) setSort(askedSort) }, [askedSort])

  const all = useMemo(() => [...virtualConvs(s), ...s.inbox.convs.map(withTeam)], [s])
  // A saved view from before Needs you left the filters falls back to All.
  const v = VIEWS.find(x => x.id === view) ?? VIEWS.find(x => x.id === 'all')!
  const list = useMemo(() => all
    .filter(c => v.match(c, now) && matchFilters(c, f, now))
    .sort((a, b) => sort === 'waiting' ? Number(waitingOn(b)) - Number(waitingOn(a)) || (waitingOn(a) ? waitSince(a) - waitSince(b) : b.at - a.at) : sort === 'oldest' ? a.at - b.at : sort === 'urgent' ? URGENCY[a.status] - URGENCY[b.status] || b.at - a.at : sort === 'intent' ? (b.intent ?? 0) - (a.intent ?? 0) || b.at - a.at : b.at - a.at),
  [all, v, now, label, network, type, sentiment, intent, q, sort, date, who, review, post, account, hiddenBy, spam, removed]) // eslint-disable-line react-hooks/exhaustive-deps
  const ids = useMemo(() => list.map(c => c.id), [list])
  const sel = useSelection(ids, `${view}|${toSearch(f)}`)
  const current = all.find(c => c.id === id)

  // Deep link to a conversation the list doesn't show (other view, label or filter): drop what hides it so it stays visible.
  useEffect(() => { if (current && !list.some(x => x.id === current.id)) apply({}, v.match(current, now) ? view : 'all') }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  // ↑/↓ or J/K move between conversations while one is open; Esc closes it.
  useEffect(() => {
    if (!current) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target instanceof Element ? e.target : null
      if (t?.closest('input, textarea, [role="dialog"], [role="menu"]') || e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toLowerCase()
      const i = ids.indexOf(current.id)
      if (k === 'arrowdown' || k === 'j') { e.preventDefault(); const n = ids[Math.min(ids.length - 1, i + 1)]; if (n) nav(`/inbox/${n}`) }
      if (k === 'arrowup' || k === 'k') { e.preventDefault(); const n = ids[Math.max(0, i - 1)]; if (n) nav(`/inbox/${n}`) }
      if (k === 'escape' && !sel.count) nav('/inbox')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [current, ids, nav, sel.count])

  const filtersOn = !isEmpty(f)
  // Posts with comments, the ones with comments waiting on the team first.
  const posts = useMemo(() => {
    const by = new Map<string, { key: string; network: Network; n: number; waiting: number; at: number }>()
    for (const c of all) {
      const k = postKey(c)
      if (!k) continue
      const p = by.get(k) ?? { key: k, network: c.network, n: 0, waiting: 0, at: 0 }
      by.set(k, { ...p, n: p.n + 1, waiting: p.waiting + (waitingOn(c) ? 1 : 0), at: Math.max(p.at, c.at) })
    }
    return [...by.values()].sort((a, b) => b.waiting - a.waiting || b.n - a.n || b.at - a.at)
  }, [all])
  const clear = () => apply({}, view)
  // The rare filters fold under « More filters » (open by itself when one of them is on).
  const rare = !!(account || review || hiddenBy || spam || removed)
  const [more, setMore] = useState(rare)
  const FILTERS = <>
    <Select label="Network" value={network} onChange={setNetwork}
      options={[{ value: 'all', label: 'All networks' }, ...(Object.keys(NETWORK_LABEL) as Network[]).map(n => ({ value: n, label: <span className="ib-opt"><Net n={n} size={16} />{NETWORK_LABEL[n]}</span> }))]} />
    <Select label="Type" value={type} onChange={setType} options={[{ value: 'all', label: 'All types' }, ...(Object.keys(TYPE_LABEL) as ConvType[]).map(t => ({ value: t, label: TYPE_LABEL[t] }))]} />
    <Select label="Sentiment" value={sentiment} onChange={setSentiment} options={[{ value: 'all', label: 'Any sentiment' }, ...(Object.keys(SENT) as Sentiment[]).map(t => ({ value: t, label: <Mood s={t} /> }))]} />
    <Select label="Date" value={date ?? 'any'} onChange={x => setDate(x === 'any' ? undefined : x)} options={[{ value: 'any', label: 'Any date' }, ...(Object.keys(DATES) as NonNullable<Filters['date']>[]).map(x => ({ value: x, label: DATES[x] }))]} />
    <Select label="Assignee" value={who ?? 'anyone'} onChange={x => setWho(x === 'anyone' ? undefined : x)}
      options={[{ value: 'anyone', label: 'Anyone' }, { value: 'none', label: 'Not assigned' }, ...(Object.keys(ROSTER) as Assignee[]).map(k => ({ value: k, label: `Assigned to ${ROSTER[k].short}` }))]} />
    <Switch checked={intent} onChange={setIntent} label="Buying intent" />
    <Btn size="xs" variant="ghost" className="self-start" aria-expanded={more || rare} onClick={() => setMore(m => !m)}>{more || rare ? 'Fewer filters' : 'More filters'}<ChevronDown size={12} className={more || rare ? 'ib-flip' : ''} aria-hidden /></Btn>
    {(more || rare) && <>
      <Select label="Profile" value={account ?? 'all'} onChange={x => setAccount(x === 'all' ? undefined : x)}
        options={[{ value: 'all', label: 'All profiles' }, ...ACCOUNTS.filter(a => all.some(c => (c.account ?? c.network) === a.id)).map(a => ({ value: a.id, label: <span className="ib-opt"><Net n={a.network} size={16} />{accountLabel(a)}</span>, hint: a.handle }))]} />
      <Select label="Review status" value={review ?? 'any'} onChange={x => setReview(x === 'any' ? undefined : x)} options={[{ value: 'any', label: 'Any review status' }, { value: 'todo', label: 'To review' }, { value: 'done', label: 'Reviewed' }]} />
      <Select label="Hidden by" value={hiddenBy ?? 'any'} onChange={x => setHiddenBy(x === 'any' ? undefined : x)}
        options={[{ value: 'any', label: 'Hidden by anyone' }, ...(Object.keys(HIDDEN_BY) as HiddenBy[]).map(k => ({ value: k, label: `Hidden by ${HIDDEN_BY[k]}`, hint: <span className="num">{all.filter(c => hiddenOf(c) === k).length}</span> }))]} />
      <Switch checked={spam} onChange={setSpam} label="Marked as spam" />
      <Switch checked={removed} onChange={setRemoved} label="Deleted from the network" />
    </>}
  </>
  const postTitle = (k: string) => k.replace(/^[^“]*“|”$/g, '')
  const postNet = post ? all.find(c => postKey(c) === post)?.network : undefined
  // Each filter that is on, said once as a chip that removes it (matrix §3): the post a list is about is one of them.
  const chips = ([
    label && { k: 'label', t: <><Tag size={12} aria-hidden />{label}</>, off: () => setLabel(null) },
    post && { k: 'post', t: <>{postNet && <Net n={postNet} size={14} />}<span className="ib-chip-text">On “{postTitle(post)}”</span></>, n: all.filter(c => postKey(c) === post).length, off: () => setPost(undefined) },
    network !== 'all' && { k: 'network', t: NETWORK_LABEL[network], off: () => setNetwork('all') },
    type !== 'all' && { k: 'type', t: TYPE_LABEL[type], off: () => setType('all') },
    sentiment !== 'all' && { k: 'sentiment', t: SENT[sentiment], off: () => setSentiment('all') },
    account && { k: 'account', t: accountLabel(accountById(account)), off: () => setAccount(undefined) },
    date && { k: 'date', t: DATES[date], off: () => setDate(undefined) },
    who && { k: 'who', t: who === 'none' ? 'Not assigned' : `Assigned to ${ROSTER[who].short}`, off: () => setWho(undefined) },
    review && { k: 'review', t: review === 'todo' ? 'To review' : 'Reviewed', off: () => setReview(undefined) },
    intent && { k: 'intent', t: 'Buying intent', off: () => setIntent(false) },
    hiddenBy && { k: 'hiddenBy', t: `Hidden by ${HIDDEN_BY[hiddenBy]}`, off: () => setHiddenBy(undefined) },
    spam && { k: 'spam', t: 'Marked as spam', off: () => setSpam(false) },
    removed && { k: 'removed', t: 'Deleted', off: () => setRemoved(false) },
  ] as (Chip | false | null | undefined | '')[]).filter((x): x is Chip => !!x)
  // The Filters button counts what its popover holds (search, label and post have their own place).
  const inPop = chips.filter(x => x.k !== 'label' && x.k !== 'post').length
  const [naming, setNaming] = useState<string | null>(null)
  const [savedId, setSavedId] = useState<string | null>(null)
  const labels = [...new Set([...s.inbox.labels, ...all.flatMap(c => c.labels ?? [])])]
  const labelsOpen = params2.get('labels') === '1'
  const rulesOpen = params2.get('rules') === '1'
  const setRules = (o: boolean) => nav({ search: o ? '?rules=1' : '' })
  const savedOpen = params2.get('saved') === '1'
  const [savedSeed, setSavedSeed] = useState<string>()
  const setSaved = (o: boolean) => { if (!o) setSavedSeed(undefined); nav({ search: o ? '?saved=1' : '' }) }

  const picked = list.filter(c => sel.has(c.id))
  const run = (op: BulkOp) => { d({ type: 'inbox/bulk', ids: picked.map(c => c.id), ...op }); sel.clear() }
  const mod = (op: ModOp) => { d({ type: 'inbox/moderate', ids: picked.map(c => c.id), op }); sel.clear(); setConfirmDelete(false) }
  const [confirmDelete, setConfirmDelete] = useState(false)
  const deletable = picked.filter(canModerate).length
  const drafts = picked.filter(c => (c.status === 'draft' || c.status === 'escalated') && c.draft?.length).length
  const allHidden = picked.length > 0 && picked.every(c => c.status === 'hidden')
  const allReviewed = picked.length > 0 && picked.every(c => c.reviewed)

  const count = (x: View) => all.filter(c => VIEWS.find(y => y.id === x)!.match(c, now)).length
  const states = STATES.filter(x => x === 'all' || count(x) > 0)
  const pickState = (x: View) => { setView(x); setLabel(null); setPost(undefined); setSavedId(null) }
  // Needs you (agent page layout 01/12): what waits on Sam, the one to answer first on top, then what only he can decide,
  // the passages to check, what is ready to send. Its own list, above the workspace, whatever the workspace filters.
  const waiting = useMemo(() => all.filter(needsYou), [all])
  const lead = leadOf(s, waiting, now)
  const needs = useMemo(() => [...waiting].sort((a, b) => Number(b === lead) - Number(a === lead) || NEED_RANK[needOf(a)] - NEED_RANK[needOf(b)] || waitSince(a) - waitSince(b)), [waiting, lead])
  const ready = needs.filter(c => needOf(c) === 'ready' && c.draft?.length)
  const st = dayStats(s, all, now)
  const late = waiting.filter(c => waitOf(s, c, now)?.over).length
  const open = (c: Conversation) => (edit?: boolean) => nav(`/inbox/${c.id}`, { state: edit ? { edit: true } : undefined })
  // Everything that isn't a state: one menu (matrix §14 second criterion).
  const viewItems: MenuItem[] = [
    { heading: 'Team' },
    ...VIEWS.filter(x => PEOPLE[x.id]).map(x => {
      const mine = all.filter(c => c.assignee === PEOPLE[x.id] && waitingOn(c))
      const over = mine.filter(c => waitOf(s, c, now)?.over).length
      return { label: x.label, icon: <AssigneeFace who={PEOPLE[x.id]} size={16} />, hint: <span className="num">{mine.length}{over > 0 && <span className="ib-over"> · {over} over</span>}</span>, checked: view === x.id, onSelect: () => pickState(x.id) }
    }),
    { heading: 'Saved views' },
    ...s.inbox.views.map(x => ({ label: x.name, checked: savedId === x.id, onSelect: () => { apply(x.f, x.view as View); setSavedId(x.id) } })),
    ...VIEWS.filter(x => x.saved).map(x => ({ label: x.label, checked: view === x.id, onSelect: () => pickState(x.id) })),
    ...(posts.length ? [{ heading: 'By post' }, ...posts.slice(0, 4).map(p => ({ label: <span className="ellipsis">{postTitle(p.key)}</span>, icon: <Net n={p.network} />, hint: <span className="num">{p.waiting > 0 ? `${p.waiting} waiting` : p.n}</span>, checked: post === p.key, onSelect: () => apply({ post: p.key }) }))] : []),
    { heading: 'Labels' },
    ...labels.map(l => ({ label: l, icon: <Tag size={14} />, hint: <span className="num">{all.filter(c => c.labels?.includes(l)).length}</span>, checked: label === l, onSelect: () => { setLabel(l); setView('all') } })),
  ]
  // The Views button names a person or a saved view; a label or a post is already said by its chip.
  const viewName = savedId ? s.inbox.views.find(x => x.id === savedId)?.name : !STATES.includes(view) ? v.label : undefined
  const at = current ? ids.indexOf(current.id) : -1

  return (
    <div className="page ib-page">
      <PageHead agent="nova" title="Inbox">
        {/* Set up once, used rarely: one menu, like Video's Settings (UI refactor 28/11). */}
        <Menu align="end" trigger={<Btn variant="ghost"><Settings2 size={14} />Settings<ChevronDown size={12} /></Btn>} items={[
          { label: 'Saved replies', icon: <MessageSquareText size={14} />, hint: <span className="num">{s.inbox.saved.length}</span>, onSelect: () => setSaved(true) },
          { label: 'Rules', icon: <ListChecks size={14} />, hint: <span className="num">{s.inbox.rules.filter(r => r.on).length} on</span>, onSelect: () => setRules(true) },
          { label: 'Labels', icon: <Tag size={14} />, hint: <span className="num">{labels.length}</span>, onSelect: () => nav({ search: '?labels=1' }) },
        ]} />
      </PageHead>
      {/* While a conversation is open, the panel is the focus: the brief and Needs you step aside, and come back on close. */}
      {!current && <>
        <AgentBrief agent="nova"
          say={<>I handled {st.alone} of today’s {st.total} alone{lead ? <>; <Link to={`/inbox/${lead.id}`}>{lead.author}</Link> needs you first</> : ''}.</>}
          stats={[
            { label: 'Waiting on you', value: waiting.length, sub: late ? `${late} past target` : 'All within target', late: late > 0 },
            { label: 'Response time · today', value: `${st.onTarget}%`, unit: 'on target', sub: st.median !== undefined ? `Median first reply ${dur(st.median)}` : undefined },
            { label: 'New today', value: st.total, viz: <Spark data={st.hours} w={96} h={28} color="var(--chart)" label="New conversations per hour, today" />,
              sub: st.nets.slice(0, 3).map(([n, k]) => `${NETWORK_LABEL[n]} ${k}`).join(' · ') || undefined },
          ]} />
      </>}
      {/* Hidden, not unmounted, while a conversation is open: closing it comes back to the same card. */}
      <NeedsStack hidden={!!current} empty="Nothing needs you. Nova is watching your inboxes."
        action={ready.length > 1 && <Btn size="sm" onClick={() => d({ type: 'inbox/bulk', ids: ready.map(c => c.id), op: 'approve' })}><Send size={14} />Send all {ready.length} ready</Btn>}
        items={needs.map(c => ({ key: c.id, card: <NeedConvCard c={c} onOpen={open(c)} /> }))} />
      <RulesSheet open={rulesOpen} onOpenChange={setRules} labels={labels} />
      <SavedSheet open={savedOpen} onOpenChange={setSaved} seed={savedSeed} />
      <LabelsSheet open={labelsOpen} onOpenChange={o => nav({ search: o ? '?labels=1' : '' })} />
      {/* One filter bar (matrix §3): search, the states, then Views · Filters · Sort; what is on, as chips under it. */}
      <div className="sl-bar ib-bar">
        <div className="ib-bar-main">
          <SearchField value={q} onChange={setQ} placeholder="Search conversations" label="Search people and messages" />
          <StateFilters label="Show" value={viewName ? ('' as View) : view} onChange={pickState} items={states.map(x => ({ value: x, label: VIEWS.find(y => y.id === x)!.label, count: count(x) }))} />
        </div>
        <div className="ib-bar-side">
          <Menu align="end" trigger={<SelectBtn className="ib-views" aria-label={`Views${viewName ? `: ${viewName}` : ''}. Team, saved views, posts and labels`}><span className={viewName ? 'select-v ellipsis' : 'select-ph'}>{viewName ?? 'Views'}</span></SelectBtn>} items={viewItems} />
          <Pop align="end" trigger={<Btn size="sm" aria-label={inPop ? `Filters, ${inPop} on` : 'Filters'}><ListFilter size={14} /><span className="ib-sort-label">Filters</span>{inPop > 0 && <CountBadge n={inPop} />}</Btn>}>
            <div className="ib-filter-pop" role="group" aria-label="Filters">{FILTERS}</div>
          </Pop>
          <Select align="end" label="Sort" value={sort} onChange={setSort} options={SORTS.map(x => ({ value: x.id, label: x.label }))} />
        </div>
      </div>
      {filtersOn && (
        <div className="ib-active" role="group" aria-label="Filters on">
          <Toggles removable label="Filters on: click one to remove it" values={chips.map(x => x.k)} onChange={on => chips.filter(x => !on.includes(x.k)).forEach(x => x.off())}
            items={chips.map(x => ({ value: x.k, label: x.t, count: x.n, title: x.k === 'post' ? 'this post filter' : undefined }))} />
          {naming === null ? <>
            <Btn size="xs" variant="ghost" onClick={() => { clear(); setSavedId(null) }}>Clear</Btn>
            {savedId ? <Btn size="xs" variant="ghost" onClick={() => {
              const i = s.inbox.views.findIndex(x => x.id === savedId)
              if (i >= 0) d({ type: 'core/do', agent: 'nova', do: { type: 'inbox/viewDelete', id: savedId }, undo: [{ type: 'inbox/viewRestore', view: s.inbox.views[i], index: i }], text: `Deleted the view “${s.inbox.views[i].name}”`, link: '/inbox' })
              setSavedId(null)
            }}>Delete this view</Btn>
              : <Btn size="xs" variant="ghost" onClick={() => setNaming(cap(describe(f)))}>Save as view</Btn>}
          </> : (
            <form className="row tight nowrap" onSubmit={e => { e.preventDefault(); d({ type: 'inbox/viewAdd', view: { name: naming, view, f } }); setNaming(null) }}>
              <input className="input w-240" autoFocus value={naming} onChange={e => setNaming(e.target.value)} aria-label="Name of the view" maxLength={40} />
              <Btn size="sm" variant="ghost" onClick={() => setNaming(null)}>Cancel</Btn>
              <Btn size="sm" type="submit" disabled={!naming.trim()}>Save view</Btn>
            </form>
          )}
        </div>
      )}
      <div className={`ib-layout ${current ? 'has-current' : ''}`}>
        <section className="ib-list card sl-list" aria-label="Conversations">
          {/* The selection's actions are in the dock; the list head keeps Select all and the view's own action. */}
          <BulkBar count={sel.count} onClear={sel.clear} actions={[
            { label: drafts === sel.count ? `Send ${drafts}` : `Send ${drafts} of ${sel.count}`, icon: <Send size={14} />, primary: true, disabled: !drafts, onRun: () => run({ op: 'approve' }),
              title: drafts < sel.count ? `${sel.count - drafts} of them have no draft to send` : undefined },
            { label: allReviewed ? 'Mark not reviewed' : 'Mark reviewed', icon: <CheckCheck size={14} />, onRun: () => run({ op: 'reviewed', value: !allReviewed }) },
            { label: 'Assign', icon: <UserRound size={14} />, items: assignItems(v2 => run({ op: 'assign', value: v2 }), claireOn(s)) },
            { label: 'Label', icon: <Tag size={14} />, items: labels.map(l => ({ label: l, icon: <Tag size={14} />, onSelect: () => run({ op: 'label', value: l }) })),
              control: <LabelPicker labels={labels} onPick={l => run({ op: 'label', value: l })} /> },
            { label: 'Sentiment', items: (Object.keys(SENT) as Sentiment[]).map(x => ({ label: <Mood s={x} />, onSelect: () => run({ op: 'sentiment', value: x }) })) },
            { label: allHidden ? 'Unhide' : 'Hide', icon: allHidden ? <Eye size={14} /> : <EyeOff size={14} />, onRun: () => run({ op: allHidden ? 'unhide' : 'hide' }), disabled: !allHidden && !deletable, title: !allHidden && !deletable ? REVIEWS_STAY : undefined },
            { label: 'Like', icon: <Heart size={14} />, onRun: () => mod('like') },
            { label: 'Report as spam', icon: <OctagonAlert size={14} />, onRun: () => mod('spam'), disabled: !deletable, title: deletable ? undefined : REVIEWS_STAY },
            { label: 'Ban the authors', icon: <Ban size={14} />, onRun: () => mod('ban'), disabled: !deletable, title: deletable ? undefined : REVIEWS_STAY },
            { label: 'Delete…', icon: <Trash2 size={14} />, danger: true, onRun: () => setConfirmDelete(true), disabled: !deletable, title: deletable ? undefined : REVIEWS_STAY },
          ]} />
          <div className="ib-list-head">
            <SelectAll sel={sel} label="Select every conversation in this view" />
            <span className="t-sm muted grow num">{list.length} conversation{list.length === 1 ? '' : 's'}</span>
            {view === 'review' && list.length > 0 && !sel.count && <Btn size="sm" onClick={() => d({ type: 'inbox/bulk', ids, op: 'reviewed', value: true })}><CheckCheck size={14} />Review all {list.length}</Btn>}
          </div>
          {sel.count > 0 && confirmDelete && (
            <div className="ib-confirm"><InlineConfirm danger confirm={`Delete ${deletable}`} onCancel={() => setConfirmDelete(false)} onConfirm={() => mod('delete')}>
              Deleting removes {deletable === 1 ? 'it' : `these ${deletable}`} from the networks for good. Nova keeps a copy here.{deletable < sel.count ? ` ${sel.count - deletable} reviews can’t be deleted.` : ''}
            </InlineConfirm></div>
          )}

          {!list.length ? (
            view === 'review' && !filtersOn ? <Empty icon={<CheckCheck size={18} />} title="Everything is reviewed" body="New conversations land here until someone looks at them." />
              : <Empty title="No conversations here" body="Try another view or clear the filters." action={filtersOn ? <Btn size="sm" onClick={clear}>Clear filters</Btn> : undefined} />
          ) : (
            <ul className="ib-rows">
              {list.map((c, i) => {
                // Sorted by date, the list is cut by day: a conversation from yesterday is under « Yesterday ».
                const day = (sort === 'newest' || sort === 'oldest') && (i === 0 || DAY_START(list[i - 1].at) !== DAY_START(c.at)) ? dayLabel(c.at, now) : null
                return (
                  <Fragment key={c.id}>
                    {day && <li className="ib-day"><SectionHead as="h3" title={day} /></li>}
                    <ConvRow c={c} view={v} sort={sort} intent={intent} sel={sel} current={c.id === id} now={now} />
                  </Fragment>
                )
              })}
            </ul>
          )}
        </section>

        {current ? <ConversationPanel c={current} labels={labels} onClose={() => nav('/inbox')} onSaveReply={t => { setSavedSeed(t); setSaved(true) }} onPost={p => apply({ post: p })}
          prev={at > 0 ? () => nav(`/inbox/${ids[at - 1]}`) : undefined} next={at >= 0 && at < ids.length - 1 ? () => nav(`/inbox/${ids[at + 1]}`) : undefined} /> : null}
      </div>
    </div>
  )
}

/**
 * One conversation, the same row in every state (matrix §4): who · what kind, the last message, the latest answer (or,
 * with the team, where it stands), the status or the wait, then time and assignee. Its quick moves replace time on hover.
 */
function ConvRow({ c, view, sort, intent, sel, current, now }: { c: Conversation; view: { label: string }; sort: Sort; intent: boolean; sel: ReturnType<typeof useSelection>; current: boolean; now: number }) {
  const { s, d } = useStore()
  const nav = useNavigate()
  const st = statusOf(c)
  const need = needOf(c)
  const team = onTeam(c) && (need === 'team' || need === 'claire')
  const answer = lastAnswer(c)
  const waits = !!waitOf(s, c, now)
  // The status is said only when it adds to the view's name; a neutral status gives way to the wait (matrix §4, §14).
  const showStatus = st.label !== view.label && (!waits || !!st.tone || team)
  // Buying intent is said only when it is why the row is here (sorted or filtered by it).
  const wants = (sort === 'intent' || intent) && (c.intent ?? 0) >= 0.6
  const one = (op: BulkOp) => (e: React.MouseEvent) => { e.stopPropagation(); d({ type: 'inbox/bulk', ids: [c.id], ...op }) }
  // On hover, the one or two moves the row allows without opening it (matrix §14: one visible decision).
  const acts = [
    c.status === 'draft' && !!c.draft?.length && <Btn key="send" size="sm" aria-label={`Send Nova's reply to ${c.author}`} onClick={one({ op: 'approve' })}>Send</Btn>,
    c.status === 'hidden' && <Tip key="unhide" label="Unhide"><Btn size="sm" variant="ghost" icon aria-label={`Unhide ${c.author}`} onClick={one({ op: 'unhide' })}><Eye size={14} /></Btn></Tip>,
    !c.reviewed && <Tip key="rev" label="Mark reviewed"><Btn size="sm" variant="ghost" icon aria-label={`Mark ${c.author} reviewed`} onClick={one({ op: 'reviewed', value: true })}><CheckCheck size={14} /></Btn></Tip>,
  ].filter(Boolean)
  return (
    <li className={`ib-row ${current ? 'current' : ''} ${c.unread ? 'ib-unread' : ''} ${sel.has(c.id) ? 'picked' : ''} ${c.reviewed ? 'ib-reviewed' : ''} ${waitingOn(c) ? '' : 'ib-settled'} ${c.status === 'hidden' ? 'ib-hidden' : ''}`}
      onClick={e => (e.shiftKey || e.metaKey) ? sel.toggle(c.id, e.shiftKey) : nav(`/inbox/${c.id}`)}>
      <SelectBox checked={sel.has(c.id)} visible={sel.count > 0} onToggle={shift => sel.toggle(c.id, shift)} label={`Select the conversation with ${c.author}`} />
      <SocialAvatar name={c.author} network={c.network} size={40} />
      <div className="ib-who">
        <p className="ib-meta-line">
          <Link to={`/inbox/${c.id}`} className="ib-need-who" onClick={e => e.stopPropagation()}>{c.author}</Link>
          <Kind t={c.type} />
          {c.sentiment === 'negative' && <MoodPick c={c} />}
        </p>
        <p className="ib-need-quote">{lastText(c)}</p>
        {need === 'claire' && team ? <ReplyLine by="Claire Dubois"><ClaireLine c={c} /></ReplyLine>
          : need === 'team' && team ? <ReplyLine by={ROSTER[c.assignee!].name}>{c.draft?.length ? 'Sends Nova’s draft' : ROSTER[c.assignee!].role.split(' · ')[0]}</ReplyLine>
          : answer && <ReplyLine by={answer.from === 'nova' ? 'nova' : ROSTER[answer.by ?? 'sam'].name}>{gist(answer.text, 16)}</ReplyLine>}
      </div>
      <div className="ib-cell-status">
        {showStatus && <Pill tone={st.tone}>{st.label}</Pill>}
        {wants && <Pill>Wants to buy</Pill>}
        {c.reviewed && <span className="ib-check" title={`Reviewed by ${c.reviewedBy === 'nova' ? 'Nova' : c.reviewedBy === 'claire' ? 'Claire' : 'you'}`}><CheckCheck size={14} aria-label="Reviewed" /></span>}
        <WaitTag c={c} />
      </div>
      <div className={`ib-cell-end ${acts.length ? 'has-acts' : ''}`}>
        <div className="ib-end-info"><span className="mono ib-cell-time">{hhmm(c.at)}</span><AssigneeFace who={c.assignee} /></div>
        {acts.length > 0 && <div className="ib-row-acts">{acts}</div>}
      </div>
    </li>
  )
}

/** Existing labels, then « New label… » that turns the button into a field in place (a menu can't hold a text field). */
/** The sentiment, changed in one click wherever it is shown (matrix §1: 4.6k a day). Clicks stay off the row under it. */
function MoodPick({ c, btn }: { c: Conversation; btn?: boolean }) {
  const { d } = useStore()
  return (
    <span className="ib-mood-pick" onClick={e => e.stopPropagation()}>
      <Menu align="start" items={(Object.keys(SENT) as Sentiment[]).map(x => ({ label: <Mood s={x} />, checked: c.sentiment === x, onSelect: () => d({ type: 'inbox/bulk', ids: [c.id], op: 'sentiment', value: x }) }))} trigger={
        btn ? <Btn size="sm" variant="ghost" aria-label={`Sentiment: ${SENT[c.sentiment]}. Change`}><Mood s={c.sentiment} /><ChevronDown size={12} aria-hidden /></Btn>
          : <button type="button" className="ib-mood-btn" aria-label={`Sentiment: ${SENT[c.sentiment]}. Change`}><Mood s={c.sentiment} /><ChevronDown size={12} aria-hidden /></button>} />
    </span>
  )
}

function LabelPicker({ labels, onPick, size = 'sm', text = 'Label' }: { labels: string[]; onPick: (l: string) => void; size?: 'xs' | 'sm'; text?: string }) {
  const [name, setName] = useState<string | null>(null)
  if (name !== null) return (
    <form className="row tight nowrap ib-label-form" onSubmit={e => { e.preventDefault(); if (name.trim()) { onPick(name.trim()); setName(null) } }}>
      <input className="input" autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="New label" aria-label="New label"
        onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); setName(null) } }} />
      <Btn size="sm" variant="ghost" onClick={() => setName(null)}>Cancel</Btn>
      <Btn size="sm" type="submit" disabled={!name.trim()}>Add</Btn>
    </form>
  )
  return <Menu align="start" trigger={<Btn size={size} variant="ghost">{size === 'xs' ? <Plus size={12} /> : <Tag size={14} />}{text}<ChevronDown size={12} aria-hidden /></Btn>}
    items={[...labels.map(l => ({ label: l, icon: <Tag size={14} />, onSelect: () => onPick(l) })), ...(labels.length ? ['sep' as const] : []), { label: 'New label…', icon: <Plus size={14} />, onSelect: () => setName('') }]} />
}

/**
 * One conversation of Needs you, as a card of the pile (agent page layout, 01/12): the customer's message in full, why
 * Nova stopped, her reply as it would go out, and the decision in the tray. The name opens the conversation.
 */
function NeedConvCard({ c, onOpen }: { c: Conversation; onOpen: (edit?: boolean) => void }) {
  const { s, d } = useStore()
  const now = useNow(30_000)
  const need = needOf(c)
  const flag = flagsOf(c)[0]
  const drafted = !!c.draft?.length
  const text = lastText(c)
  const tr = translate(text)
  // A single send goes through the bulk action so it gets the same Undo strip as Send all.
  const send = () => d({ type: 'inbox/bulk', ids: [c.id], op: 'approve' })
  const takeOver = () => { d({ type: 'inbox/takeover', id: c.id }); onOpen() }
  const claire = need === 'call' && c.status !== 'claire' && claireOn(s)
  return (
    <NeedCard
      lead={<SocialAvatar name={c.author} network={c.network} size={48} />}
      title={<Link to={`/inbox/${c.id}`}>{c.author}</Link>}
      meta={<><Kind t={c.type} /><MoodPick c={c} /><span>{ago(c.at, now)}</span></>}
      aside={<WaitTag c={c} />}
      why={need === 'call' ? <><Pill tone="alert">Your call</Pill>{reasonOf(c)}
          <Why agent="nova" title="Why Nova escalated" rules={c.rules} facts={escalationFacts(c, fanOf(s, c))}>{!c.trigger && <p>{c.note}</p>}</Why></>
        : need === 'check' && flag ? <><Pill tone="caution">Check a passage</Pill>{gist(flag.note, 14)}</>
        : need === 'yours' ? <Pill>You’re replying</Pill> : undefined}
      agent={need !== 'yours' && drafted ? 'nova' : undefined}
      // Orange only for what Nova drafted; a move that is yours alone (Reply, Take over) is the blue primary (matrix §1).
      main={need === 'yours' ? <Btn variant="primary" className="blue" onClick={() => onOpen()}><MessageSquare size={14} />Reply</Btn>
        : drafted ? <Btn variant="primary" onClick={send}><Send size={14} />{need === 'call' ? 'Send holding reply' : need === 'check' ? 'Send as is' : 'Send'}</Btn>
        : <Btn variant="primary" className="blue" onClick={takeOver}><Hand size={14} />Take over</Btn>}
      alt={need !== 'yours' && drafted ? <>
        <Btn size="sm" onClick={() => onOpen(true)}>Edit</Btn>
        <Btn size="sm" onClick={takeOver}><Hand size={14} />Take over</Btn>
      </> : undefined}
      later={claire && <Btn size="sm" onClick={() => d({ type: 'inbox/claire', id: c.id })}><UserRound size={14} />Ask Claire</Btn>}
      open={<Btn size="sm" variant="ghost" onClick={() => onOpen()}><ArrowUpRight size={14} aria-hidden />Open</Btn>}>
      <div className="ib-bubble them">
        {c.post && <span className="ib-bubble-on">On {c.post}</span>}
        <p>{c.trigger ? <Trigger text={text} words={c.trigger} /> : text}</p>
        {tr && <p className="ib-tr">Translated from {tr.lang}: “{tr.en}”</p>}
      </div>
      {drafted && need !== 'yours' && (
        <div className="ib-reply-card">
          <p className="ib-by"><Mark agent="nova" />{need === 'call' ? 'Nova’s holding reply' : 'Nova’s reply'}</p>
          {c.dm && <span className="ib-half"><MessageSquare size={14} aria-hidden />In public</span>}
          <p className="ib-bubble nova"><FlagText parts={c.draft!} /></p>
          {c.dm && <><span className="ib-half"><Mail size={14} aria-hidden />Then by DM</span><p className="ib-bubble nova">{c.dm}</p></>}
        </div>
      )}
    </NeedCard>
  )
}

/** Where the question to Claire stands: asked how long ago, or what she answered. */
function ClaireLine({ c }: { c: Conversation }) {
  const { s } = useStore()
  const now = useNow(10000)
  const card = c.handoff ? s.handoffs.find(h => h.id === c.handoff) : undefined
  const reply = card?.claire?.reply
  return <>{reply ? `“${gist(reply)}”` : card?.claire ? `Asked ${ago(card.claire.askedAt, now)}` : gist(c.note ?? 'Asked')}{!reply && c.nudged && ` · Nova nudged her at ${hhmm(c.nudged)}`}</>
}

/** Nova shows Sam the English of a foreign-language message or reply. */
function English({ text, from }: { text: string; from?: boolean }) {
  const tr = translate(text)
  if (!tr) return null
  return <p className="ib-tr"><span className="faint">{from ? `Translated from ${tr.lang}:` : `In English (sent in ${tr.lang}):`}</span> “{tr.en}”</p>
}

const assignItems = (go: (v?: Assignee) => void, claire: boolean): MenuItem[] => [
  { label: 'Me', icon: <SocialAvatar name="Sam Rivera" size={16} />, onSelect: () => go('sam') },
  ...(claire ? [{ label: 'Claire', icon: <AgentAvatar agent="claire" mono size={16} />, hint: 'Approves', onSelect: () => go('claire') }] : []),
  ...TEAMMATES.map(k => ({ label: ROSTER[k].short, icon: <SocialAvatar name={ROSTER[k].name} size={16} />, hint: ROSTER[k].role.split(' · ')[0], onSelect: () => go(k) })),
  'sep',
  { label: 'Nobody', onSelect: () => go(undefined) },
]
type PanelTab = 'conversation' | 'contact' | 'history'

/**
 * One conversation, docked next to the list (PROMPT §6.2) and built on the object-panel pieces (matrix §16): the header
 * says who and the status, and holds the standing actions (‹ › · Assign · Mark reviewed · ⋯ moderation · ✕); what waits
 * on Sam (Nova's draft and its tray) sits right under it; then the tabs.
 */
function ConversationPanel({ c, labels, onClose, onSaveReply, onPost, prev, next }: { c: Conversation; labels: string[]; onClose: () => void; onSaveReply: (text: string) => void; onPost: (post: string) => void; prev?: () => void; next?: () => void }) {
  const { s, d } = useStore()
  const now = useNow(10000)
  const [tab, setTab] = useState<PanelTab>('conversation')
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  const [dmText, setDmText] = useState('')
  const [mode, setMode] = useState<'reply' | 'note'>('reply')
  const [reply, setReply] = useState('')
  const [picked, setPicked] = useState<string>()
  const [noteEdit, setNoteEdit] = useState<string | null>(null)
  const savedFrom = s.inbox.saved.find(r => r.id === c.savedFrom)
  const card = c.handoff ? s.handoffs.find(h => h.id === c.handoff) : undefined
  const draftPlain = (c.draft ?? []).map(x => (typeof x === 'string' ? x : x.text)).join('')
  const one = (op: BulkOp) => d({ type: 'inbox/bulk', ids: [c.id], ...op })
  const modOne = (op: ModOp) => d({ type: 'inbox/moderate', ids: [c.id], op })
  const nav = useNavigate()
  const [deleting, setDeleting] = useState(false)
  const banned = !!s.inbox.banned?.includes(c.author)
  const history = historyOf(s, c, now)
  const items = itemsOf(s, c)
  const st = statusOf(c)
  const need = needOf(c)
  const flag = flagsOf(c)[0]
  const teammate = c.assignee && c.assignee !== 'sam' ? c.assignee : undefined
  const note = assignNoteOf(c)

  const loc = useLocation()
  const wantsEdit = !!(loc.state as { edit?: boolean } | null)?.edit
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    setEditing(wantsEdit && !!c.draft?.length); setText(draftPlain); setDmText(c.dm ?? ''); setReply(''); setPicked(undefined); setTab('conversation'); setNoting(false); setNoteEdit(null); setDeleting(false)
    if (c.unread && s.inbox.convs.some(x => x.id === c.id)) d({ type: 'inbox/read', id: c.id })
  }, [c.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setNoteEdit(null), [c.assignee])
  // While Nova's draft waits on a decision, the note field folds to one button so it never covers Send.
  const pending = c.status === 'draft' || (c.status === 'escalated' && !!c.draft)
  const [noting, setNoting] = useState(false)
  // A draft waiting on Sam opens on the draft (top); otherwise on the latest message, like any conversation, following
  // new messages. The docked panel is as tall as the window, so its foot is brought into view too.
  useEffect(() => {
    const go = () => {
      if (!body.current) return
      body.current.scrollTop = pending ? 0 : body.current.scrollHeight
      const panel = body.current.closest('.ib-panel')
      if (panel && panel.getBoundingClientRect().bottom > window.innerHeight) panel.scrollIntoView({ block: 'end' })
    }
    // Once now, once after the panel's slide-in (on a fresh load the layout settles only then).
    const f = requestAnimationFrame(go)
    const t = setTimeout(go, 300)
    return () => { cancelAnimationFrame(f); clearTimeout(t) }
  }, [c.id, pending, c.messages.length, tab])

  const canReply = ['you', 'takeover', 'auto', 'escalated'].includes(c.status) && !(c.status === 'escalated' && c.draft)
  // Messages and internal notes, in time order.
  const thread = [...c.messages.map(m => ({ kind: 'msg' as const, at: m.at, m })), ...(c.notes ?? []).map(n => ({ kind: 'note' as const, at: n.at, n }))].sort((a, b) => a.at - b.at)
  const submit = () => {
    if (!reply.trim()) return
    d(mode === 'note' ? { type: 'inbox/note', id: c.id, text: reply } : { type: 'inbox/send', id: c.id, text: reply.trim(), saved: picked })
    setReply('')
    setPicked(undefined)
  }
  const noting2 = mode === 'note' || !canReply
  const why = c.trigger ? <Why agent="nova" title="Why Nova escalated" rules={c.rules} facts={escalationFacts(c, fanOf(s, c))} /> : undefined
  // Actions stay visible (matrix §1): done, assign, label, sentiment, like, hide are on the strip; ⋯ keeps what is rare
  // (< 400 a day: ban, note, unlike; like when moderation takes its place) or irreversible (delete), and the private reply, which has no event of its own.
  // On spam or a negative message, moderation comes forward and Like steps back (assumption: no data per item type).
  const mod = canModerate(c)
  const spamCtx = mod && (isSpam(c) || c.sentiment === 'negative')
  const showLike = !spamCtx
  const showBan = spamCtx && isSpam(c)
  const showSpam = spamCtx && !isSpam(c)
  const banItem: MenuItem = { label: banned ? `Unban ${c.author}` : `Ban ${c.author}`, desc: banned ? undefined : 'Hides all, now and later', danger: !banned, icon: <Ban size={14} />, onSelect: () => modOne(banned ? 'unban' : 'ban') }
  const more: MenuItem[] = [
    ...(teammate ? [{ label: note ? `Edit the note for ${ROSTER[teammate].short}` : `Add a note for ${ROSTER[teammate].short}`, icon: <StickyNote size={14} />, onSelect: () => setNoteEdit(note?.text ?? '') }] : []),
    ...(!showLike ? [{ label: c.liked ? 'Unlike' : 'Like', icon: <Heart size={14} fill={c.liked ? 'currentColor' : 'none'} />, onSelect: () => modOne(c.liked ? 'unlike' : 'like') }] : []),
    ...(c.type !== 'dm' && c.type !== 'review' ? [{ label: 'Reply in private', desc: 'Nova drafts the DM', icon: <Mail size={14} />, onSelect: () => { d({ type: 'inbox/private', id: c.id }); nav(`/inbox/${c.id}-dm`) } }] : []),
    'sep',
    ...(mod ? [
      ...(!showSpam && !isSpam(c) ? [{ label: 'Report as spam', desc: 'Hides it, Nova learns', danger: true, icon: <OctagonAlert size={14} />, onSelect: () => modOne('spam') }] : []),
      ...(!showBan ? [banItem] : []),
      ...(!c.removed ? [{ label: 'Delete…', desc: 'Can’t be undone', danger: true, icon: <Trash2 size={14} />, onSelect: () => setDeleting(true) }] : []),
    ] : [{ label: REVIEWS_STAY, disabled: true, onSelect: () => {} }]),
  ]
  const reviewedBy = c.reviewedBy === 'nova' ? 'Nova' : c.reviewedBy === 'claire' ? 'Claire' : 'you'
  const assignee = c.assignee
  const halves = (parts: ReactNode, dm?: ReactNode) => <>
    {c.dm && <p className="ib-half"><MessageSquare size={14} aria-hidden />In public</p>}
    {parts}
    {c.dm && <><p className="ib-half"><Mail size={14} aria-hidden />Then by DM</p>{dm}</>}
  </>

  return (
    <aside className="ib-panel card" aria-label={`Conversation with ${c.author}`}>
      <header className="sheet-head obj ib-panel-head">
        <SocialAvatar name={c.author} network={c.network} size={40} />
        <div className="sheet-title">
          <div className="sheet-title-row"><h2>{c.author}</h2><Pill tone={st.tone}>{st.label}</Pill></div>
          <Meta className="sheet-meta" items={[<Kind key="k" t={c.type} />, c.account && c.account !== c.network ? accountById(c.account).name : undefined, ago(c.at, now)]} />
        </div>
        <div className="sheet-tools">
          <Tip label={<>Previous conversation <Kbd>K</Kbd></>}><Btn variant="ghost" icon size="sm" aria-label="Previous conversation" aria-keyshortcuts="K ArrowUp" disabled={!prev} onClick={prev}><ChevronUp size={16} /></Btn></Tip>
          <Tip label={<>Next conversation <Kbd>J</Kbd></>}><Btn variant="ghost" icon size="sm" aria-label="Next conversation" aria-keyshortcuts="J ArrowDown" disabled={!next} onClick={next}><ChevronDown size={16} /></Btn></Tip>
          <Tip label={<>Close <Kbd>Esc</Kbd></>}><Btn variant="ghost" icon size="sm" aria-label="Close the conversation" onClick={onClose}><X size={16} /></Btn></Tip>
        </div>
      </header>
      <div className="ib-panel-acts" role="toolbar" aria-label="Actions on this conversation">
        <Tip label={c.reviewed ? 'Mark not reviewed' : 'Mark reviewed'}>
          <Btn size="sm" variant="ghost" className={c.reviewed ? 'ib-on' : ''} aria-pressed={!!c.reviewed} onClick={() => one({ op: 'reviewed', value: !c.reviewed })}><CheckCheck size={14} />{c.reviewed ? `Reviewed by ${reviewedBy}` : 'Mark reviewed'}</Btn>
        </Tip>
        <Menu align="start" items={assignItems(v => one({ op: 'assign', value: v }), claireOn(s))} trigger={
          <Btn size="sm" variant="ghost" aria-label={assignee ? `Assigned to ${ROSTER[assignee].name}: change` : 'Assign'}>{assignee ? <><AssigneeFace who={assignee} size={16} />{ROSTER[assignee].short}</> : <><UserRound size={14} />Assign</>}<ChevronDown size={12} aria-hidden /></Btn>} />
        <MoodPick c={c} btn />
        {!!c.labels?.length && <Toggles label="Labels: click one to remove it" values={c.labels} onChange={on => c.labels!.filter(l => !on.includes(l)).forEach(l => one({ op: 'unlabel', value: l }))} items={c.labels.map(l => ({ value: l, label: l }))} />}
        <LabelPicker labels={labels.filter(l => !c.labels?.includes(l))} onPick={l => one({ op: 'label', value: l })} />
        {showLike && <Btn size="sm" variant="ghost" className={c.liked ? 'ib-on' : ''} aria-pressed={!!c.liked} onClick={() => modOne(c.liked ? 'unlike' : 'like')}><Heart size={14} fill={c.liked ? 'currentColor' : 'none'} />{c.liked ? 'Liked' : 'Like'}</Btn>}
        {mod && (c.status === 'hidden'
          ? <Btn size="sm" variant="ghost" onClick={() => d({ type: 'inbox/hide', id: c.id, hidden: false })}><Eye size={14} />Unhide</Btn>
          : <Btn size="sm" variant="ghost" onClick={() => d({ type: 'inbox/hide', id: c.id, hidden: true })}><EyeOff size={14} />Hide</Btn>)}
        {showSpam && <Btn size="sm" variant="ghost" className="ib-danger" onClick={() => modOne('spam')}><OctagonAlert size={14} />Report as spam</Btn>}
        {showBan && <Btn size="sm" variant="ghost" className={banned ? '' : 'ib-danger'} onClick={banItem.onSelect}><Ban size={14} />{banned ? 'Unban' : 'Ban'}</Btn>}
        <Menu align="end" items={more} trigger={<Btn variant="ghost" icon size="sm" aria-label="More actions" title="More actions"><MoreHorizontal size={16} /></Btn>} />
      </div>

      <div className="ib-panel-body" ref={body}>
        {deleting && (
          <div className="ib-panel-sec"><InlineConfirm danger confirm="Delete" onCancel={() => setDeleting(false)} onConfirm={() => { modOne('delete'); setDeleting(false) }}>{deleteWarning(c)}</InlineConfirm></div>
        )}
        {teammate && (note || noteEdit !== null) && <AssignNote c={c} who={teammate} edit={noteEdit} setEdit={setNoteEdit} />}

        {/* What waits on Sam, right under the header (matrix §16 Ask): Nova's draft, her suggestion, the way out. */}
        {pending && (
          <div className="ib-panel-sec">
            <Ask agents={editing ? [] : ['nova']}
              title={editing ? `Your reply to ${c.author}` : need === 'call' ? <>Your call: {reasonOf(c)}{why}</> : need === 'check' && flag ? <>Check one passage: {gist(flag.note, 10)}</>
                : <>Ready to send{(savedFrom || !!c.rules?.length) && <> <Why agent="nova" title="Where Nova’s draft comes from" rules={c.rules}>{savedFrom && <p>Saved reply “{savedFrom.name}”, adapted by Nova.</p>}</Why></>}</>}
              actions={editing ? <>
                <Btn variant="primary" onClick={() => { d({ type: 'inbox/approve', id: c.id, text, dm: c.dm ? dmText : undefined }); setEditing(false) }}><Send size={14} />Send edited reply</Btn>
                <Btn variant="ghost" onClick={() => setEditing(false)}>Cancel</Btn>
              </> : <Btn variant="primary" onClick={() => one({ op: 'approve' })}><Send size={14} />{c.status === 'escalated' ? 'Send holding reply' : need === 'check' ? 'Send as is' : 'Send'}</Btn>}
              // Nova's draft is the suggestion; Edit and Take over are your answers, Ask Claire is for later (matrix §18).
              alt={!editing && <>
                <Btn size="sm" onClick={() => { setText(draftPlain); setDmText(c.dm ?? ''); setEditing(true) }}>Edit</Btn>
                <Btn size="sm" title="Nova stays out" onClick={() => d({ type: 'inbox/takeover', id: c.id })}><Hand size={14} />Take over</Btn>
              </>}
              later={!editing && claireOn(s) && <Btn size="sm" onClick={() => d({ type: 'inbox/claire', id: c.id })}><UserRound size={14} />Ask Claire</Btn>}>
              {c.product && <ProductFound d={c.product} />}
              {halves(editing ? <textarea className="textarea" rows={c.dm ? 2 : 4} value={text} onChange={e => setText(e.target.value)} aria-label={c.dm ? 'Edit the public reply' : 'Edit Nova’s draft'} autoFocus />
                  : <><p className="ib-draft-text ib-bubble nova"><FlagText parts={c.draft ?? []} /></p><English text={draftPlain} /></>,
                editing ? <textarea className="textarea" rows={3} value={dmText} onChange={e => setDmText(e.target.value)} aria-label="Edit the DM" />
                  : <p className="ib-draft-text ib-bubble nova">{c.dm}</p>)}
              {!!c.attachments?.length && (
                <ul className="ib-attach" aria-label="Attached to the reply">
                  {c.attachments.map(a => (
                    <li key={a.id} className={a.removed ? 'removed' : ''}>
                      {a.kind === 'exchange' ? <ShoppingBag size={14} aria-hidden /> : <Paperclip size={14} aria-hidden />}
                      <span className="grow"><span className="ib-attach-name">{a.label}</span> <span className="muted">· {a.limit}</span></span>
                      {a.removed ? <Btn size="xs" variant="ghost" onClick={() => d({ type: 'inbox/attach', id: c.id, att: a.id })}>Add back</Btn>
                        : <Tip label="Remove from the reply"><Btn size="xs" variant="ghost" icon aria-label={`Remove ${a.label}`} onClick={() => d({ type: 'inbox/attach', id: c.id, att: a.id })}><X size={14} /></Btn></Tip>}
                    </li>
                  ))}
                </ul>
              )}
            </Ask>
          </div>
        )}
        {/* Nova's rule suggestions, under the draft they would change (matrix §18). */}
        {(c.suggested ?? []).map(id => s.inbox.rules.find(r => r.id === id && r.on)).filter(r => !!r).map(r => (
          <div key={r.id} className="ib-panel-sec ib-suggest">
            <Suggests agent="nova" label={<span>Nova suggests: {thenText(r.then)} <span className="muted">· rule: {whenText(r)}</span></span>}>
              <Btn size="sm" onClick={() => d({ type: 'inbox/ruleApply', id: c.id, rule: r.id })}>Apply</Btn>
              <Btn size="sm" variant="ghost" onClick={() => d({ type: 'inbox/ruleDismiss', id: c.id, rule: r.id })}>Dismiss</Btn>
            </Suggests>
          </div>
        ))}

        <Tabs value={tab} onChange={setTab} items={[
          { value: 'conversation', label: 'Conversation', count: c.messages.length },
          { value: 'contact', label: 'Contact', count: items.length },
          { value: 'history', label: 'History', count: history.length },
        ]} />

        {tab === 'history' ? <HistoryTab c={c} lines={history} /> : tab === 'contact' ? <ContactTab c={c} items={items} /> : <>
          <div className="ib-thread">
            {c.post && <p className="ib-post"><span className="muted">On</span> <button type="button" className="link-btn" onClick={() => onPost(postKey(c)!)} title="See every comment on this post">{c.post}</button></p>}
            {c.stars && <div className="ib-stars" aria-label={`${c.stars} out of 5 stars`}>{'★'.repeat(c.stars)}<span>{'★'.repeat(5 - c.stars)}</span></div>}
            {thread.map(x => x.kind === 'note' ? (
              <div key={x.n.id} className="ib-msg ib-note-msg">
                {x.n.by === 'claire' ? <Mark agent="claire" /> : <SocialAvatar name="Sam Rivera" size={24} />}
                <div className="bubble">
                  <div className="ib-msg-head"><b><StickyNote size={12} aria-hidden /> {x.n.by === 'claire' ? 'Claire' : 'You'} · internal note</b><span className="mono">{hhmm(x.n.at)}</span></div>
                  <p>{x.n.text}</p>
                </div>
              </div>
            ) : (
              <div key={x.m.id} className={`ib-msg ${x.m.from} ${x.m.undone ? 'undone' : ''}`}>
                {x.m.from === 'nova' ? <Mark agent="nova" /> : x.m.from === 'you' ? <SocialAvatar name={ROSTER[x.m.by ?? 'sam'].name} size={24} /> : <SocialAvatar name={c.author} network={c.network} size={24} />}
                <div className="bubble">
                  <div className="ib-msg-head">
                    <b>{x.m.from === 'them' ? c.author : x.m.from === 'you' ? (x.m.by && x.m.by !== 'sam' ? ROSTER[x.m.by].name : 'You') : x.m.auto ? 'Nova · auto' : 'Nova · approved by you'}</b>
                    <span className="mono">{hhmm(x.m.at)}</span>
                  </div>
                  <p>{x.m.from === 'them' && c.trigger ? <Trigger text={x.m.text} words={c.trigger} /> : x.m.text}</p>
                  <English text={x.m.text} from={x.m.from === 'them'} />
                  {x.m.undone && <span className="muted t-xs">Deleted by you</span>}
                  {x.m.auto && x.m.undoUntil && x.m.undoUntil > now && !x.m.undone && (
                    <Btn size="xs" variant="ghost" onClick={() => d({ type: 'inbox/undoAuto', id: c.id, msg: x.m.id })}><Undo2 size={12} />Undo · {left(x.m.undoUntil, now)}</Btn>
                  )}
                  {/* A standing action of a sent message: on hover or focus (always shown on touch). */}
                  {x.m.from !== 'them' && !x.m.undone && <Btn size="xs" variant="ghost" className="ib-msg-act" onClick={() => onSaveReply(toTemplate(x.m.text, c))}><MessageSquareText size={12} />Save as reply</Btn>}
                </div>
              </div>
            ))}
            {c.choice?.did === 'like' && c.status === 'auto' && <Empty inline title={`Nova liked it instead of answering: ${c.choice.why}.`} action={<Btn size="sm" onClick={() => d({ type: 'inbox/answerThis', id: c.id })}>Answer this one</Btn>} />}
            {/* An escalation's note says its rule, already behind « Why? » on the draft. */}
            {c.note && !(c.trigger && (c.status === 'escalated' || c.status === 'claire')) && <p className="ib-note muted">{c.note}{PUBLIC.includes(c.type) && s.inbox.convs.some(x => x.id === dmId(c.id)) && <> · <Link className="link-btn" to={`/inbox/${dmId(c.id)}`}>Open the DM</Link></>}</p>}
            {card?.claire?.reply && (
              <div className="ib-claire"><Mark agent="claire" /><div><b>Claire {card.claire.verdict === 'changes' ? 'asked for changes' : 'declined'}</b><p>“{card.claire.reply}”</p></div></div>
            )}
            {c.status === 'hidden' && <Empty inline title="Hidden from your public page." body="Nobody else sees it. Unhide is in the actions above." />}
            {c.status === 'claire' && (c.trigger || !card?.claire?.reply) && (
              <section className="ib-held" aria-label="With Claire">
                {c.trigger && <>
                  <p className="ib-by"><Mark agent="nova" />Nova escalated this to Claire with a holding reply{why}</p>
                  {halves(!!c.draft?.length && <p className="ib-draft-text ib-bubble nova"><FlagText parts={c.draft} /></p>, <p className="ib-draft-text ib-bubble nova">{c.dm}</p>)}
                </>}
                <Empty inline title={card?.claire?.reply ? 'Claire answered: send it from the Desk.' : 'Waiting on Claire.'}
                  action={card?.claire?.reply ? <BtnLink size="sm" variant="ghost" to={`/?card=${card.id}`}><ArrowUpRight size={14} aria-hidden />Review on Desk</BtnLink> : undefined} />
              </section>
            )}
          </div>

          {pending && !noting && !reply ? (
            <div className="ib-reply ib-reply-folded">
              <Btn size="sm" variant="ghost" onClick={() => { setMode('note'); setNoting(true) }}><StickyNote size={14} />Note for the team</Btn>
            </div>
          ) : (
          <form className={`ib-reply ${noting2 ? 'ib-noting' : ''}`} onSubmit={e => { e.preventDefault(); submit() }}>
            <Seg name={`ib-mode-${c.id}`} size="sm" label="Reply or note" value={noting2 ? 'note' : 'reply'} onChange={setMode}
              options={[{ value: 'reply', label: 'Reply', disabled: !canReply }, { value: 'note', label: 'Note for the team' }]} />
            <label htmlFor="ib-reply" className="sr-only">{noting2 ? 'Internal note' : `Reply to ${c.author}`}</label>
            <textarea id="ib-reply" className="textarea" rows={2} autoFocus={noting}
              placeholder={noting2 ? 'Note for the team — Claire sees it, the customer doesn’t' : `Reply to ${c.author} as Fernway…`}
              value={reply} onChange={e => setReply(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (!canReply) setMode('note'); submit() } }} />
            <div className="row">
              {canReply && mode === 'reply' && (
                <Menu align="start" trigger={<Btn size="sm" variant="ghost"><MessageSquareText size={14} />Saved replies<ChevronDown size={12} /></Btn>}
                  items={s.inbox.saved.map(r => ({ label: r.name, hint: <span className="num">{r.uses}</span>, onSelect: () => { setReply(fill(r, c)); setPicked(r.id) } }))} />
              )}
              <span className="muted t-xs">{noting2 ? '' : c.status === 'takeover' ? 'Nova won’t reply in this conversation.' : c.status === 'auto' ? 'Nova answered. You can add to it.' : ''}</span>
              <span className="spacer" />
              {/* A note is never the panel's main action: only a reply to the customer is orange. */}
              <Btn variant={noting2 ? undefined : 'primary'} size="sm" type="submit" kbd="⌘↵" disabled={!reply.trim()} onClick={() => { if (!canReply) setMode('note') }}>
                {noting2 ? <><StickyNote size={14} />Add note</> : <><Send size={14} />Send</>}
              </Btn>
            </div>
          </form>
          )}
        </>}
      </div>
    </aside>
  )
}

/** Agorapulse's « Assign with a note »: Nova's handoff note for the teammate, which Sam can rewrite (from ⋯ or Edit). */
function AssignNote({ c, who, edit, setEdit }: { c: Conversation; who: Assignee; edit: string | null; setEdit: (v: string | null) => void }) {
  const { d } = useStore()
  const note = assignNoteOf(c)
  const name = ROSTER[who].short
  const save = () => { d({ type: 'inbox/assignNote', id: c.id, text: edit ?? '' }); setEdit(null) }
  return (
    <div className="ib-panel-sec ib-assign-note" role="group" aria-label={`Note for ${name}`}>
      <AssigneeFace who={who} />
      <div className="grow">
        <Meta items={[<b key="n">Note for {name}</b>, note?.by === 'nova' ? 'Written by Nova' : note ? 'By you' : undefined]} />
        {edit === null ? <p>{note?.text}</p> : (
          <>
            <textarea className="textarea" rows={2} value={edit} onChange={e => setEdit(e.target.value)} aria-label={`Note for ${name}`} autoFocus
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save() } if (e.key === 'Escape') { e.stopPropagation(); setEdit(null) } }} />
            <div className="row tight ib-form-foot"><Btn size="sm" variant="ghost" onClick={() => setEdit(null)}>Cancel</Btn><Btn size="sm" kbd="⌘↵" onClick={save}>Save note</Btn></div>
          </>
        )}
      </div>
      {edit === null && <Btn size="xs" variant="ghost" onClick={() => setEdit(note?.text ?? '')}>Edit</Btn>}
    </div>
  )
}

const ACTOR: Record<Actor, string> = { nova: 'Nova', rule: 'Inbox rule', echo: 'Echo', sam: 'You', claire: 'Claire', leo: 'Léo', yanis: 'Yanis' }
const actorFace = (by: Actor) => by === 'nova' || by === 'echo' || by === 'claire' ? <Who by={by} /> : by === 'sam' ? <Who by="you" />
  : by === 'rule' ? <span className="obj-dot" aria-hidden><ListChecks size={12} /></span> : <SocialAvatar name={ROSTER[by].name} size={24} />

/**
 * Agorapulse's « Show history »: who did what to this conversation (Nova, a rule, Echo, you, a teammate), from the journal,
 * as the object panel's Activity feed (matrix §16), each line with its reason and its Undo.
 */
function HistoryTab({ c, lines }: { c: Conversation; lines: HistoryLine[] }) {
  const { d } = useStore()
  const first = c.messages[0]
  return (
    <section className="ib-tab-body obj-sec" aria-label={`History of the conversation with ${c.author}`}>
      <ol className="obj-feed">
        <li>
          <SocialAvatar name={c.author} network={c.network} size={24} />
          <div className="obj-feed-main"><p><b>{c.author}</b> {TYPE_LABEL[c.type].toLowerCase()} came in on {NETWORK_LABEL[c.network]}<time className="mono">{hhmm(first?.at ?? c.at)}</time></p></div>
        </li>
        {lines.map(x => (
          <li key={x.id} className={x.undone ? 'ib-undone' : ''}>
            {actorFace(x.by)}
            <div className="obj-feed-main">
              <p><b>{ACTOR[x.by]}</b> <span className="ib-line">{x.text}</span><time className="mono">{hhmm(x.at)}</time></p>
              {x.reason && <p className="muted t-sm">{x.reason}</p>}
              {x.undone ? <span><Pill>Undone</Pill></span> : x.undo && <span><Btn size="xs" variant="ghost" onClick={() => d({ type: 'core/undo', id: x.undo! })}><Undo2 size={12} />Undo</Btn></span>}
            </div>
          </li>
        ))}
      </ol>
      {!lines.length && <Empty inline title="Nothing done on it yet." body="Nova, your rules and the team show up here." />}
    </section>
  )
}

/** Agorapulse's « User view »: everything they sent, on every network. */
function PersonItems({ c, items }: { c: Conversation; items: Conversation[] }) {
  const others = items.filter(o => o.id !== c.id)
  const now = useNow(30000)
  return (
    <Section title={others.length ? `Other conversations · ${others.length}` : 'Other conversations'}>
      {others.length ? (
        <ul className="rows ib-others">{others.map(o => (
          <li key={o.id}>
            <Link to={`/inbox/${o.id}`} className="row nowrap tight"><Net n={o.network} /><Kind t={o.type} /><span className="ellipsis grow">{lastText(o)}</span><span className="muted t-sm">{ago(o.at, now)}</span></Link>
          </li>
        ))}</ul>
      ) : <Empty inline title="First time they write to Fernway." />}
    </Section>
  )
}

/**
 * The Contact tab: this conversation's properties (assignee, sentiment, labels, review) with their editors, then who the
 * person is (Nova's line, handles, named numbers, notes), what else they sent, and their Shopify orders.
 */
function ContactTab({ c, items }: { c: Conversation; items: Conversation[] }) {
  const { s } = useStore()
  const contact = CONTACTS.find(k => k.id === c.contact)
  const spent = contact?.orders.reduce((a, o) => a + o.total, 0) ?? 0
  const handles = contact?.handles ?? []
  return (
    <div className="ib-tab-body">
      <Section title={contact?.name ?? c.author}>
        <div className="ib-contact-who">
          {!!contact?.tags.length && <div className="row tight">{contact.tags.map(t => <Pill key={t} tone={t === 'At risk' ? 'caution' : undefined}>{t}</Pill>)}</div>}
          {(handles.length > 0 || contact?.location) && <ul className="ib-handles">
            {handles.map(h => <li key={h.handle + h.network}><Net n={h.network} size={16} />{h.handle}</li>)}
            {contact?.location && <li><MapPin size={14} aria-hidden />{contact.location}</li>}
          </ul>}
          <p className="ib-person"><Mark agent="nova" /><span>{personOf(s, c)}</span></p>
        </div>
        {/* Only the numbers that say something: no €0 and 0 orders for someone who never bought. */}
        {contact && <Metrics items={[
          contact.followers ? { label: 'Followers', value: contact.followers } : undefined,
          contact.orders.length ? { label: 'Spent', value: `€${spent}` } : undefined,
          { label: 'Orders', value: contact.orders.length || 'None yet' },
          contact.since ? { label: 'Customer since', value: contact.since } : { label: 'Customer', value: 'Not yet' },
        ].filter((m): m is { label: string; value: string | number } => !!m)} />}
        {!contact && <Empty inline title="No customer record." body="Nova matches profiles by handle and order email, and nothing matched this person yet." />}
      </Section>
      {contact?.notes && <Section title="About"><p>{contact.notes}</p></Section>}
      <PersonItems c={c} items={items} />
      {!!contact?.orders.length && (
        <Section title="Orders · Shopify">
          <ul className="rows ib-orders">
            {contact.orders.map(o => (
              <li key={o.id}>
                <div className="row nowrap"><b className="mono">{o.id}</b><span className="muted">{o.date}</span><span className="spacer" /><b className="num">€{o.total}</b></div>
                <div className="row nowrap"><span className="muted ellipsis grow">{o.items}</span><Pill tone={o.status === 'Late' ? 'alert' : o.status === 'Returned' || o.status === 'Processing' ? 'caution' : o.status === 'Delivered' ? 'ok' : undefined}>{o.status}</Pill></div>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  )
}

/**
 * What Nova found for "which one is it?". The product is what Sam checks before Send; the runner-up she ruled out,
 * the tracked link and the campaign offer sit behind « More info ».
 */
function ProductFound({ d }: { d: NonNullable<Conversation['product']> }) {
  return (
    <p className="t-sm"><b>{d.name}</b> · €{d.price} · {d.match}% match{' '}
      <MoreInfo title="The product Nova found">
        <Props label="The product Nova found" rows={[
          { label: 'Product', value: `${d.name} · €${d.price} · ${d.match}% match` },
          d.other && { label: 'Not', value: `${d.other.name}: ${d.other.why}` },
          { label: 'Link', value: `${d.link} · tracked as utm_campaign=${d.utm}` },
          d.offer && { label: 'Offer', value: d.offer },
        ]} />
      </MoreInfo>
    </p>
  )
}
