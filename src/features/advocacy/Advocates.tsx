// Strategy › Advocates: the people who share Fernway's posts (Agorapulse's Advocacy › Advocates), kept by Sage.
import { useMemo, useState } from 'react'
import { Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2, X } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import { ago } from '../../app/time'
import { LOCALE_LABEL, TEAM_LABEL, leaderboard, participation, type Advocate, type AdvocateType, type DList, type Locale } from '../../data/advocacy'
import { Btn, Empty, Filters, Mark, Menu, Modal, Pill, Pop, Sheet, Tabs } from '../../ui'
import { SelectAll, SelectBox, BulkBar, useSelection, type BulkAction } from '../../ui/Selection'
import { DecisionRow, CardActs } from '../../ui/Decisions'
import { Metrics, Props, Section } from '../../ui/ObjectPanel'
import { SocialAvatar } from '../../ui/SocialAvatar'
import { parseEmails } from './recruit'
import './advocacy.css'

const LOCALES = Object.keys(LOCALE_LABEL) as Locale[]
const fmt = (n: number) => n.toLocaleString('en-GB')
const date = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

export default function Advocates() {
  const loc = useLocation()
  const nav = useNavigate()
  const { s } = useStore()
  const view = loc.pathname.split('/')[3] ?? ''
  const tab = view === 'lists' ? 'lists' : view === 'leaderboard' ? 'leaderboard' : 'advocates'
  return (
    <div className="stack lg">
      <AdvOverview />
      <ListNeeds />
      <Tabs value={tab} onChange={v => nav(v === 'advocates' ? '/strategy/advocates' : `/strategy/advocates/${v}`)}
        items={[{ value: 'advocates', label: 'Advocates', count: s.strategy.advocates.length }, { value: 'lists', label: 'Diffusion lists', count: s.strategy.lists.length }, { value: 'leaderboard', label: 'Leaderboard' }]} />
      <Routes>
        <Route path="lists" element={<Lists />} />
        <Route path="leaderboard" element={<Board />} />
        <Route path="*" element={<Table />} />
      </Routes>
    </div>
  )
}

/** The band: four named numbers and Sage's read (matrix §15). */
function AdvOverview() {
  const { s } = useStore()
  const xs = s.strategy.advocates
  const confirmed = xs.filter(a => a.invite === 'confirmed')
  const sharing = confirmed.filter(a => a.stats.shared > 0).length
  const visits = xs.reduce((n, a) => n + a.stats.visits, 0)
  const pending = xs.length - confirmed.length
  return (
    <section className="card ov" aria-label="Advocates overview">
      <p className="ov-read"><Mark agent="sage" /><span>{sharing} of {confirmed.length} confirmed advocates shared at least once. I file each new one in the lists of their team.</span></p>
      <dl className="ov-kpis">
        <div className="ov-kpi"><dt>Advocates</dt><dd><b className="num">{xs.length}</b><span className="t-sm">{xs.filter(a => a.type === 'internal').length} internal</span></dd></div>
        <div className="ov-kpi"><dt>Pending invitations</dt><dd><b className="num">{pending}</b></dd></div>
        <div className="ov-kpi"><dt>Shared at least once</dt><dd><b className="num">{confirmed.length ? Math.round((sharing / confirmed.length) * 100) : 0}%</b><span className="t-sm">of confirmed</span></dd></div>
        <div className="ov-kpi"><dt>Visits from shares</dt><dd><b className="num">{fmt(visits)}</b><span className="t-sm">all campaigns</span></dd></div>
      </dl>
    </section>
  )
}

/** Sage's list cards at Draft / Suggest: decided here as on the Desk. */
function ListNeeds() {
  const { s } = useStore()
  const cards = s.handoffs.filter(h => (h.action === 'sage-lists' || h.action === 'sage-invite' || h.action === 'sage-resend') && !h.lane)
  if (!cards.length) return null
  return (
    <section className="stack" aria-labelledby="adv-needs">
      <h2 id="adv-needs" className="section-title flush">Needs you <span className="faint num">{cards.length}</span></h2>
      <section className="card sl-list"><ul className="rows">
        {cards.map(h => <DecisionRow key={h.id} lead={<Mark agent="sage" />} title={h.title} line={h.adv?.candidates ? h.context : h.why} acts={<CardActs h={h} />} />)}
      </ul></section>
    </section>
  )
}

