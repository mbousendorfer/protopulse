// Advocacy campaigns (kits): the list (Strategy › Campaigns and Advocates › Kits) and the campaign page.
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Megaphone, Send } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import { ago } from '../../app/time'
import type { Kit } from '../../data/advocacy'
import { Btn, BtnLink, Empty, Field, Filters, Mark, Meta, Meter, Metrics, MoreMenu, Net, Pill, Pop, SectionHead, Suggests, Tabs } from '../../ui'
import { InfoPop, MoreInfo } from '../../ui/More'
import { SelectAll, SelectBox, BulkBar, useSelection } from '../../ui/Selection'
import { SocialAvatar } from '../../ui/SocialAvatar'
import { inactive, kitStats, toRemind } from './stats'
import { audienceOf, listNames } from './campaigns'
import './advocacy.css'

const date = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const STATUS: Record<Kit['status'], { label: string; tone?: 'ok' | 'caution' }> = { draft: { label: 'Draft', tone: 'caution' }, active: { label: 'Active', tone: 'ok' }, archived: { label: 'Archived' } }
const minutesLeft = (k: Kit, t: number) => Math.max(1, Math.ceil(((k.sendAt ?? t) - t) / 60_000))

/** Strategy › Campaigns: the advocacy campaigns, by status (Agorapulse's Active / Draft / Archived). */
export function KitList() {
  const { s, d } = useStore()
  const now = useNow()
  const kits = s.strategy.kits
  // Follows what exists until Sam picks a filter.
  const [picked, setShow] = useState<Kit['status'] | null>(null)
  const show = picked ?? (kits.some(k => k.status === 'active') ? 'active' : kits.some(k => k.status === 'draft') ? 'draft' : 'archived')
  const [about, setAbout] = useState('')
  const [ask, setAsk] = useState(false)
  const rows = kits.filter(k => k.status === show).sort((a, b) => b.start - a.start)
  const items = (['active', 'draft', 'archived'] as Kit['status'][]).map(v => ({ value: v, label: STATUS[v].label, count: kits.filter(k => k.status === v).length }))
  const prepare = () => { if (!about.trim()) return; d({ type: 'strategy/adv/prepare', input: { about } }); setAbout(''); setAsk(false) }
  return (
    <section className="stack" aria-labelledby="st-adv">
      <SectionHead id="st-adv" title="Advocacy campaigns" count={kits.length} action={
        <Pop open={ask} onOpenChange={setAsk} trigger={<Btn size="sm" variant="ghost"><Megaphone size={14} />Ask Sage for one</Btn>}>
          <form className="stack" onSubmit={e => { e.preventDefault(); prepare() }}>
            <Field id="kit-about" label="What should advocates share?">
              <textarea id="kit-about" className="textarea" rows={3} autoFocus value={about} onChange={e => setAbout(e.target.value)} placeholder="Our free repair programme: 1,200 bags fixed in 2025" />
            </Field>
            <span className="row"><span className="spacer" /><Btn size="sm" variant="primary" type="submit" disabled={!about.trim()}>Prepare it</Btn></span>
          </form>
        </Pop>} />
      <Filters label="Status" value={show} onChange={setShow} items={items.filter(i => i.count || i.value === show)} />
      {rows.length ? (
        <section className="card sl-list"><ul className="rows">
          {rows.map(k => {
            const { contacted, shares, visits } = kitStats(k)
            return (
              <li key={k.id}><Link to={`/strategy/advocacy/${k.id}`} className="kit-row">
                <span className="kit-main"><b>{k.name}</b><Meta items={[k.topic, listNames(s, k), `${date(k.start)} – ${date(k.end)}`]} /></span>
                {k.status === 'active' && !k.sent && <Pill tone="caution">Sending in {minutesLeft(k, now)} min</Pill>}
                <Meta className="kit-nums" items={k.sent ? [`${contacted} contacted`, `${shares} shares`, `${visits} visits`] : [`${audienceOf(s, k).to.length} advocates`]} />
              </Link></li>
            )
          })}
        </ul></section>
      ) : <Empty inline title="No advocacy campaign here." body="Ask Sage for one, or wait for the next campaign: Sage prepares a kit when one goes live." />}
    </section>
  )
}

