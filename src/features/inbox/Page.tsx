import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { MapPin,
  Settings2, ArrowUpRight, ArrowUpDown, Check, CheckCheck, ChevronDown, ListFilter, EyeOff, Eye, Hand, Mail, MessageSquare,
  Ban, Heart, ListChecks, MessageSquareText, OctagonAlert, Trash2, Paperclip, Plus, Search, Send, ShoppingBag, StickyNote, Tag, Undo2, UserRound, X,
} from 'lucide-react'
import type { Network } from '../../app/types'
import { useNow, useStore } from '../../app/store'
import { ago, DAY, hhmm, left } from '../../app/time'
import { NETWORK_LABEL } from '../../data/agents'
import { assignNoteOf, CONTACTS, hiddenOf, isSpam, ROSTER, TEAMMATES, withTeam, type HiddenBy, type Assignee, type ConvStatus, type ConvType, type Conversation, type Sentiment } from '../../data/inbox'
import { Btn, Empty, Filters as StateFilters, FlagText, Mark, Menu, Net, PageHead, Pill, Pop, Suggests, Switch, Tabs, type MenuItem } from '../../ui'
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
import { cap, dayStats, flagsOf, Kind, lastAnswer, lastText, leadOf, Mood, NEED_RANK, needOf, reasonOf, ReplyLine, SENT, Trigger, TYPE_LABEL, WaitTag, WhyEscalated, type Need } from './parts'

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
/** The status, said with the right person: "Léo replied", "Yanis is replying". */
function statusOf(c: Conversation) {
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
  useEffect(() => { if (asked) { setView(asked); setLabel(null) } }, [asked])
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
  const [approval, setApproval] = useState(false)
  const f: Filters = { network: network === 'all' ? undefined : network, type: type === 'all' ? undefined : type, sentiment: sentiment === 'all' ? undefined : sentiment, intent, date, who, review, label: label ?? undefined, q, post, account, hiddenBy, spam, removed, approval }
  const apply = (x: Filters, to: View = 'all') => {
    setNetwork(x.network ?? 'all'); setType(x.type ?? 'all'); setSentiment(x.sentiment ?? 'all'); setIntent(!!x.intent)
    setDate(x.date); setWho(x.who); setReview(x.review); setPost(x.post); setAccount(x.account); setLabel(x.label ?? null); setQ(x.q ?? ''); setHiddenBy(x.hiddenBy); setSpam(!!x.spam); setRemoved(!!x.removed); setApproval(!!x.approval); setView(to)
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
  [all, v, now, label, network, type, sentiment, intent, q, sort, date, who, review, post, account, hiddenBy, spam, removed, approval]) // eslint-disable-line react-hooks/exhaustive-deps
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
  // The filters behind the Filters button, each said as a chip that removes it.
  const FILTER_MENUS = <>
    <Menu align="start" trigger={<button className="select-btn">{network === 'all' ? 'All networks' : NETWORK_LABEL[network]}<ChevronDown size={14} /></button>}
      items={[{ label: 'All networks', onSelect: () => setNetwork('all') }, ...(Object.keys(NETWORK_LABEL) as Network[]).map(n => ({ label: NETWORK_LABEL[n], icon: <Net n={n} />, onSelect: () => setNetwork(n) }))]} />
    <Menu align="start" trigger={<button className="select-btn">{type === 'all' ? 'All types' : TYPE_LABEL[type]}<ChevronDown size={14} /></button>}
      items={[{ label: 'All types', onSelect: () => setType('all') }, ...(Object.keys(TYPE_LABEL) as ConvType[]).map(t => ({ label: TYPE_LABEL[t], onSelect: () => setType(t) }))]} />
    <Menu align="start" trigger={<button className="select-btn">{sentiment === 'all' ? 'Any sentiment' : <Mood s={sentiment} />}<ChevronDown size={14} /></button>}
      items={[{ label: 'Any sentiment', onSelect: () => setSentiment('all') }, ...(Object.keys(SENT) as Sentiment[]).map(t => ({ label: <Mood s={t} />, onSelect: () => setSentiment(t) }))]} />
    <Menu align="start" trigger={<button className="select-btn">{account ? accountLabel(accountById(account)) : 'All profiles'}<ChevronDown size={14} /></button>}
      items={[{ label: 'All profiles', onSelect: () => setAccount(undefined) }, ...ACCOUNTS.filter(a => all.some(c => (c.account ?? c.network) === a.id)).map(a => ({ label: accountLabel(a), icon: <Net n={a.network} />, hint: a.handle, onSelect: () => setAccount(a.id) }))]} />
    <Menu align="start" trigger={<button className="select-btn">{date ? DATES[date] : 'Any date'}<ChevronDown size={14} /></button>}
      items={[{ label: 'Any date', onSelect: () => setDate(undefined) }, ...(Object.keys(DATES) as NonNullable<Filters['date']>[]).map(x => ({ label: DATES[x], onSelect: () => setDate(x) }))]} />
    <Menu align="start" trigger={<button className="select-btn">{who ? (who === 'none' ? 'Not assigned' : `Assigned to ${ROSTER[who].short}`) : 'Anyone'}<ChevronDown size={14} /></button>}
      items={[{ label: 'Anyone', onSelect: () => setWho(undefined) }, { label: 'Not assigned', onSelect: () => setWho('none') }, 'sep', ...(Object.keys(ROSTER) as Assignee[]).map(k => ({ label: ROSTER[k].name, onSelect: () => setWho(k) }))]} />
    <Menu align="start" trigger={<button className="select-btn">{review === 'todo' ? 'To review' : review === 'done' ? 'Reviewed' : 'Any review status'}<ChevronDown size={14} /></button>}
      items={[{ label: 'Any review status', onSelect: () => setReview(undefined) }, { label: 'To review', onSelect: () => setReview('todo') }, { label: 'Reviewed', onSelect: () => setReview('done') }]} />
    <Menu align="start" trigger={<button className="select-btn">{hiddenBy ? `Hidden by ${HIDDEN_BY[hiddenBy]}` : 'Hidden by anyone'}<ChevronDown size={14} /></button>}
      items={[{ label: 'Hidden by anyone', onSelect: () => setHiddenBy(undefined) }, 'sep', ...(Object.keys(HIDDEN_BY) as HiddenBy[]).map(k => ({ label: cap(HIDDEN_BY[k]), hint: <span className="num">{all.filter(c => hiddenOf(c) === k).length}</span>, onSelect: () => setHiddenBy(k) }))]} />
    {claireOn(s) && <Switch checked={approval} onChange={setApproval} label="Waiting on Claire" />}
    <Switch checked={spam} onChange={setSpam} label="Marked as spam" />
    <Switch checked={removed} onChange={setRemoved} label="Deleted from the network" />
  </>
  const chips = ([
    network !== 'all' && [NETWORK_LABEL[network], () => setNetwork('all')],
    type !== 'all' && [TYPE_LABEL[type], () => setType('all')],
    sentiment !== 'all' && [SENT[sentiment], () => setSentiment('all')],
    account && [accountLabel(accountById(account)), () => setAccount(undefined)],
    date && [DATES[date], () => setDate(undefined)],
    who && [who === 'none' ? 'Not assigned' : `Assigned to ${ROSTER[who].short}`, () => setWho(undefined)],
    review && [review === 'todo' ? 'To review' : 'Reviewed', () => setReview(undefined)],
    intent && ['Buying intent', () => setIntent(false)],
    hiddenBy && [`Hidden by ${HIDDEN_BY[hiddenBy]}`, () => setHiddenBy(undefined)],
    approval && ['Waiting on Claire', () => setApproval(false)],
    spam && ['Marked as spam', () => setSpam(false)],
    removed && ['Deleted', () => setRemoved(false)],
  ] as const).filter((x): x is [string, () => void] => !!x)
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
  const postTitle = (k: string) => k.replace(/^[^“]*“|”$/g, '')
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
      return { label: x.label, icon: <AssigneeFace who={PEOPLE[x.id]} size={16} />, hint: <span className="num">{mine.length}{over > 0 && <span className="ib-over"> · {over} over</span>}</span>, onSelect: () => pickState(x.id) }
    }),
    { heading: 'Saved views' },
    ...s.inbox.views.map(x => ({ label: x.name, onSelect: () => { apply(x.f, x.view as View); setSavedId(x.id) } })),
    ...VIEWS.filter(x => x.saved).map(x => ({ label: x.label, onSelect: () => pickState(x.id) })),
    ...(posts.length ? [{ heading: 'By post' }, ...posts.slice(0, 4).map(p => ({ label: <span className="ellipsis">{postTitle(p.key)}</span>, icon: <Net n={p.network} />, hint: <span className="num">{p.waiting > 0 ? `${p.waiting} waiting` : p.n}</span>, onSelect: () => apply({ post: p.key }) }))] : []),
    { heading: 'Labels' },
    ...labels.map(l => ({ label: l, icon: <Tag size={14} />, hint: <span className="num">{all.filter(c => c.labels?.includes(l)).length}</span>, onSelect: () => { setLabel(l); setView('all') } })),
  ]
  const viewName = label ?? (post ? postTitle(post) : savedId ? s.inbox.views.find(x => x.id === savedId)?.name : !STATES.includes(view) ? v.label : undefined)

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
      <div className="ib-bar">
        <StateFilters label="Show" value={viewName ? ('' as View) : view} onChange={pickState} items={states.map(x => ({ value: x, label: VIEWS.find(y => y.id === x)!.label, count: count(x) }))} />
        <Menu align="end" trigger={<Btn size="sm" variant="ghost" aria-label="Team, saved views, posts and labels"><span className="ellipsis">{viewName ?? 'Views'}</span><ChevronDown size={12} /></Btn>} items={viewItems} />
      </div>
      <div className={`ib-layout ${current ? 'has-current' : ''}`}>
        <section className="ib-list card" aria-label="Conversations">
          {/* The selection's actions are in the dock; the list head stays as it is, with Select all. */}
          <BulkBar count={sel.count} onClear={sel.clear} actions={[
            { label: drafts === sel.count ? `Send ${drafts}` : `Send ${drafts} of ${sel.count}`, icon: <Send size={14} />, primary: true, disabled: !drafts, onRun: () => run({ op: 'approve' }),
              title: drafts < sel.count ? `${sel.count - drafts} of them have no draft to send` : undefined },
            { label: allReviewed ? 'Mark not reviewed' : 'Mark reviewed', icon: <CheckCheck size={14} />, onRun: () => run({ op: 'reviewed', value: !allReviewed }) },
            { label: 'Assign', icon: <UserRound size={14} />, items: assignItems(v2 => run({ op: 'assign', value: v2 }), claireOn(s)) },
            { label: 'Label', icon: <Tag size={14} />, items: labels.map(l => ({ label: l, icon: <Tag size={14} />, onSelect: () => run({ op: 'label', value: l }) })),
              control: <LabelMenu trigger={<Btn size="sm" variant="ghost"><Tag size={14} />Label<ChevronDown size={12} /></Btn>} labels={labels} onPick={l => run({ op: 'label', value: l })} /> },
            { label: 'Sentiment', items: (Object.keys(SENT) as Sentiment[]).map(x => ({ label: <Mood s={x} />, onSelect: () => run({ op: 'sentiment', value: x }) })) },
            { label: allHidden ? 'Unhide' : 'Hide', icon: allHidden ? <Eye size={14} /> : <EyeOff size={14} />, onRun: () => run({ op: allHidden ? 'unhide' : 'hide' }), disabled: !allHidden && !deletable, title: !allHidden && !deletable ? REVIEWS_STAY : undefined },
            { label: 'Like', icon: <Heart size={14} />, onRun: () => mod('like') },
            { label: 'Report as spam', icon: <OctagonAlert size={14} />, onRun: () => mod('spam'), disabled: !deletable, title: deletable ? undefined : REVIEWS_STAY },
            { label: 'Ban the authors', icon: <Ban size={14} />, onRun: () => mod('ban'), disabled: !deletable, title: deletable ? undefined : REVIEWS_STAY },
            { label: 'Delete…', icon: <Trash2 size={14} />, danger: true, onRun: () => setConfirmDelete(true), disabled: !deletable, title: deletable ? undefined : REVIEWS_STAY },
          ]} />
          <div className="ib-list-head">
            <SelectAll sel={sel} label="Select every conversation in this view" />
            <div className="ib-search"><Search size={14} aria-hidden /><input className="input" placeholder="Search people and messages" value={q} onChange={e => setQ(e.target.value)} aria-label="Search conversations" /></div>
            <Pop align="end" trigger={<Btn size="sm" variant="ghost" aria-label={chips.length ? `Filters, ${chips.length} on` : 'Filters'}><ListFilter size={14} /><span className="ib-sort-label">Filters</span>{chips.length > 0 && <CountBadge n={chips.length} />}</Btn>}>
              <div className="ib-filter-pop" role="group" aria-label="Filters">
                {FILTER_MENUS}
                <Switch checked={intent} onChange={setIntent} label="Buying intent" />
              </div>
            </Pop>
            <Menu align="end" trigger={<Btn size="sm" variant="ghost" aria-label={`Sort: ${SORTS.find(x => x.id === sort)!.label}`}><ArrowUpDown size={14} /><span className="ib-sort-label">{SORTS.find(x => x.id === sort)!.label}</span></Btn>}
              items={SORTS.map(x => ({ label: x.label, hint: sort === x.id ? <Check size={14} aria-label="Current" /> : undefined, onSelect: () => setSort(x.id) }))} />
            {view === 'review' && list.length > 0 && !sel.count && <Btn size="sm" onClick={() => d({ type: 'inbox/bulk', ids, op: 'reviewed', value: true })}><CheckCheck size={14} />Review all {list.length}</Btn>}
          </div>
          {/* What narrows the list, said once, each one removable; then keep it as a view. */}
          {filtersOn && (
            <div className="ib-active" role="group" aria-label="Filters on">
              {label && <button type="button" className="filter" aria-pressed="true" aria-label={`Remove the label ${label}`} onClick={() => setLabel(null)}><Tag size={12} aria-hidden />{label}<X size={12} aria-hidden /></button>}
              {chips.map(([t, off]) => <button key={t} type="button" className="filter" aria-pressed="true" aria-label={`Remove the filter ${t}`} onClick={off}>{t}<X size={12} aria-hidden /></button>)}
              {naming === null ? <>
                <button type="button" className="link-btn t-sm" onClick={() => { clear(); setSavedId(null) }}>Clear filters</button>
                {savedId ? <button type="button" className="link-btn t-sm" onClick={() => {
                  const i = s.inbox.views.findIndex(x => x.id === savedId)
                  if (i >= 0) d({ type: 'core/do', agent: 'nova', do: { type: 'inbox/viewDelete', id: savedId }, undo: [{ type: 'inbox/viewRestore', view: s.inbox.views[i], index: i }], text: `Deleted the view “${s.inbox.views[i].name}”`, link: '/inbox' })
                  setSavedId(null)
                }}>Delete this view</button>
                  : <button type="button" className="link-btn t-sm" onClick={() => setNaming(cap(describe(f)))}>Save as view</button>}
              </> : (
                <form className="row tight nowrap" onSubmit={e => { e.preventDefault(); d({ type: 'inbox/viewAdd', view: { name: naming, view, f } }); setNaming(null) }}>
                  <input className="input w-240" autoFocus value={naming} onChange={e => setNaming(e.target.value)} aria-label="Name of the view" maxLength={40} />
                  <Btn size="sm" variant="ghost" onClick={() => setNaming(null)}>Cancel</Btn>
                  <Btn size="sm" type="submit" disabled={!naming.trim()}>Save view</Btn>
                </form>
              )}
            </div>
          )}
          {post && <PostHead post={post} compact={!!current} convs={all.filter(c => postKey(c) === post)} onAll={() => setPost(undefined)} />}
          {sel.count > 0 && confirmDelete && (
            <div className="m-2"><InlineConfirm danger confirm={`Delete ${deletable}`} onCancel={() => setConfirmDelete(false)} onConfirm={() => mod('delete')}>
              Deleting removes {deletable === 1 ? 'it' : `these ${deletable}`} from the networks for good. Nova keeps a copy here.{deletable < sel.count ? ` ${sel.count - deletable} reviews can’t be deleted.` : ''}
            </InlineConfirm></div>
          )}

          {!list.length ? (
            view === 'review' && !filtersOn ? <Empty icon={<CheckCheck size={18} />} title="Everything is reviewed" body="New conversations land here until someone looks at them." />
              : <Empty title="No conversations here" body="Try another view or clear the filters." action={filtersOn ? <Btn size="sm" onClick={clear}>Clear filters</Btn> : undefined} />
          ) : view === 'team' && !label ? (
            <ul className="ib-needs">
              {list.map(c => <NeedRow key={c.id} c={c} need={needOf(c)} sel={sel} current={c.id === id} onOpen={open(c)} />)}
            </ul>
          ) : (
            <ul className="ib-rows">
              {list.map((c, i) => {
                const answer = lastAnswer(c)
                // Sorted by date, the list is cut by day: a conversation from yesterday is under « Yesterday ».
                const day = (sort === 'newest' || sort === 'oldest') && (i === 0 || DAY_START(list[i - 1].at) !== DAY_START(c.at)) ? dayLabel(c.at, now) : null
                const st = statusOf(c)
                const one = (op: BulkOp) => (e: React.MouseEvent) => { e.stopPropagation(); d({ type: 'inbox/bulk', ids: [c.id], ...op }) }
                // On hover, the one or two moves the row allows without opening it (matrix §14: one visible decision).
                const acts = [
                  c.status === 'draft' && !!c.draft?.length && <Btn key="send" size="sm" aria-label={`Send Nova's reply to ${c.author}`} onClick={one({ op: 'approve' })}>Send</Btn>,
                  c.status === 'hidden' && <Btn key="unhide" size="sm" variant="ghost" icon aria-label={`Unhide ${c.author}`} title="Unhide" onClick={one({ op: 'unhide' })}><Eye size={14} /></Btn>,
                  !c.reviewed && <Btn key="rev" size="sm" variant="ghost" icon aria-label={`Mark ${c.author} reviewed`} title="Mark reviewed" onClick={one({ op: 'reviewed', value: true })}><CheckCheck size={14} /></Btn>,
                ].filter(Boolean)
                return (
                  <Fragment key={c.id}>
                    {day && <li className="ib-day"><h3>{day}</h3></li>}
                    <li className={`ib-row ${c.id === id ? 'current' : ''} ${c.unread ? 'ib-unread' : ''} ${sel.has(c.id) ? 'picked' : ''} ${c.reviewed ? 'ib-reviewed' : ''} ${waitingOn(c) ? '' : 'ib-settled'} ${c.status === 'hidden' ? 'ib-hidden' : ''}`}
                      onClick={e => (e.shiftKey || e.metaKey) ? sel.toggle(c.id, e.shiftKey) : nav(`/inbox/${c.id}`)}>
                      <SelectBox checked={sel.has(c.id)} visible={sel.count > 0} onToggle={shift => sel.toggle(c.id, shift)} label={`Select the conversation with ${c.author}`} />
                      <SocialAvatar name={c.author} network={c.network} size={40} />
                      <div className="ib-who">
                        <p className="ib-meta-line">
                          <Link to={`/inbox/${c.id}`} className="ib-need-who" onClick={e => e.stopPropagation()}>{c.author}</Link>
                          <Kind t={c.type} /><Mood s={c.sentiment} />
                          {c.account && c.account !== c.network && <span>{accountById(c.account).name}</span>}
                          {(c.intent ?? 0) >= 0.6 && <span className="ib-kind"><ShoppingBag size={14} aria-hidden />Wants to buy</span>}
                          {!!c.labels?.length && <span className="ib-row-labels">{c.labels.map(l => <span key={l} className="ib-label">{l}</span>)}</span>}
                        </p>
                        <p className="ib-need-quote">{lastText(c)}</p>
                        {answer && <ReplyLine by={answer.from === 'nova' ? 'nova' : ROSTER[answer.by ?? 'sam'].name}>{gist(answer.text, 16)}</ReplyLine>}
                      </div>
                      {/* Colour only where something is expected or at risk; settled states stay neutral. */}
                      <div className="ib-cell-status"><Pill tone={st.tone === 'alert' || st.tone === 'caution' ? st.tone : undefined}>{st.label}</Pill>{c.reviewed && <span className="ib-check" title={`Reviewed by ${c.reviewedBy === 'nova' ? 'Nova' : c.reviewedBy === 'claire' ? 'Claire' : 'you'}`}><CheckCheck size={14} aria-label="Reviewed" /></span>}<WaitTag c={c} /></div>
                      <div className={`ib-cell-end ${acts.length ? 'has-acts' : ''}`}>
                        <div className="ib-end-info"><span className="mono ib-cell-time">{hhmm(c.at)}</span><AssigneeFace who={c.assignee} /></div>
                        {acts.length > 0 && <div className="ib-row-acts">{acts}</div>}
                      </div>
                    </li>
                  </Fragment>
                )
              })}
            </ul>
          )}

        </section>

        {current ? <ConversationPanel c={current} labels={labels} onClose={() => nav('/inbox')} onSaveReply={t => { setSavedSeed(t); setSaved(true) }} onPost={p => apply({ post: p })} /> : null}
      </div>
    </div>
  )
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
      meta={<><Kind t={c.type} /><Mood s={c.sentiment} /><span>{NETWORK_LABEL[c.network]}</span><span>{ago(c.at, now)}</span></>}
      aside={<WaitTag c={c} />}
      why={need === 'call' ? <><Pill tone="alert">Your call</Pill>{reasonOf(c)}
          <Why agent="nova" title="Why Nova escalated">{c.trigger ? <WhyEscalated c={c} fan={fanOf(s, c)} /> : <p>{c.note}</p>}</Why></>
        : need === 'check' && flag ? <><Pill tone="caution">Check a passage</Pill>{gist(flag.note, 14)}</>
        : need === 'yours' ? <Pill>You’re replying</Pill> : undefined}
      agent={need !== 'yours' && drafted ? 'nova' : undefined}
      main={need === 'yours' ? <Btn variant="primary" onClick={() => onOpen()}><MessageSquare size={14} />Reply</Btn>
        : drafted ? <Btn variant="primary" onClick={send}><Send size={14} />{need === 'call' ? 'Send holding reply' : need === 'check' ? 'Send as is' : 'Send'}</Btn>
        : <Btn variant="primary" onClick={takeOver}><Hand size={14} />Take over</Btn>}
      alt={(need !== 'yours' && drafted) || claire ? <>
        {drafted && <Btn size="sm" onClick={() => onOpen(true)}>Edit</Btn>}
        {drafted && <Btn size="sm" onClick={takeOver}><Hand size={14} />Take over</Btn>}
        {claire && <Btn size="sm" onClick={() => d({ type: 'inbox/claire', id: c.id })}><UserRound size={14} />Ask Claire</Btn>}
      </> : undefined}
      open={<Btn size="sm" variant="ghost" onClick={() => onOpen()}><ArrowUpRight size={14} aria-hidden />Open</Btn>}>
      <div className="ib-bubble them">
        {c.post && <span className="ib-bubble-on">On {c.post}</span>}
        <p>{c.trigger ? <Trigger text={text} words={c.trigger} /> : text}</p>
        {tr && <p className="ib-tr">Translated from {tr.lang}: “{tr.en}”</p>}
      </div>
      {drafted && need !== 'yours' && (
        <div className="ib-reply-card">
          <p className="ib-reply-by"><Mark agent="nova" />{need === 'call' ? 'Nova’s holding reply' : 'Nova’s reply'}</p>
          {c.dm && <span className="ib-half"><MessageSquare size={14} aria-hidden />In public</span>}
          <p className="ib-bubble nova"><FlagText parts={c.draft!} /></p>
          {c.dm && <><span className="ib-half"><Mail size={14} aria-hidden />Then by DM</span><p className="ib-bubble nova">{c.dm}</p></>}
        </div>
      )}
    </NeedCard>
  )
}