/* ---------- Advocates table ---------- */
type Show = 'all' | 'internal' | 'external' | 'pending'
type SortKey = 'name' | 'lastContacted' | 'share' | 'visits' | 'shares'
const sortVal = (a: Advocate, k: SortKey) => (k === 'name' ? a.name : k === 'lastContacted' ? a.lastContacted ?? 0 : k === 'share' ? participation(a) : k === 'visits' ? a.stats.visits : a.stats.shares)

function Table() {
  const { s, d } = useStore()
  const now = useNow()
  const [params] = useSearchParams()
  const [show, setShow] = useState<Show>(params.get('show') === 'pending' ? 'pending' : 'all')
  const [emails, setEmails] = useState('')
  const [inviting, setInviting] = useState(false)
  const [list, setList] = useState<string | null>(null)
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'name', dir: 1 })
  const [open, setOpen] = useState<string | null>(null)
  const [del, setDel] = useState(false)
  const all = s.strategy.advocates
  const inList = list ? s.strategy.lists.find(l => l.id === list) : undefined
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
  const actions: BulkAction[] = [
    { label: 'Add to list', primary: true, blue: true, items: s.strategy.lists.map(l => ({ label: l.name, onSelect: () => { d({ type: 'strategy/adv/addTo', ids: picked, list: l.id }); sel.clear() } })) },
    ...(inList ? [{ label: `Remove from ${inList.name}`, onRun: () => { d({ type: 'strategy/adv/removeFrom', ids: picked, list: inList.id }); sel.clear() } }] : []),
    { label: 'Move to', items: (['internal', 'external'] as AdvocateType[]).map(k => ({ label: k === 'internal' ? 'Internal' : 'External', onSelect: () => { d({ type: 'strategy/adv/edit', ids: picked, kind: k }); sel.clear() } })) },
    { label: 'Language', items: LOCALES.map(l => ({ label: LOCALE_LABEL[l], onSelect: () => { d({ type: 'strategy/adv/edit', ids: picked, locale: l }); sel.clear() } })) },
    ...(all.some(a => picked.includes(a.id) && a.invite === 'pending') ? [{ label: 'Resend invitation', onRun: () => { d({ type: 'strategy/adv/resend', ids: picked }); sel.clear() } }] : []),
    { label: 'Delete', danger: true, icon: <Trash2 size={14} />, onRun: () => setDel(true) },
  ]
  const idx = open ? ids.indexOf(open) : -1
  return (
    <section className="stack" aria-label="Advocates">
      <div className="row between wrap">
        <Filters label="Show" value={show} onChange={setShow} items={counts.filter(c => c.value === 'all' || c.count).map(c => ({ value: c.value, label: LABEL[c.value], count: c.count }))} />
        <span className="row tight">
        <Pop open={inviting} onOpenChange={setInviting} trigger={<Btn size="sm" variant="ghost"><Plus size={14} />Invite advocates</Btn>}>
          <form className="stack" onSubmit={e => { e.preventDefault(); d({ type: 'strategy/adv/inviteEmails', text: emails }); setEmails(''); setInviting(false) }}>
            <label className="stack tight"><span className="t-sm">Emails, one per line or separated by commas</span>
              <textarea className="textarea" rows={4} autoFocus value={emails} onChange={e => setEmails(e.target.value)} placeholder="lea@fernway.co, tom.r@gmail.com" /></label>
            <p className="t-sm muted">{parseEmails(emails).length ? `${parseEmails(emails).length} to invite. @fernway.co addresses are internal.` : 'Each gets an invitation email from Fernway.'}</p>
            <span className="row"><span className="spacer" /><Btn size="sm" variant="primary" className="blue" type="submit" disabled={!parseEmails(emails).length}>Invite {parseEmails(emails).length || ''}</Btn></span>
          </form>
        </Pop>
        <Menu trigger={<Btn variant="ghost" size="sm">{inList?.name ?? 'All lists'} ▾</Btn>} items={[{ label: 'All lists', onSelect: () => setList(null) }, 'sep', ...s.strategy.lists.map(l => ({ label: l.name, onSelect: () => setList(l.id) }))]} />
        </span>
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
                  <td><span className="adv-who"><SocialAvatar name={a.name} size={24} /><span><b>{a.name}</b><span className="t-sm muted ellipsis">{a.email}</span></span></span></td>
                  <td><span className="nowrap">{a.type === 'internal' ? 'Internal' : 'External'}</span>{a.invite === 'pending' && <> <Pill tone="caution">Pending</Pill>{a.resentAt && a.resentAt > 0 ? <span className="t-sm muted nowrap"> resent {ago(a.resentAt, now)}</span> : null}</>}</td>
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
      <Modal open={del} onOpenChange={setDel} title={`Delete ${sel.count} advocate${sel.count > 1 ? 's' : ''}?`}
        footer={<><span className="spacer" /><Btn variant="ghost" onClick={() => setDel(false)}>Keep them</Btn><Btn variant="danger" onClick={() => { d({ type: 'strategy/adv/delete', ids: picked }); sel.clear(); setDel(false) }}>Delete</Btn></>}>
        <p className="muted">They leave every list and get no more campaigns. You can undo for 10 minutes.</p>
      </Modal>
      {open && <AdvocateSheet id={open} onClose={() => setOpen(null)} nav={{ prev: idx > 0 ? () => setOpen(ids[idx - 1]) : undefined, next: idx >= 0 && idx < ids.length - 1 ? () => setOpen(ids[idx + 1]) : undefined, noun: 'advocate' }} />}
    </section>
  )
}