/** One advocacy campaign: what advocates share, who gets it, the email, and the decision while it's a draft. */
export function KitView() {
  const { id, tab = 'overview' } = useParams()
  const { s, d } = useStore()
  const now = useNow()
  const nav = useNavigate()
  const k = s.strategy.kits.find(x => x.id === id)
  if (!k) return <Empty title="This advocacy campaign is gone" body="It may have been deleted. Undo is in the journal for 10 minutes." action={<BtnLink size="sm" to="/strategy">Back to Campaigns</BtnLink>} />
  const a = audienceOf(s, k)
  const linked = k.campaignId ? s.strategy.campaigns.find(c => c.id === k.campaignId) : undefined
  const post = k.postId ? s.publishing.posts.find(p => p.id === k.postId) : undefined
  const people = (ids: string[]) => s.strategy.advocates.filter(x => ids.includes(x.id))
  const to = k.sent ? people(k.recipients.map(r => r.id)) : people(a.to)
  return (
    <div className="stack lg">
      <div className="campaign-head">
        <div>
          <Link to="/strategy" className="link-btn t-sm row tight"><ArrowLeft size={14} />Campaigns</Link>
          <h1 className="row tight">{k.name} <Pill tone={STATUS[k.status].tone}>{STATUS[k.status].label}</Pill></h1>
          <Meta items={[k.topic, `${date(k.start)} – ${date(k.end)}`, linked && <>part of <Link to={`/strategy/campaigns/${linked.id}`}>{linked.name}</Link></>]} />
          <p className="kit-why">{k.status !== 'draft' && <Mark agent="sage" />}<span>{k.why}{k.status === 'draft' ? ' Emails go out 10 minutes after you approve; you can take it back until then.' : ''}</span></p>
        </div>
        {k.status === 'draft' && <span className="row tight">
          {/* Refusing deletes the draft; nothing was sent, so its Undo is in the dock (matrix §7). */}
          <Btn variant="ghost" onClick={() => { d({ type: 'strategy/adv/discard', id: k.id }); nav('/strategy') }}>Reject</Btn>
          <Suggests agent="sage"><Btn variant="primary" disabled={!a.to.length} onClick={() => d({ type: 'strategy/adv/start', id: k.id })}><Send size={14} />Approve and send</Btn></Suggests>
        </span>}
      </div>
      {k.status === 'active' && !k.sent && <p className="row tight"><Pill tone="caution">{minutesLeft(k, now) > 60 ? `Sending ${date(k.sendAt!)}, with the post` : `Sending in ${minutesLeft(k, now)} min`}</Pill><span className="muted">Undo it from the journal until then. Once the emails leave, it can’t be taken back.</span></p>}

      {k.sent && <Tabs value={tab} onChange={v => nav(`/strategy/advocacy/${k.id}${v === 'overview' ? '' : `/${v}`}`)} items={[{ value: 'overview', label: 'Overview' }, { value: 'performance', label: 'Performance' }, { value: 'audience', label: 'Audience', count: kitStats(k).contacted }]} />}
      {k.sent && tab === 'performance' ? <Performance k={k} /> : k.sent && tab === 'audience' ? <Audience k={k} /> : <>
      {k.sent && <section className="card pad" aria-label="Results"><Metrics items={overviewItems(k)} /></section>}
      <div className="grid-2">
        <section className="card pad stack" aria-label="Shared content">
          <SectionHead title="Shared content" action={<MoreInfo label="What advocates get" title="What advocates get">
            <div className="stack">
              <p className="t-sm muted">From Fernway · Subject: {k.name}: share it if you like it</p>
              <p>Hi {to[0]?.name.split(' ')[0] ?? 'there'}, {k.about.replace(/\.$/, '')}. Here is a link and a few lines you can use as they are or in your own words. Nobody is paid to share, and nothing is expected.</p>
              <p className="t-sm muted">Share buttons: {k.copies.map(c => c.network === 'x' ? 'X' : c.network === 'linkedin' ? 'LinkedIn' : 'Facebook').join(', ')} · link {k.url.split('?')[0]}</p>
            </div>
          </MoreInfo>} />
          {post && <div className="well stack tight"><span className="row tight t-sm"><Net n={post.network} /><Mark agent="atlas" />Atlas’s post · {post.status === 'published' ? `published ${date(post.at)}` : `goes out ${date(post.at)}`}</span><span>{post.text}</span></div>}
          <p className="t-sm">Link <span className="mono">{k.url}</span></p>
          <ul className="stack">
            {k.copies.map(c => (
              <li key={c.network} className="well row tight kit-copy"><Net n={c.network} /><span className="kit-copy-text">{c.text}</span><span className="t-sm muted nowrap row tight"><Mark agent={c.by} />{c.by === 'atlas' ? 'Atlas' : 'Sage'}</span></li>
            ))}
          </ul>
        </section>
        <section className="card pad stack" aria-label="Audience">
          <SectionHead title="Audience" count={to.length} action={k.status === 'draft' && <MoreMenu label="Lists" items={s.strategy.lists.map(l => {
            const on = k.lists.includes(l.id)
            return { label: l.name, checked: on, onSelect: () => d({ type: 'strategy/adv/kitLists', id: k.id, lists: on ? k.lists.filter(x => x !== l.id) : [...k.lists, l.id] }) }
          })} />} />
          <Meta items={[listNames(s, k), !k.sent && (a.busy.length > 0 || a.pending.length > 0) && <InfoPop key="out" label={`${a.busy.length + a.pending.length} left out`}>{[a.busy.length && `${people(a.busy).map(x => x.name.split(' ')[0]).join(', ')} (already got one this week, guardrail 1 a week)`, a.pending.length && `${a.pending.length} with a pending invitation`].filter(Boolean).join('; ')}.</InfoPop>]} />
          <p className="t-sm">{to.slice(0, 12).map(x => x.name).join(', ')}{to.length > 12 ? ` and ${to.length - 12} more` : ''}</p>
          {k.sent && <p className="t-sm muted">Sent {ago(k.sent, now)}.</p>}
        </section>
      </div>

      </>}
    </div>
  )
}

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–')
const NETL: Record<string, string> = { linkedin: 'LinkedIn', facebook: 'Facebook', x: 'X' }
/** Agorapulse's Overview: Contacted · Opened · Clicks · Shares · Visits, each named. */
const overviewItems = (k: Kit) => {
  const st = kitStats(k)
  return [
    { label: 'Contacted', value: st.contacted },
    { label: 'Opened', value: st.opened, note: pct(st.opened, st.contacted) },
    { label: 'Clicks', value: st.clicked, note: pct(st.clicked, st.contacted) },
    { label: 'Shares', value: st.shares, note: `by ${st.sharers} advocate${st.sharers === 1 ? '' : 's'}` },
    { label: 'Visits', value: st.visits.toLocaleString('en-GB') },
  ]
}