/** One conversation of With the team: who wrote, what, who on the team has it, and how long the customer has waited. */
function NeedRow({ c, need, sel, current, onOpen }: { c: Conversation; need: Need; sel: ReturnType<typeof useSelection>; current: boolean; onOpen: (edit?: boolean) => void }) {
  const said = lastText(c)
  return (
    <li className={`ib-need ${current ? 'current' : ''} ${sel.has(c.id) ? 'picked' : ''} ${c.unread ? 'ib-unread' : ''}`} onClick={e => (e.shiftKey || e.metaKey) ? sel.toggle(c.id, e.shiftKey) : onOpen()}>
      <SelectBox checked={sel.has(c.id)} visible={sel.count > 0} onToggle={shift => sel.toggle(c.id, shift)} label={`Select the conversation with ${c.author}`} />
      <SocialAvatar name={c.author} network={c.network} size={40} />
      <div className="ib-need-main">
        <p className="ib-meta-line ib-need-head">
          <Link to={`/inbox/${c.id}`} className="ib-need-who" onClick={e => e.stopPropagation()}>{c.author}</Link>
          <Kind t={c.type} /><Mood s={c.sentiment} />
          {need === 'claire' && <span className="ib-need-status"><Pill>Waiting on Claire</Pill></span>}
          {need === 'team' && <span className="ib-need-status"><Pill>With {ROSTER[c.assignee!].short}</Pill></span>}
        </p>
        <p className="ib-need-quote">{said}{translate(said) && <span className="faint"> · {translate(said)!.lang}</span>}</p>
        {need === 'claire' && <ReplyLine by="Claire Dubois"><ClaireLine c={c} /></ReplyLine>}
        {need === 'team' && <ReplyLine by={ROSTER[c.assignee!].name}>{c.draft?.length ? 'Sends Nova’s draft' : ROSTER[c.assignee!].role.split(' · ')[0]}</ReplyLine>}
      </div>
      <div className="ib-need-acts" onClick={e => e.stopPropagation()}>
        <WaitTag c={c} fallback />
        <div className="ib-need-btns"><Btn size="sm" variant="ghost" onClick={() => onOpen()}>Open</Btn></div>
      </div>
    </li>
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

/** The post a filtered list is about. The rows say what Nova did with each comment. */
function PostHead({ post, convs, onAll, compact }: { post: string; convs: Conversation[]; onAll: () => void; compact?: boolean }) {
  const waiting = convs.filter(waitingOn).length
  const net = convs[0]?.network
  return (
    <div className="ib-post-head">
      {net && <Net n={net} />}
      <div className="grow">
        <p className="ellipsis"><b>{compact ? post.replace(/^[^“]*“|”$/g, '') : post}</b><span className="faint"> · {convs.length} comment{convs.length === 1 ? '' : 's'}{waiting ? ` · ${waiting} waiting` : ''}</span></p>
      </div>
      <Btn size="sm" variant="ghost" onClick={onAll}>{compact ? 'All' : 'All posts'}</Btn>
    </div>
  )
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
/** Existing labels, then a field to name a new one: no browser prompt. A popover, since a menu can't hold a text field. */
function LabelMenu({ trigger, labels, onPick }: { trigger: ReactNode; labels: string[]; onPick: (l: string) => void }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const pick = (l: string) => { onPick(l); setOpen(false); setName('') }
  return (
    <Pop align="start" open={open} onOpenChange={setOpen} trigger={trigger}>
      {labels.map(l => <button key={l} type="button" className="menu-item" onClick={() => pick(l)}><Tag size={14} />{l}</button>)}
      {labels.length > 0 && <div className="menu-sep" />}
      <form className="row tight nowrap" onSubmit={e => { e.preventDefault(); if (name.trim()) pick(name.trim()) }}>
        <input className="input grow" value={name} onChange={e => setName(e.target.value)} placeholder="New label" aria-label="New label" autoFocus={!labels.length} />
        <Btn size="sm" type="submit" disabled={!name.trim()}>Add</Btn>
      </form>
    </Pop>
  )
}

type PanelTab = 'conversation' | 'contact' | 'history'

function ConversationPanel({ c, labels, onClose, onSaveReply, onPost }: { c: Conversation; labels: string[]; onClose: () => void; onSaveReply: (text: string) => void; onPost: (post: string) => void }) {
  const { s, d } = useStore()
  const now = useNow(10000)
  const [tab, setTab] = useState<PanelTab>('conversation')
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  const [dmText, setDmText] = useState('')
  const [mode, setMode] = useState<'reply' | 'note'>('reply')
  const [reply, setReply] = useState('')
  const [picked, setPicked] = useState<string>()
  const savedFrom = s.inbox.saved.find(r => r.id === c.savedFrom)
  const contact = CONTACTS.find(k => k.id === c.contact)
  const card = c.handoff ? s.handoffs.find(h => h.id === c.handoff) : undefined
  const draftPlain = (c.draft ?? []).map(x => (typeof x === 'string' ? x : x.text)).join('')
  const one = (op: BulkOp) => d({ type: 'inbox/bulk', ids: [c.id], ...op })
  const modOne = (op: ModOp) => d({ type: 'inbox/moderate', ids: [c.id], op })
  const nav = useNavigate()
  const [deleting, setDeleting] = useState(false)
  const banned = !!s.inbox.banned?.includes(c.author)
  const history = historyOf(s, c, now)
  const items = itemsOf(s, c)

  const loc = useLocation()
  const wantsEdit = !!(loc.state as { edit?: boolean } | null)?.edit
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    setEditing(wantsEdit && !!c.draft?.length); setText(draftPlain); setDmText(c.dm ?? ''); setReply(''); setPicked(undefined); setTab('conversation'); setNoting(false)
    if (c.unread && s.inbox.convs.some(x => x.id === c.id)) d({ type: 'inbox/read', id: c.id })
  }, [c.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // While Nova's draft waits on a decision, the note field folds to one button so it never covers Send.
  const pending = c.status === 'draft' || (c.status === 'escalated' && !!c.draft)
  const [noting, setNoting] = useState(false)
  // Open on the latest message, like any conversation, and follow it when a message or a draft arrives:
  // the draft and its Send sit right under it. The docked panel is as tall as the window, so its foot is brought into view too.
  useEffect(() => {
    const toFoot = () => {
      if (!body.current) return
      body.current.scrollTop = body.current.scrollHeight
      const panel = body.current.closest('.ib-panel')
      if (panel && panel.getBoundingClientRect().bottom > window.innerHeight) panel.scrollIntoView({ block: 'end' })
    }
    // Once now, once after the panel's slide-in (on a fresh load the layout settles only then).
    const f = requestAnimationFrame(toFoot)
    const t = setTimeout(toFoot, 300)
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

  return (
    <aside className="ib-panel card" aria-label={`Conversation with ${c.author}`}>
      <header className="ib-panel-head">
        <SocialAvatar name={c.author} network={c.network} size={40} />
        <div className="ib-panel-title">
          <h2 className="ellipsis"><button className="ib-author-btn" onClick={() => setTab('contact')} title={`Everything from ${c.author}`}>{c.author}</button></h2>
          <p className="ib-meta-line"><Kind t={c.type} /><Mood s={c.sentiment} /><span>{NETWORK_LABEL[c.network]}{c.account && c.account !== c.network ? ` · ${accountById(c.account).name}` : ''}</span><span>{ago(c.at, now)}</span></p>
          {/* The contact in one line; the Contact tab keeps the orders. */}
          {contact && (
            <p className="ib-meta-line ib-contact-line">
              {contact.since ? <span>Customer since {contact.since}</span> : <span>Not a customer yet</span>}
              {contact.orders.length > 0 && <span className="num">{contact.orders.length} order{contact.orders.length === 1 ? '' : 's'} · €{contact.orders.reduce((a, o) => a + o.total, 0)}</span>}
              {contact.followers && <span className="num">{contact.followers} followers</span>}
              {contact.tags.map(t => <Pill key={t} tone={t === 'At risk' ? 'caution' : undefined}>{t}</Pill>)}
            </p>
          )}
        </div>
        <Pill tone={statusOf(c).tone}>{statusOf(c).label}</Pill>
        <Btn variant="ghost" icon size="sm" aria-label="Close the conversation" title="Close (Esc)" onClick={onClose}><X size={16} /></Btn>
      </header>

      <div className="ib-panel-tools">
        <Menu align="start" trigger={<Btn size="sm" variant="ghost">{c.assignee ? <><AssigneeFace who={c.assignee} size={16} />{ROSTER[c.assignee].short}</> : <><UserRound size={14} />Assign</>}<ChevronDown size={12} /></Btn>}
          items={assignItems(v => one({ op: 'assign', value: v }), claireOn(s))} />
        <Btn size="sm" variant="ghost" onClick={() => one({ op: 'reviewed', value: !c.reviewed })}><CheckCheck size={14} />{c.reviewed ? 'Mark not reviewed' : 'Mark reviewed'}</Btn>
        {/* Sentiment, like and moderation: one menu (the sentiment is already in the header). */}
        <Menu align="start" trigger={<Btn size="sm" variant="ghost">More<ChevronDown size={12} /></Btn>} items={[
          { heading: 'Sentiment' },
          ...(Object.keys(SENT) as Sentiment[]).map(x => ({ label: <Mood s={x} />, hint: c.sentiment === x ? <Check size={14} aria-label="Current" /> : undefined, onSelect: () => one({ op: 'sentiment', value: x }) })),
          'sep',
          { label: c.liked ? 'Unlike' : 'Like', icon: <Heart size={14} fill={c.liked ? 'currentColor' : 'none'} />, onSelect: () => modOne(c.liked ? 'unlike' : 'like') },
          ...(c.type !== 'dm' && c.type !== 'review' ? [{ label: 'Reply in private', hint: 'Nova drafts the DM', icon: <Mail size={14} />, onSelect: () => { d({ type: 'inbox/private', id: c.id }); nav(`/inbox/${c.id}-dm`) } }] : []),
          ...(canModerate(c) ? [
            { label: 'Report as spam', hint: 'Hides it, Nova learns', icon: <OctagonAlert size={14} />, onSelect: () => modOne('spam') },
            { label: banned ? `Unban ${c.author}` : `Ban ${c.author}`, hint: banned ? undefined : 'Hides all, now and later', icon: <Ban size={14} />, onSelect: () => modOne(banned ? 'unban' : 'ban') },
            ...(!c.removed ? [{ label: 'Delete…', hint: 'Can’t be undone', icon: <Trash2 size={14} />, onSelect: () => setDeleting(true) }] : []),
          ] : [{ label: 'Reviews can’t be hidden, reported or deleted', disabled: true, onSelect: () => {} }]),
        ]} />
        {(c.labels ?? []).map(l => (
          <span key={l} className="ib-label">{l}<button aria-label={`Remove the label ${l}`} onClick={() => one({ op: 'unlabel', value: l })}><X size={12} /></button></span>
        ))}
        <LabelMenu trigger={<Btn size="xs" variant="ghost" aria-label="Add a label"><Plus size={12} />Label</Btn>} labels={labels.filter(l => !c.labels?.includes(l))} onPick={l => one({ op: 'label', value: l })} />
      </div>

      <AssignNote c={c} />
      {(c.suggested ?? []).map(id => s.inbox.rules.find(r => r.id === id && r.on)).filter(r => !!r).map(r => (
        <div key={r.id} className="ib-suggest" role="status">
          <AgentAvatar agent="nova" mono size={16} /><span className="grow"><b>Nova suggests: {thenText(r.then)}</b><span className="faint"> · rule: {whenText(r)}</span></span>
          <div className="suggests-acts"><Btn size="xs" onClick={() => d({ type: 'inbox/ruleApply', id: c.id, rule: r.id })}>Apply</Btn></div>
          <Btn size="xs" variant="ghost" onClick={() => d({ type: 'inbox/ruleDismiss', id: c.id, rule: r.id })}>Dismiss</Btn>
        </div>
      ))}
      {deleting && (
        <InlineConfirm danger confirm="Delete" onCancel={() => setDeleting(false)} onConfirm={() => { modOne('delete'); setDeleting(false) }}>{deleteWarning(c)}</InlineConfirm>
      )}
      <Tabs value={tab} onChange={setTab} items={[
        { value: 'conversation', label: 'Conversation', count: c.messages.length },
        { value: 'contact', label: 'Contact', count: items.length },
        { value: 'history', label: 'History', count: history.length },
      ]} />

      {tab === 'history' ? <HistoryTab c={c} lines={history} /> : tab === 'contact' ? <ContactTab c={c} items={items} /> : (
        <div className="ib-panel-body" ref={body}>
          <div className="ib-thread">
            {c.post && <div className="ib-post"><span className="faint">On</span> <button className="link-btn" onClick={() => onPost(postKey(c)!)} title="See every comment on this post">{c.post}</button></div>}
            {c.stars && <div className="ib-stars" aria-label={`${c.stars} out of 5 stars`}>{'★'.repeat(c.stars)}<span>{'★'.repeat(5 - c.stars)}</span></div>}
            {thread.map(x => x.kind === 'note' ? (
              <div key={x.n.id} className="ib-msg ib-note-msg">
                {x.n.by === 'claire' ? <Mark agent="claire" /> : <SocialAvatar name="Sam Rivera" size={24} />}
                <div className="bubble">
                  <div className="meta"><b><StickyNote size={12} aria-hidden /> {x.n.by === 'claire' ? 'Claire' : 'You'} · internal note</b><span className="mono faint">{hhmm(x.n.at)}</span></div>
                  <p>{x.n.text}</p>
                </div>
              </div>
            ) : (
              <div key={x.m.id} className={`ib-msg ${x.m.from} ${x.m.undone ? 'undone' : ''}`}>
                {x.m.from === 'nova' ? <Mark agent="nova" /> : x.m.from === 'you' ? <SocialAvatar name={ROSTER[x.m.by ?? 'sam'].name} size={24} /> : <SocialAvatar name={c.author} network={c.network} size={24} />}
                <div className="bubble">
                  <div className="meta">
                    <b>{x.m.from === 'them' ? c.author : x.m.from === 'you' ? (x.m.by && x.m.by !== 'sam' ? ROSTER[x.m.by].name : 'You') : x.m.auto ? 'Nova · auto' : 'Nova · approved by you'}</b>
                    <span className="mono faint">{hhmm(x.m.at)}</span>
                  </div>
                  <p>{x.m.from === 'them' && c.trigger ? <Trigger text={x.m.text} words={c.trigger} /> : x.m.text}</p>
                  <English text={x.m.text} from={x.m.from === 'them'} />
                  {x.m.undone && <span className="faint ib-meta">Deleted by you</span>}
                  {x.m.from !== 'them' && !x.m.undone && <button className="link-btn t-xs" onClick={() => onSaveReply(toTemplate(x.m.text, c))}>Save as reply</button>}
                  {x.m.auto && x.m.undoUntil && x.m.undoUntil > now && !x.m.undone && (
                    <Btn size="xs" variant="ghost" onClick={() => d({ type: 'inbox/undoAuto', id: c.id, msg: x.m.id })}><Undo2 size={12} />Undo · {left(x.m.undoUntil, now)}</Btn>
                  )}
                </div>
              </div>
            ))}
            {c.choice?.did === 'like' && c.status === 'auto' && <div className="row tight ib-note"><Heart size={14} fill="currentColor" aria-hidden /><span className="grow">Nova liked it instead of answering: {c.choice.why}.</span><Btn size="xs" onClick={() => d({ type: 'inbox/answerThis', id: c.id })}>Answer this one</Btn></div>}
            {/* An escalation's note says its rule, already behind « Why? » on the draft. */}
            {c.note && !(c.trigger && (c.status === 'escalated' || c.status === 'claire')) && <p className="ib-note faint">{c.note}{PUBLIC.includes(c.type) && s.inbox.convs.some(x => x.id === dmId(c.id)) && <> · <Link className="link-btn" to={`/inbox/${dmId(c.id)}`}>Open the DM</Link></>}</p>}
            {card?.claire?.reply && (
              <div className="ib-claire"><Mark agent="claire" /><div><b>Claire {card.claire.verdict === 'changes' ? 'asked for changes' : 'declined'}</b><p>“{card.claire.reply}”</p></div></div>
            )}
          </div>

          {(c.status === 'draft' || (c.status === 'escalated' && c.draft)) && (
            <div className="ib-draft">
              <div className="row tight ib-draft-by">
                <Mark agent="nova" />{c.status === 'escalated' ? <>Nova’s holding reply · your call{c.trigger && <Why agent="nova" title="Why Nova escalated"><WhyEscalated c={c} fan={fanOf(s, c)} /></Why>}</>
                  : <>Nova’s draft{(savedFrom || !!c.rules?.length) && (
                    // Where the draft comes from (matrix §13: a source is a popover).
                    <Why agent="nova" title="Where Nova’s draft comes from" rules={c.rules}>
                      {savedFrom && <p>Saved reply “{savedFrom.name}”, adapted by Nova.</p>}
                    </Why>
                  )}</>}
              </div>
              {c.product && <ProductFound d={c.product} />}
              {c.dm && <div className="ib-half"><MessageSquare size={14} aria-hidden />In public</div>}
              {editing ? <textarea className="textarea" rows={c.dm ? 2 : 4} value={text} onChange={e => setText(e.target.value)} aria-label={c.dm ? 'Edit the public reply' : 'Edit Nova’s draft'} autoFocus />
                : <p className="ib-draft-text ib-bubble nova"><FlagText parts={c.draft ?? []} /></p>}
              {!editing && <English text={draftPlain} />}
              {c.dm && <>
                <div className="ib-half"><Mail size={14} aria-hidden />Then by DM</div>
                {editing ? <textarea className="textarea" rows={3} value={dmText} onChange={e => setDmText(e.target.value)} aria-label="Edit the DM" />
                  : <p className="ib-draft-text ib-bubble nova">{c.dm}</p>}
              </>}
              {!!c.attachments?.length && (
                <ul className="ib-attach">
                  {c.attachments.map(a => (
                    <li key={a.id} className={a.removed ? 'removed' : ''}>
                      {a.kind === 'exchange' ? <ShoppingBag size={14} /> : <Paperclip size={14} />}
                      <span>{a.label}</span><span className="faint">· {a.limit}</span>
                      <button className="link-btn" onClick={() => d({ type: 'inbox/attach', id: c.id, att: a.id })} aria-label={a.removed ? `Add back ${a.label}` : `Remove ${a.label}`}>{a.removed ? 'Add back' : <X size={14} />}</button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="row">
                {editing ? (
                  <>
                    <Btn variant="primary" onClick={() => { d({ type: 'inbox/approve', id: c.id, text, dm: c.dm ? dmText : undefined }); setEditing(false) }}><Send size={14} />Send edited reply</Btn>
                    <Btn variant="ghost" onClick={() => setEditing(false)}>Cancel</Btn>
                  </>
                ) : (
                  <>
                    <Suggests agent="nova"><Btn variant="primary" onClick={() => one({ op: 'approve' })}><Send size={14} />{c.status === 'escalated' ? 'Send holding reply' : 'Send'}</Btn></Suggests>
                    <Btn onClick={() => { setText(draftPlain); setDmText(c.dm ?? ''); setEditing(true) }}>Edit</Btn>
                  </>
                )}
                <Menu align="start" trigger={<Btn variant="ghost">More<ChevronDown size={12} /></Btn>} items={[
                  { label: 'Take over', hint: 'Nova stays out', icon: <Hand size={14} />, onSelect: () => d({ type: 'inbox/takeover', id: c.id }) },
                  ...(claireOn(s) ? [{ label: 'Ask Claire', icon: <UserRound size={14} />, onSelect: () => d({ type: 'inbox/claire', id: c.id }) }] : []),
                  { label: 'Hide', icon: <EyeOff size={14} />, onSelect: () => d({ type: 'inbox/hide', id: c.id, hidden: true }) },
                ]} />
              </div>
            </div>
          )}

          {c.status === 'hidden' && (
            <div className="ib-draft row"><span className="muted grow">Hidden from your public page. Nobody else sees it.</span><Btn onClick={() => d({ type: 'inbox/hide', id: c.id, hidden: false })}>Unhide</Btn></div>
          )}
          {c.status === 'claire' && (c.trigger || !card?.claire?.reply) && (
            <div className="ib-draft">
              {c.trigger && <>
                <div className="row tight ib-draft-by"><Mark agent="nova" />Nova escalated this to Claire with a holding reply<Why agent="nova" title="Why Nova escalated"><WhyEscalated c={c} fan={fanOf(s, c)} /></Why></div>
                {c.dm && <div className="ib-half"><MessageSquare size={14} aria-hidden />In public</div>}
                {!!c.draft?.length && <p className="ib-draft-text ib-bubble nova"><FlagText parts={c.draft} /></p>}
                {c.dm && <><div className="ib-half"><Mail size={14} aria-hidden />Then by DM</div><p className="ib-draft-text ib-bubble nova">{c.dm}</p></>}
              </>}
              <span className="muted">{card?.claire?.reply ? 'Claire answered: send it from the Desk.' : 'Waiting on Claire.'}</span>
              {card?.claire?.reply && <Link to={`/?card=${card.id}`} className="link-btn t-xs">Review on Desk</Link>}
            </div>
          )}

          {pending && !noting && !reply ? (
            <div className="ib-reply ib-reply-folded">
              <Btn size="sm" variant="ghost" onClick={() => { setMode('note'); setNoting(true) }}><StickyNote size={14} />Note for the team</Btn>
            </div>
          ) : (
          <form className={`ib-reply ${mode === 'note' ? 'ib-noting' : ''}`} onSubmit={e => { e.preventDefault(); submit() }}>
            <div className="row tight">
              {canReply && <button type="button" className={`ib-mode ${mode === 'reply' ? 'on' : ''}`} onClick={() => setMode('reply')} aria-pressed={mode === 'reply'}><Send size={14} />Reply</button>}
              <button type="button" className={`ib-mode ${mode === 'note' || !canReply ? 'on' : ''}`} onClick={() => setMode('note')} aria-pressed={mode === 'note' || !canReply}><StickyNote size={14} />Note for the team</button>
            </div>
            <label htmlFor="ib-reply" className="sr-only">{mode === 'note' || !canReply ? 'Internal note' : `Reply to ${c.author}`}</label>
            <textarea id="ib-reply" className="textarea" rows={2} autoFocus={noting}
              placeholder={mode === 'note' || !canReply ? 'Note for the team — Claire sees it, the customer doesn’t' : `Reply to ${c.author} as Fernway…`}
              value={reply} onChange={e => setReply(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (!canReply) setMode('note'); submit() } }} />
            <div className="row">
              {canReply && mode === 'reply' && (
                <Menu align="start" trigger={<Btn size="sm" variant="ghost"><MessageSquareText size={14} />Saved replies<ChevronDown size={12} /></Btn>}
                  items={s.inbox.saved.map(r => ({ label: r.name, hint: <span className="num faint">{r.uses}</span>, onSelect: () => { setReply(fill(r, c)); setPicked(r.id) } }))} />
              )}
              <span className="faint t-xs">{mode === 'note' || !canReply ? '' : c.status === 'takeover' ? 'Nova won’t reply in this conversation.' : c.status === 'auto' ? 'Nova answered. You can add to it.' : ''}</span>
              <span className="spacer" />
              {/* A note is never the panel's main action: only a reply to the customer is orange. */}
              <Btn variant={mode === 'note' || !canReply ? undefined : 'primary'} size="sm" type="submit" disabled={!reply.trim()} onClick={() => { if (!canReply) setMode('note') }}>
                {mode === 'note' || !canReply ? <><StickyNote size={14} />Add note</> : <><Send size={14} />Send</>}
              </Btn>
            </div>
          </form>
          )}
        </div>
      )}
    </aside>
  )
}

/** Agorapulse's « Assign with a note »: Nova's handoff note for the teammate, which Sam can rewrite. */
function AssignNote({ c }: { c: Conversation }) {
  const { d } = useStore()
  const [edit, setEdit] = useState<string | null>(null)
  useEffect(() => setEdit(null), [c.id, c.assignee])
  const who = c.assignee
  if (!who || who === 'sam') return null
  const note = assignNoteOf(c)
  const name = ROSTER[who].short
  const save = () => { d({ type: 'inbox/assignNote', id: c.id, text: edit ?? '' }); setEdit(null) }
  if (!note && edit === null) return <div className="ib-assign-note"><button className="link-btn t-xs" onClick={() => setEdit('')}>Add a note for {name}</button></div>
  return (
    <div className="ib-assign-note" role="group" aria-label={`Note for ${name}`}>
      <AssigneeFace who={who} />
      <div className="grow">
        <div className="t-xs"><b>Note for {name}</b><span className="faint"> · {note?.by === 'nova' ? 'written by Nova' : 'by you'}</span></div>
        {edit === null ? <p>{note?.text}</p> : (
          <>
            <textarea className="textarea" rows={2} value={edit} onChange={e => setEdit(e.target.value)} aria-label={`Note for ${name}`} autoFocus
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save() } if (e.key === 'Escape') { e.stopPropagation(); setEdit(null) } }} />
            <div className="row tight"><Btn size="xs" onClick={save}>Save note</Btn><Btn size="xs" variant="ghost" onClick={() => setEdit(null)}>Cancel</Btn></div>
          </>
        )}
      </div>
      {edit === null && <Btn size="xs" variant="ghost" onClick={() => setEdit(note?.text ?? '')}>Edit</Btn>}
    </div>
  )
}

const ACTOR: Record<Actor, string> = { nova: 'Nova', rule: 'Inbox rule', echo: 'Echo', sam: 'You', claire: 'Claire', leo: 'Léo', yanis: 'Yanis' }

/** Agorapulse's « Show history »: who did what to this conversation (Nova, a rule, Echo, you, a teammate), from the journal. */
function HistoryTab({ c, lines }: { c: Conversation; lines: HistoryLine[] }) {
  const { d } = useStore()
  const first = c.messages[0]
  return (
    <div className="ib-panel-body">
      <ol className="ib-history" aria-label={`History of the conversation with ${c.author}`}>
        <li>
          <span className="mono faint">{hhmm(first?.at ?? c.at)}</span>
          <SocialAvatar name={c.author} network={c.network} size={24} />
          <div className="grow"><b>{c.author}</b> {TYPE_LABEL[c.type].toLowerCase()} came in on {NETWORK_LABEL[c.network]}</div>
        </li>
        {lines.map(x => (
          <li key={x.id} className={x.undone ? 'undone' : ''}>
            <span className="mono faint">{hhmm(x.at)}</span>
            {x.by === 'nova' || x.by === 'echo' || x.by === 'claire' ? <Mark agent={x.by} /> : x.by === 'rule' ? <span className="ib-history-rule" aria-hidden><ListChecks size={14} /></span> : <AssigneeFace who={x.by} />}
            <div className="grow">
              <b>{ACTOR[x.by]}</b> {x.text}
              {x.reason && <div className="faint t-xs">{x.reason}</div>}
            </div>
            {x.undone ? <Pill>Undone</Pill> : x.undo && <Btn size="xs" variant="ghost" onClick={() => d({ type: 'core/undo', id: x.undo! })}><Undo2 size={12} />Undo</Btn>}
          </li>
        ))}
      </ol>
      {!lines.length && <p className="faint ib-history-empty">Nothing done on it yet. Nova, your rules and the team show up here.</p>}
    </div>
  )
}

/** Agorapulse's « User view »: Nova's line on who they are, then everything they sent, on every network. */
function PersonItems({ c, items }: { c: Conversation; items: Conversation[] }) {
  const others = items.filter(o => o.id !== c.id)
  const now = useNow(30000)
  return (
    <section>
      <div className="section-title">Other conversations {!!others.length && <span className="faint num">· {others.length}</span>}</div>
      {others.length ? (
        <ul className="rows">{others.map(o => (
          <li className="py-6" key={o.id}>
            <Link to={`/inbox/${o.id}`} className="row nowrap tight"><Net n={o.network} /><Kind t={o.type} /><span className="ellipsis grow">{lastText(o)}</span><span className="faint">{ago(o.at, now)}</span></Link>
          </li>
        ))}</ul>
      ) : <p className="muted t-sm">First time they write to Fernway.</p>}
    </section>
  )
}

/** Who they are at a glance: face, name, tags, then every handle and where they live. */
function ContactHead({ name, network, handles, location, tags }: { name: string; network?: Network; handles: { network: Network; handle: string }[]; location?: string; tags: string[] }) {
  return (
    <header className="ib-contact-head">
      <SocialAvatar name={name} network={network} size={48} />
      <div className="grow">
        <div className="row tight"><h3>{name}</h3>{tags.map(t => <Pill key={t} tone={t === 'At risk' ? 'caution' : undefined}>{t}</Pill>)}</div>
        <ul className="ib-handles">
          {handles.map(h => <li key={h.handle + h.network}><Net n={h.network} />{h.handle}</li>)}
          {location && <li><MapPin size={14} aria-hidden />{location}</li>}
        </ul>
      </div>
    </header>
  )
}

function ContactTab({ c, items }: { c: Conversation; items: Conversation[] }) {
  const { s } = useStore()
  const contact = CONTACTS.find(k => k.id === c.contact)
  const nova = <p className="ib-person"><Mark agent="nova" /><span>{personOf(s, c)}</span></p>
  if (!contact) return (
    <div className="ib-panel-body ib-contact">
      <ContactHead name={c.author} network={c.network} handles={[]} tags={[]} />
      {nova}
      <PersonItems c={c} items={items} />
      <p className="muted t-sm">No customer record: Nova matches profiles by handle and order email, and nothing matched this person yet.</p>
    </div>
  )
  const spent = contact.orders.reduce((a, o) => a + o.total, 0)
  return (
    <div className="ib-panel-body ib-contact">
      <ContactHead name={contact.name} network={contact.handles[0]?.network} handles={contact.handles} location={contact.location} tags={contact.tags} />
      {nova}
      {/* Only the numbers that say something: no €0 and 0 orders for someone who never bought. */}
      <dl className="ib-facts">
        {contact.followers && <div><dt>Followers</dt><dd className="num">{contact.followers}</dd></div>}
        {contact.orders.length ? <>
          <div><dt>Spent</dt><dd className="num">€{spent}</dd></div>
          <div><dt>Orders</dt><dd className="num">{contact.orders.length}</dd></div>
        </> : <div><dt>Orders</dt><dd>None yet</dd></div>}
        {contact.since && <div><dt>Customer since</dt><dd>{contact.since}</dd></div>}
      </dl>
      {contact.notes && <section><div className="section-title">About</div><p>{contact.notes}</p></section>}
      <PersonItems c={c} items={items} />
      {!!contact.orders.length && (
        <section>
          <div className="section-title">Orders <span className="faint">· Shopify</span></div>
          <ul className="ib-orders">
            {contact.orders.map(o => (
              <li key={o.id}>
                <div className="row nowrap"><b className="mono">{o.id}</b><span className="faint">{o.date}</span><span className="spacer" /><b className="num">€{o.total}</b></div>
                <div className="row nowrap"><span className="muted ellipsis grow">{o.items}</span><Pill tone={o.status === 'Late' ? 'alert' : o.status === 'Returned' || o.status === 'Processing' ? 'caution' : o.status === 'Delivered' ? 'ok' : undefined}>{o.status}</Pill></div>
              </li>
            ))}
          </ul>
        </section>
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
    <p className="ib-product t-sm"><b>{d.name}</b> · €{d.price} · {d.match}% match{' '}
      <MoreInfo title="The product Nova found">
        <ul className="ib-why" aria-label="The product Nova found">
          <li><b>Product</b><span>{d.name} · €{d.price} · {d.match}% match</span></li>
          {d.other && <li><b>Not</b><span>{d.other.name}: {d.other.why}</span></li>}
          <li><b>Link</b><span>{d.link} · tracked as utm_campaign={d.utm}</span></li>
          {d.offer && <li><b>Offer</b><span>{d.offer}</span></li>}
        </ul>
      </MoreInfo>
    </p>
  )
}
