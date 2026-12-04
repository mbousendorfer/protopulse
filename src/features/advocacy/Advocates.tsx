// Strategy › Advocates: the people who share Fernway's posts (Agorapulse's Advocacy › Advocates), kept by Sage.
import { useMemo, useState } from 'react'
import { Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import { ago } from '../../app/time'
import { LOCALE_LABEL, TEAM_LABEL, leaderboard, participation, type Advocate, type AdvocateType, type DList, type Locale } from '../../data/advocacy'
import { Btn, Empty, Field, Filters, Mark, Meta, Meter, Metrics, Pill, Pop, SectionHead, Select, Sheet, Tabs, Toggles } from '../../ui'
import { SelectAll, SelectBox, BulkBar, useSelection, type BulkAction } from '../../ui/Selection'
import { DecisionRow, CardActs } from '../../ui/Decisions'
import { Props, Section } from '../../ui/ObjectPanel'
import { InfoPop } from '../../ui/More'
import { SocialAvatar } from '../../ui/SocialAvatar'
import { strategyNeeds } from '../strategy/slice'
import { parseEmails } from './recruit'
import { KitList } from './Kits'
import './advocacy.css'

const LOCALES = Object.keys(LOCALE_LABEL) as Locale[]
const fmt = (n: number) => n.toLocaleString('en-GB')
const date = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const kind = (a: Advocate) => (a.type === 'internal' ? 'Internal' : 'External')
type Nav = { prev?: () => void; next?: () => void; noun: string }
/** Previous / next in a list of ids, for the sheet's ‹ › and J / K. */
const navOf = (ids: string[], open: string | null, set: (id: string) => void): Nav => {
  const i = open ? ids.indexOf(open) : -1
  return { prev: i > 0 ? () => set(ids[i - 1]) : undefined, next: i >= 0 && i < ids.length - 1 ? () => set(ids[i + 1]) : undefined, noun: 'advocate' }
}

export default function Advocates() {
  const loc = useLocation()
  const nav = useNavigate()
  const { s } = useStore()
  const view = loc.pathname.split('/')[3] ?? ''
  const tab = view === 'lists' || view === 'leaderboard' || view === 'kits' ? view : 'members'
  return (
    <div className="stack lg">
      <AdvSummary />
      <SageNews />
      <Tabs value={tab} onChange={v => nav(v === 'members' ? '/strategy/advocates' : `/strategy/advocates/${v}`)}
        items={[{ value: 'members', label: 'Members', count: s.strategy.advocates.length }, { value: 'lists', label: 'Diffusion lists', count: s.strategy.lists.length }, { value: 'leaderboard', label: 'Leaderboard' }, { value: 'kits', label: 'Kits', count: s.strategy.kits.length }]} />
      <Routes>
        <Route path="lists" element={<Lists />} />
        <Route path="leaderboard" element={<Board />} />
        <Route path="kits" element={<KitList />} />
        <Route path="*" element={<Table />} />
      </Routes>
    </div>
  )
}

/** The area's head (matrix §15): one title with its count, the four numbers named on one line, Sage's read behind a popover, Invite. */
function AdvSummary() {
  const { s, d } = useStore()
  const [emails, setEmails] = useState('')
  const [inviting, setInviting] = useState(false)
  const xs = s.strategy.advocates
  const confirmed = xs.filter(a => a.invite === 'confirmed')
  const sharing = confirmed.filter(a => a.stats.shared > 0).length
  const visits = xs.reduce((n, a) => n + a.stats.visits, 0)
  const pending = xs.length - confirmed.length
  const n = parseEmails(emails).length
  return (
    <section aria-labelledby="adv-head">
      <SectionHead id="adv-head" title="Advocates" count={xs.length} action={
        <Pop open={inviting} onOpenChange={setInviting} trigger={<Btn size="sm" variant="primary" className="blue"><Plus size={14} />Invite advocates</Btn>}>
          <form className="stack" onSubmit={e => { e.preventDefault(); d({ type: 'strategy/adv/inviteEmails', text: emails }); setEmails(''); setInviting(false) }}>
            <Field id="adv-emails" label="Emails, one per line or separated by commas" hint={n ? `${n} to invite. @fernway.co addresses are internal.` : 'Each gets an invitation email from Fernway.'}>
              <textarea id="adv-emails" className="textarea" rows={4} autoFocus value={emails} onChange={e => setEmails(e.target.value)} placeholder="lea@fernway.co, tom.r@gmail.com" />
            </Field>
            <span className="row"><span className="spacer" /><Btn size="sm" variant="primary" className="blue" type="submit" disabled={!n}>Invite {n || ''}</Btn></span>
          </form>
        </Pop>} />
      <Meta className="adv-meta" items={[
        `${xs.filter(a => a.type === 'internal').length} internal`,
        `${pending} pending invitation${pending === 1 ? '' : 's'}`,
        `${confirmed.length ? Math.round((sharing / confirmed.length) * 100) : 0}% of confirmed shared at least once`,
        `${fmt(visits)} visits from shares`,
        <InfoPop key="sage" label="Sage’s read"><span className="row tight"><Mark agent="sage" />{sharing} of {confirmed.length} confirmed advocates shared at least once. I file each new one in the lists of their team.</span></InfoPop>,
      ]} />
    </section>
  )
}

/** Sage's list, invite and resend cards the Strategy pile above doesn't carry (news, looks at Suggest): never one decision twice. */
function SageNews() {
  const { s } = useStore()
  const inPile = new Set(strategyNeeds(s).cards.map(h => h.id))
  const cards = s.handoffs.filter(h => (h.action === 'sage-lists' || h.action === 'sage-invite' || h.action === 'sage-resend') && !h.lane && !inPile.has(h.id))
  if (!cards.length) return null
  return (
    <section aria-labelledby="adv-news">
      <SectionHead id="adv-news" title="From Sage" count={cards.length} />
      <section className="card sl-list"><ul className="rows">
        {cards.map(h => <DecisionRow key={h.id} lead={<Mark agent="sage" />} title={h.title} line={<span className="sl-gist">{h.adv?.candidates ? h.context : h.why}</span>} acts={<CardActs h={h} />} />)}
      </ul></section>
    </section>
  )
}

/* ---------- Members table ---------- */
type Show = 'all' | 'internal' | 'external' | 'pending'
type SortKey = 'name' | 'lastContacted' | 'share' | 'visits' | 'shares'
const sortVal = (a: Advocate, k: SortKey) => (k === 'name' ? a.name : k === 'lastContacted' ? a.lastContacted ?? 0 : k === 'share' ? participation(a) : k === 'visits' ? a.stats.visits : a.stats.shares)

function Table() {
  const { s, d } = useStore()
  const now = useNow()
  const [params] = useSearchParams()
  const [show, setShow] = useState<Show>(params.get('show') === 'pending' ? 'pending' : 'all')
  const [list, setList] = useState<string>('all')
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'name', dir: 1 })
  const [open, setOpen] = useState<string | null>(null)
  const all = s.strategy.advocates
  const inList = s.strategy.lists.find(l => l.id === list)
  const match = (a: Advocate, v: Show) => v === 'all' || (v === 'pending' ? a.invite === 'pending' : a.type === v)
  const base = inList ? all.filter(a => inList.members.includes(a.id)) : all
  const rows = useMemo(() => base.filter(a => match(a, show)).sort((a, b) => { const x = sortVal(a, sort.key), y = sortVal(b, sort.key); return (x > y ? 1 : x < y ? -1 : 0) * sort.dir }), [base, show, sort])
  const ids = useMemo(() => rows.map(a => a.id), [rows])
  const sel = useSelection(ids, `${show}:${list}`)
  const picked = [...sel.selected]
  const counts = (['all', 'internal', 'external', 'pending'] as Show[]).map(v => ({ value: v, count: base.filter(a => match(a, v)).length }))
  const LABEL: Record<Show, string> = { all: 'All', internal: 'Internal', external: 'External', pending: 'Pending invitation' }
  const head = (key: SortKey, label: string, cls = '') => (
    <th className={cls} aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button onClick={() => setSort(x => ({ key, dir: x.key === key ? (-x.dir as 1 | -1) : key === 'name' ? 1 : -1 }))}>{label}{sort.key === key && (sort.dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}</button>
    </th>
  )
  // Delete leaves the dock's Undo (10 min, then the journal): no confirm (matrix §7).
  const actions: BulkAction[] = [
    { label: 'Add to list', primary: true, blue: true, items: s.strategy.lists.map(l => ({ label: l.name, onSelect: () => { d({ type: 'strategy/adv/addTo', ids: picked, list: l.id }); sel.clear() } })) },
    ...(inList ? [{ label: `Remove from ${inList.name}`, onRun: () => { d({ type: 'strategy/adv/removeFrom', ids: picked, list: inList.id }); sel.clear() } }] : []),
    { label: 'Move to', items: (['internal', 'external'] as AdvocateType[]).map(k => ({ label: k === 'internal' ? 'Internal' : 'External', onSelect: () => { d({ type: 'strategy/adv/edit', ids: picked, kind: k }); sel.clear() } })) },
    { label: 'Language', items: LOCALES.map(l => ({ label: LOCALE_LABEL[l], onSelect: () => { d({ type: 'strategy/adv/edit', ids: picked, locale: l }); sel.clear() } })) },
    ...(all.some(a => picked.includes(a.id) && a.invite === 'pending') ? [{ label: 'Resend invitation', onRun: () => { d({ type: 'strategy/adv/resend', ids: picked }); sel.clear() } }] : []),
    { label: 'Delete', danger: true, icon: <Trash2 size={14} />, onRun: () => { d({ type: 'strategy/adv/delete', ids: picked }); sel.clear() } },
  ]
  return (
    <section className="stack" aria-label="Members">
      <div className="sl-bar adv-bar">
        <Filters label="Show" value={show} onChange={setShow} items={counts.filter(c => c.value === 'all' || c.count).map(c => ({ value: c.value, label: LABEL[c.value], count: c.count }))} />
        <Select label="Diffusion list" align="end" value={list} onChange={setList} options={[{ value: 'all', label: 'All lists' }, ...s.strategy.lists.map(l => ({ value: l.id, label: l.name, hint: l.members.length }))]} />
      </div>
      {!rows.length ? <Empty title="No advocate here" body="Clear the filters to see everyone." /> : (
        <div className="card table-wrap">
          <table className="table adv-table">
            <thead><tr>
              <th className="w-40"><SelectAll sel={sel} label="Select every advocate in the list" /></th>
              {head('name', 'Name')}<th>Type</th><th className="adv-col-lists">Lists</th><th className="adv-col-lang">Language</th>{head('lastContacted', 'Last contacted', 'adv-col-last')}
              {head('share', 'Participation', 'r')}{head('shares', 'Shares', 'r adv-col-n')}{head('visits', 'Visits', 'r adv-col-n')}
            </tr></thead>
            <tbody>
              {rows.map(a => (
                <tr key={a.id} className={sel.has(a.id) ? 'adv-picked' : ''} onClick={e => (e.shiftKey ? sel.toggle(a.id, true) : setOpen(a.id))}>
                  <td onClick={e => e.stopPropagation()}><SelectBox checked={sel.has(a.id)} visible onToggle={sh => sel.toggle(a.id, sh)} label={`Select ${a.name}`} /></td>
                  <td><span className="adv-who"><SocialAvatar name={a.name} size={24} /><span><button type="button" className="adv-name" onClick={e => { e.stopPropagation(); setOpen(a.id) }}>{a.name}</button><span className="t-sm muted ellipsis">{a.email}</span></span></span></td>
                  <td><span className="nowrap">{kind(a)}</span>{a.invite === 'pending' && <> <Pill tone="caution">Pending</Pill>{a.resentAt && a.resentAt > 0 ? <span className="t-sm muted nowrap"> resent {ago(a.resentAt, now)}</span> : null}</>}</td>
                  <td className="adv-col-lists t-sm">{s.strategy.lists.filter(l => l.members.includes(a.id)).map(l => l.name).join(', ') || <span className="muted">None</span>}</td>
                  <td className="adv-col-lang">{LOCALE_LABEL[a.locale]}</td>
                  <td className="adv-col-last nowrap">{a.lastContacted ? ago(a.lastContacted, now) : <span className="muted">Never</span>}</td>
                  <td className="r num">{a.stats.received ? `${participation(a)}%` : '–'}</td>
                  <td className="r num adv-col-n">{fmt(a.stats.shares)}</td>
                  <td className="r num adv-col-n">{fmt(a.stats.visits)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <BulkBar count={sel.count} noun="selected" actions={actions} onClear={sel.clear} />
      {open && <AdvocateSheet id={open} onClose={() => setOpen(null)} nav={navOf(ids, open, setOpen)} />}
    </section>
  )
}

/** One advocate: identity, details Sam can change (each one a control, saved as it changes), their results (matrix §16). */
function AdvocateSheet({ id, onClose, nav }: { id: string; onClose: () => void; nav: Nav }) {
  const { s, d } = useStore()
  const now = useNow()
  const a = s.strategy.advocates.find(x => x.id === id)
  const [email, setEmail] = useState(a?.email ?? '')
  const [shownFor, setShownFor] = useState(id)
  if (shownFor !== id) { setShownFor(id); setEmail(a?.email ?? '') }
  if (!a) return null
  const lists = s.strategy.lists
  const mine = lists.filter(l => l.members.includes(a.id)).map(l => l.id)
  const board = leaderboard(s.strategy.advocates)
  const rank = board.findIndex(x => x.id === a.id) + 1
  const setLists = (next: string[]) => {
    const add = next.find(x => !mine.includes(x))
    const out = mine.find(x => !next.includes(x))
    if (add) d({ type: 'strategy/adv/addTo', ids: [a.id], list: add })
    if (out) d({ type: 'strategy/adv/removeFrom', ids: [a.id], list: out })
  }
  return (
    <Sheet open onOpenChange={o => !o && onClose()} title={a.name} nav={nav} head={<SocialAvatar name={a.name} size={40} />}
      meta={[kind(a), TEAM_LABEL[a.team]]} status={a.invite === 'pending' ? <Pill tone="caution">Pending invitation</Pill> : undefined}>
      <div className="obj-panel">
        <Props rows={[
          { label: 'Email', value: <form className="row tight adv-email" onSubmit={e => { e.preventDefault(); if (email.trim() && email !== a.email) d({ type: 'strategy/adv/edit', ids: [a.id], email }) }}>
            <input className="input" type="email" aria-label="Email" value={email} onChange={e => setEmail(e.target.value)} />{email !== a.email && <Btn size="sm" type="submit">Save</Btn>}</form> },
          { label: 'Type', value: <Select label="Type" value={a.type} onChange={k => d({ type: 'strategy/adv/edit', ids: [a.id], kind: k })} options={[{ value: 'internal', label: 'Internal' }, { value: 'external', label: 'External' }]} /> },
          { label: 'Language', value: <Select label="Language" value={a.locale} onChange={l => d({ type: 'strategy/adv/edit', ids: [a.id], locale: l })} options={LOCALES.map(l => ({ value: l, label: LOCALE_LABEL[l] }))} /> },
          { label: 'Lists', value: lists.length ? <Toggles label="Diffusion lists" values={mine} onChange={setLists} items={lists.map(l => ({ value: l.id, label: l.name }))} /> : undefined, empty: 'No list yet' },
          { label: 'Origin', value: a.origin },
          { label: 'Invited', value: date(a.invitedAt) },
          { label: 'Last contacted', value: a.lastContacted ? ago(a.lastContacted, now) : 'Never' },
        ]} />
        <Section title="Results">
          {a.stats.received ? (
            <div className="stack adv-results">
              <Metrics items={[
                { label: 'Participation', value: `${participation(a)}%`, note: `Shared ${a.stats.shared} of ${a.stats.received} campaign${a.stats.received > 1 ? 's' : ''} received` },
                ...(rank > 0 ? [{ label: 'Leaderboard', value: `#${rank}`, note: `of ${board.length}` }] : []),
              ]} />
              <Meter value={participation(a)} label={`Participation: ${participation(a)}%`} />
              <Metrics items={[
                { label: 'Shares', value: fmt(a.stats.shares) },
                { label: 'Visits', value: fmt(a.stats.visits) },
                { label: 'Likes', value: fmt(a.stats.likes) },
                { label: 'Comments', value: fmt(a.stats.comments) },
              ]} />
            </div>
          ) : <Empty inline title={a.invite === 'pending' ? 'Results start once they accept the invitation and receive a campaign.' : 'No campaign sent to them yet.'} body={a.invite === 'pending' ? undefined : 'Their shares, visits and likes will show here.'} />}
        </Section>
      </div>
    </Sheet>
  )
}

/* ---------- Diffusion lists: the lists, then the open one's members ---------- */
function Lists() {
  const { s, d } = useStore()
  const [cur, setCur] = useState(s.strategy.lists[0]?.id)
  const l = s.strategy.lists.find(x => x.id === cur) ?? s.strategy.lists[0]
  const [name, setName] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const taken = s.strategy.lists.some(x => x.name.toLowerCase() === name.trim().toLowerCase())
  const add = () => { if (!name.trim() || taken) return; d({ type: 'strategy/adv/listAdd', name }); setName(''); setAddOpen(false) }
  return (
    <div className="adv-lists">
      <section className="card sl-list" aria-label="Diffusion lists">
        <ul className="rows">
          {s.strategy.lists.map(x => (
            <li key={x.id}><button type="button" className={`adv-list-btn ${x.id === l?.id ? 'current' : ''}`} aria-current={x.id === l?.id} onClick={() => setCur(x.id)}>
              <b>{x.name}</b><Meta items={[`${x.members.length} advocates`, x.teams.length > 0 && 'kept by Sage']} />
            </button></li>
          ))}
        </ul>
        <div className="adv-list-foot">
          <Pop open={addOpen} onOpenChange={setAddOpen} align="start" trigger={<Btn size="sm" variant="ghost"><Plus size={14} />New list</Btn>}>
            <form className="stack" onSubmit={e => { e.preventDefault(); add() }}>
              <Field id="adv-new-list" label="List name" error={taken ? 'A list already has this name.' : undefined}>
                <input id="adv-new-list" className="input" autoFocus value={name} aria-invalid={taken || undefined} onChange={e => setName(e.target.value)} />
              </Field>
              <span className="row"><span className="spacer" /><Btn size="sm" variant="primary" className="blue" type="submit" disabled={!name.trim() || taken}>Create list</Btn></span>
            </form>
          </Pop>
        </div>
      </section>
      {l ? <ListDetail l={l} /> : <Empty title="No list yet" body="Create one to send campaigns to a group." />}
    </div>
  )
}

function ListDetail({ l }: { l: DList }) {
  const { s, d } = useStore()
  const [rename, setRename] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const members = s.strategy.advocates.filter(a => l.members.includes(a.id))
  const teams = l.teams.map(t => TEAM_LABEL[t].toLowerCase())
  return (
    <section className="stack" aria-label={l.name}>
      <div>
        <SectionHead title={l.name} count={members.length} action={<>
          <Pop open={rename !== null} onOpenChange={o => setRename(o ? l.name : null)} trigger={<Btn size="sm" variant="ghost">Rename</Btn>}>
            <form className="stack" onSubmit={e => { e.preventDefault(); d({ type: 'strategy/adv/listRename', list: l.id, name: rename ?? '' }); setRename(null) }}>
              <Field id="adv-rename" label="List name"><input id="adv-rename" className="input" autoFocus value={rename ?? ''} onChange={e => setRename(e.target.value)} /></Field>
              <span className="row"><span className="spacer" /><Btn size="sm" variant="primary" className="blue" type="submit" disabled={!rename?.trim()}>Rename</Btn></span>
            </form>
          </Pop>
          {/* The advocates stay; only the list goes. Undo is in the dock (matrix §7). */}
          <Btn size="sm" variant="ghost" onClick={() => d({ type: 'strategy/adv/listDelete', list: l.id })}><Trash2 size={14} />Delete</Btn>
        </>} />
        {l.desc && <p className="muted">{l.desc}</p>}
        {l.teams.length > 0 && <p className="t-sm row tight"><Mark agent="sage" />Sage adds confirmed advocates from {teams.join(', ')}. People you take out stay out.</p>}
      </div>
      {members.length ? (
        <section className="card sl-list"><ul className="rows">
          {members.map(a => (
            <DecisionRow key={a.id} lead={<SocialAvatar name={a.name} size={24} />}
              title={<button type="button" className="link-title" onClick={() => setOpen(a.id)}>{a.name}</button>}
              line={<><span>{kind(a)}</span><span>{LOCALE_LABEL[a.locale]}</span>{a.invite === 'pending' && <span>invitation pending</span>}</>}
              acts={<Btn size="sm" variant="ghost" onClick={() => d({ type: 'strategy/adv/removeFrom', ids: [a.id], list: l.id })}>Remove</Btn>} />
          ))}
        </ul></section>
      ) : <Empty inline title="Nobody in this list yet." body="Add advocates from the Members tab." />}
      {open && <AdvocateSheet id={open} onClose={() => setOpen(null)} nav={navOf(members.map(a => a.id), open, setOpen)} />}
    </section>
  )
}

/* ---------- Leaderboard: ranked by share of campaigns shared, as Agorapulse does (no points) ---------- */
function Board() {
  const { s } = useStore()
  const top = leaderboard(s.strategy.advocates)
  const [open, setOpen] = useState<string | null>(null)
  if (!top.length) return <Empty title="No campaign sent yet" body="The leaderboard fills once advocates receive a campaign." />
  return (
    <div className="card table-wrap">
      <table className="table adv-table adv-board" aria-label="Leaderboard">
        <thead><tr><th className="w-40 r">#</th><th>Advocate</th><th>Campaigns shared</th><th className="r">Shares</th><th className="r adv-col-n">Visits</th></tr></thead>
        <tbody>
          {top.map((a, i) => (
            <tr key={a.id} onClick={() => setOpen(a.id)}>
              <td className="r num adv-rank">{i + 1}</td>
              <td><span className="adv-who"><SocialAvatar name={a.name} size={24} /><span><button type="button" className="adv-name" onClick={e => { e.stopPropagation(); setOpen(a.id) }}>{a.name}</button><Meta items={[kind(a), TEAM_LABEL[a.team]]} /></span></span></td>
              <td><span className="adv-part"><Meter value={participation(a)} label={`${a.name}: ${participation(a)}% of campaigns shared`} /><b className="num">{participation(a)}%</b></span></td>
              <td className="r num">{fmt(a.stats.shares)}</td>
              <td className="r num adv-col-n">{fmt(a.stats.visits)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {open && <AdvocateSheet id={open} onClose={() => setOpen(null)} nav={navOf(top.map(a => a.id), open, setOpen)} />}
    </div>
  )
}