/** The funnel, the best advocate and the shares per network. */
function Performance({ k }: { k: Kit }) {
  const { s } = useStore()
  const st = kitStats(k)
  const steps = [{ label: 'Contacted', n: st.contacted }, { label: 'Opened', n: st.opened }, { label: 'Clicked', n: st.clicked }, { label: 'Shared', n: st.sharers }]
  const best = st.best && s.strategy.advocates.find(a => a.id === st.best!.id)
  return (
    <div className="grid-2">
      <section className="card pad stack" aria-label="Funnel">
        <SectionHead title="Funnel" />
        <ul className="stack kit-funnel">
          {steps.map(x => (
            <li key={x.label}><span className="row between t-sm"><span>{x.label}</span><span><b className="num">{x.n}</b> <span className="muted">{pct(x.n, st.contacted)}</span></span></span>
              <Meter value={x.n} max={st.contacted} label={`${x.label}: ${pct(x.n, st.contacted)} of contacted`} /></li>
          ))}
        </ul>
      </section>
      <section className="card pad stack" aria-label="Best advocate and networks">
        <SectionHead title="Best advocate" />
        {best && st.best ? <p className="adv-who"><SocialAvatar name={best.name} size={32} /><span><b>{best.name}</b><span className="t-sm muted">{st.best.visits} visits from {st.best.shared?.length ?? 0} share{(st.best.shared?.length ?? 0) === 1 ? '' : 's'}</span></span></p>
          : <Empty inline title="Nobody has brought a visit yet." />}
        <SectionHead title="By network" />
        {st.byNet.length ? <table className="table"><thead><tr><th>Network</th><th className="r">Shares</th><th className="r">Visits</th></tr></thead>
          <tbody>{st.byNet.map(x => <tr key={x.net}><td><span className="row tight"><Net n={x.net} />{NETL[x.net]}</span></td><td className="r num">{x.shares}</td><td className="r num">{x.visits}</td></tr>)}</tbody></table>
          : <Empty inline title="No share yet." />}
      </section>
    </div>
  )
}