/** One advocate: identity, details Sam can change, their results (matrix §16). */
function AdvocateSheet({ id, onClose, nav }: { id: string; onClose: () => void; nav: { prev?: () => void; next?: () => void; noun: string } }) {
  const { s, d } = useStore()
  const now = useNow()
  const a = s.strategy.advocates.find(x => x.id === id)
  const [email, setEmail] = useState(a?.email ?? '')
  if (!a) return null
  const mineLists = s.strategy.lists.filter(l => l.members.includes(a.id))
  const others = s.strategy.lists.filter(l => !l.members.includes(a.id))
  const board = leaderboard(s.strategy.advocates)
  const rank = board.findIndex(x => x.id === a.id) + 1
  const addTo = others.length > 0 && <Menu align="start" trigger={<Btn size="sm" variant="ghost"><Plus size={14} />{mineLists.length ? 'Add' : 'Add to a list'}</Btn>} items={others.map(l => ({ label: l.name, onSelect: () => d({ type: 'strategy/adv/addTo', ids: [a.id], list: l.id }) }))} />
  return (
    <Sheet open onOpenChange={o => !o && onClose()} title={a.name} nav={nav} head={<SocialAvatar name={a.name} size={40} />}
      meta={[a.type === 'internal' ? 'Internal' : 'External', TEAM_LABEL[a.team]]} status={a.invite === 'pending' ? <Pill tone="caution">Pending invitation</Pill> : undefined}>
      <div className="obj-panel">
        <Props rows={[
          { label: 'Email', value: <form className="row tight adv-email" onSubmit={e => { e.preventDefault(); if (email.trim() && email !== a.email) d({ type: 'strategy/adv/edit', ids: [a.id], email }) }}>
            <input className="input" type="email" aria-label="Email" value={email} onChange={e => setEmail(e.target.value)} />{email !== a.email && <Btn size="sm" type="submit">Save</Btn>}</form> },
          { label: 'Type', value: <>{a.type === 'internal' ? 'Internal' : 'External'}<Btn size="sm" variant="ghost" onClick={() => d({ type: 'strategy/adv/edit', ids: [a.id], kind: a.type === 'internal' ? 'external' : 'internal' })}>Move to {a.type === 'internal' ? 'external' : 'internal'}</Btn></> },
          { label: 'Language', value: <Menu align="start" trigger={<Btn size="sm" variant="ghost">{LOCALE_LABEL[a.locale]}<ChevronDown size={12} /></Btn>} items={LOCALES.map(l => ({ label: LOCALE_LABEL[l], onSelect: () => d({ type: 'strategy/adv/edit', ids: [a.id], locale: l }) }))} /> },
          { label: 'Lists', value: mineLists.length ? <span className="adv-chips">{mineLists.map(l => <span key={l.id} className="adv-chip">{l.name}<button type="button" aria-label={`Remove from ${l.name}`} onClick={() => d({ type: 'strategy/adv/removeFrom', ids: [a.id], list: l.id })}><X size={12} /></button></span>)}{addTo}</span> : undefined, empty: addTo },
          { label: 'Origin', value: a.origin },
          { label: 'Invited', value: date(a.invitedAt) },
          { label: 'Last contacted', value: a.lastContacted ? ago(a.lastContacted, now) : 'Never' },
        ]} />
        <Section title="Results">
          {a.stats.received ? (
            <div className="adv-score">
              <div className="adv-score-head">
                <div className="adv-score-main">
                  <span className="t-sm">Participation</span>
                  <b className="num">{participation(a)}%</b>
                  <span className="t-sm">Shared {a.stats.shared} of {a.stats.received} campaign{a.stats.received > 1 ? 's' : ''} received</span>
                </div>
                {rank > 0 && <span className="adv-score-rank"><span className="t-sm">Leaderboard</span><b className="num">#{rank}</b><span className="t-sm">of {board.length}</span></span>}
              </div>
              <span className="kit-bar" role="img" aria-label={`Participation: ${participation(a)}%`}><i style={{ width: `${participation(a)}%` }} /></span>
              <Metrics items={[
                { label: 'Shares', value: fmt(a.stats.shares) },
                { label: 'Visits', value: fmt(a.stats.visits) },
                { label: 'Likes', value: fmt(a.stats.likes) },
                { label: 'Comments', value: fmt(a.stats.comments) },
              ]} />
            </div>
          ) : <p className="muted t-sm">{a.invite === 'pending' ? 'Results start once they accept the invitation and receive a campaign.' : 'No campaign sent to them yet. Their shares, visits and likes will show here.'}</p>}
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
  const add = () => { if (!name.trim()) return; d({ type: 'strategy/adv/listAdd', name }); setName(''); setAddOpen(false) }
  return (
    <div className="adv-lists">
      <section className="card sl-list" aria-label="Diffusion lists">
        <ul className="rows">
          {s.strategy.lists.map(x => (
            <li key={x.id}><button type="button" className={`adv-list-btn ${x.id === l?.id ? 'current' : ''}`} aria-current={x.id === l?.id} onClick={() => setCur(x.id)}>
              <b>{x.name}</b><span className="t-sm muted">{x.members.length} advocates{x.teams.length ? ' · kept by Sage' : ''}</span>
            </button></li>
          ))}
        </ul>
        <div className="sl-foot">
          <Pop open={addOpen} onOpenChange={setAddOpen} align="start" trigger={<Btn size="sm" variant="ghost"><Plus size={14} />New list</Btn>}>
            <form className="stack" onSubmit={e => { e.preventDefault(); add() }}>
              <label className="stack tight"><span className="t-sm">List name</span><input className="input" autoFocus value={name} onChange={e => setName(e.target.value)} /></label>
              {s.strategy.lists.some(x => x.name.toLowerCase() === name.trim().toLowerCase()) && <p className="t-sm danger-ink">A list already has this name.</p>}
              <span className="row"><span className="spacer" /><Btn size="sm" variant="primary" className="blue" type="submit" disabled={!name.trim()}>Create list</Btn></span>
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
  const [del, setDel] = useState(false)
  const members = s.strategy.advocates.filter(a => l.members.includes(a.id))
  const teams = l.teams.map(t => TEAM_LABEL[t].toLowerCase())
  return (
    <section className="card pad stack" aria-label={l.name}>
      <div className="row between wrap">
        <div className="stack tight">
          <h2 className="section-title flush">{l.name} <span className="faint num">{members.length}</span></h2>
          {l.desc && <p className="muted">{l.desc}</p>}
          {l.teams.length > 0 && <p className="t-sm row tight"><Mark agent="sage" />Sage adds confirmed advocates from {teams.join(', ')}. People you take out stay out.</p>}
        </div>
        <span className="row tight">
          <Pop open={rename !== null} onOpenChange={o => setRename(o ? l.name : null)} trigger={<Btn size="sm" variant="ghost">Rename</Btn>}>
            <form className="stack" onSubmit={e => { e.preventDefault(); d({ type: 'strategy/adv/listRename', list: l.id, name: rename ?? '' }); setRename(null) }}>
              <label className="stack tight"><span className="t-sm">List name</span><input className="input" autoFocus value={rename ?? ''} onChange={e => setRename(e.target.value)} /></label>
              <span className="row"><span className="spacer" /><Btn size="sm" variant="primary" className="blue" type="submit" disabled={!rename?.trim()}>Rename</Btn></span>
            </form>
          </Pop>
          <Btn size="sm" variant="ghost" onClick={() => setDel(true)}><Trash2 size={14} />Delete</Btn>
        </span>
      </div>
      {members.length ? (
        <ul className="rows adv-members">
          {members.map(a => (
            <li key={a.id} className="row between">
              <span className="adv-who"><SocialAvatar name={a.name} size={24} /><span><b>{a.name}</b><span className="t-sm muted">{a.type === 'internal' ? 'Internal' : 'External'} · {LOCALE_LABEL[a.locale]}{a.invite === 'pending' ? ' · invitation pending' : ''}</span></span></span>
              <Btn size="sm" variant="ghost" onClick={() => d({ type: 'strategy/adv/removeFrom', ids: [a.id], list: l.id })}>Remove</Btn>
            </li>
          ))}
        </ul>
      ) : <p className="muted">Nobody in this list yet. Add advocates from the Advocates tab.</p>}
      <Modal open={del} onOpenChange={setDel} title={`Delete ${l.name}?`}
        footer={<><span className="spacer" /><Btn variant="ghost" onClick={() => setDel(false)}>Keep it</Btn><Btn variant="danger" onClick={() => { d({ type: 'strategy/adv/listDelete', list: l.id }); setDel(false) }}>Delete list</Btn></>}>
        <p className="muted">The advocates stay; only the list goes. You can undo for 10 minutes.</p>
      </Modal>
    </section>
  )
}

/* ---------- Leaderboard: ranked by share of campaigns shared, as Agorapulse does (no points) ---------- */
function Board() {
  const { s } = useStore()
  const top = leaderboard(s.strategy.advocates)
  if (!top.length) return <Empty title="No campaign sent yet" body="The leaderboard fills once advocates receive a campaign." />
  return (
    <section className="card sl-list" aria-label="Leaderboard">
      <ol className="rows adv-board">
        {top.map((a, i) => (
          <li key={a.id}>
            <span className="num adv-rank">{i + 1}</span>
            <span className="adv-who"><SocialAvatar name={a.name} size={24} /><span><b>{a.name}</b><span className="t-sm muted">{a.type === 'internal' ? 'Internal' : 'External'} · {TEAM_LABEL[a.team]}</span></span></span>
            <span className="adv-board-n"><b className="num">{participation(a)}%</b><span className="t-sm muted">campaigns shared</span></span>
            <span className="adv-board-n"><b className="num">{fmt(a.stats.shares)}</b><span className="t-sm muted">shares</span></span>
            <span className="adv-board-n"><b className="num">{fmt(a.stats.visits)}</b><span className="t-sm muted">visits</span></span>
          </li>
        ))}
      </ol>
    </section>
  )
}