/** Each advocate who got it: what they did. Sage marks who opened nothing; Sam reminds or takes people out. */
function Audience({ k }: { k: Kit }) {
  const { s, d } = useStore()
  const now = useNow()
  const rows = k.recipients.filter(r => !r.removed).sort((a, b) => b.visits - a.visits || (b.shared?.length ?? 0) - (a.shared?.length ?? 0) || Number(!!b.clicked) - Number(!!a.clicked) || Number(!!b.opened) - Number(!!a.opened))
  const ids = rows.map(r => r.id)
  const sel = useSelection(ids, k.id)
  const picked = [...sel.selected]
  const can = toRemind(k).filter(r => picked.includes(r.id)).length
  const who = (id: string) => s.strategy.advocates.find(a => a.id === id)
  const remindable = toRemind(k).length
  return (
    <section className="stack" aria-label="Audience">
      <div className="row between wrap">
        <p className="muted t-sm">{k.remindedAt ? `Sage reminded those who hadn’t shared ${ago(k.remindedAt, now)}.` : k.status === 'active' ? `Sage reminds those who haven’t shared two days after the email, once.` : ''}</p>
        {k.status === 'active' && remindable > 0 && <Btn size="sm" variant="ghost" onClick={() => d({ type: 'strategy/adv/remind', id: k.id })}>Remind {remindable} who haven’t shared</Btn>}
      </div>
      <div className="card table-wrap">
        <table className="table adv-table">
          <thead><tr><th className="w-40"><SelectAll sel={sel} label="Select everyone in the audience" /></th><th>Advocate</th><th>Opened</th><th>Clicked</th><th>Shared</th><th className="r">Visits</th></tr></thead>
          <tbody>
            {rows.map(r => {
              const a = who(r.id)
              return (
                <tr key={r.id} className={sel.has(r.id) ? 'adv-picked' : ''}>
                  <td><SelectBox checked={sel.has(r.id)} visible onToggle={sh => sel.toggle(r.id, sh)} label={`Select ${a?.name ?? r.id}`} /></td>
                  <td><span className="adv-who"><SocialAvatar name={a?.name ?? '?'} size={24} /><span><b>{a?.name ?? 'Deleted advocate'}</b>{r.reminded && <span className="t-sm muted">Reminded {ago(r.reminded, now)}</span>}</span></span>{inactive(k, r, now) && <> <Pill tone="caution">Inactive</Pill></>}</td>
                  <td>{r.opened ? ago(r.opened, now) : <span className="muted">No</span>}</td>
                  <td>{r.clicked ? 'Yes' : <span className="muted">No</span>}</td>
                  <td>{r.shared?.length ? <span className="row tight">{r.shared.map(n => <Net key={n} n={n} />)}</span> : <span className="muted">No</span>}</td>
                  <td className="r num">{r.visits}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <BulkBar count={sel.count} actions={[
        ...(k.status === 'active' ? [{ label: `Send reminder${can ? ` (${can})` : ''}`, primary: true, disabled: !can, note: can < picked.length ? 'Already shared or already reminded people are left out: one reminder per campaign.' : undefined, onRun: () => { d({ type: 'strategy/adv/remind', id: k.id, ids: picked }); sel.clear() } }] : []),
        { label: 'Remove from audience', onRun: () => { d({ type: 'strategy/adv/removeFromKit', id: k.id, ids: picked }); sel.clear() } },
      ]} onClear={sel.clear} />
    </section>
  )
}
