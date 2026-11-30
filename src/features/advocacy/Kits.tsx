// Advocacy campaigns in Strategy: the row in Needs you, the list under Campaigns, and the campaign page.
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Megaphone, Send, Sparkles } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import { ago } from '../../app/time'
import type { Kit } from '../../data/advocacy'
import { Btn, Empty, Filters, Mark, Menu, Modal, Net, Pill, Pop } from '../../ui'
import { DecisionRow } from '../../ui/Decisions'
import { audienceLine, audienceOf, listNames } from './campaigns'
import './advocacy.css'

const date = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const STATUS: Record<Kit['status'], { label: string; tone?: 'ok' | 'caution' }> = { draft: { label: 'Draft', tone: 'caution' }, active: { label: 'Active', tone: 'ok' }, archived: { label: 'Archived' } }
const minutesLeft = (k: Kit, t: number) => Math.max(1, Math.ceil(((k.sendAt ?? t) - t) / 60_000))

/** Needs you: a kit to send. Approve & send is the one decision; the rest is on its page. */
export function KitRow({ k }: { k: Kit }) {
  const { s, d } = useStore()
  const a = audienceOf(s, k)
  return (
    <DecisionRow lead={<span className="sl-lead-icon" aria-hidden><Megaphone size={14} /></span>}
      title={<><Link to={`/strategy/advocacy/${k.id}`}>{k.name}</Link><span className="sl-quote">Advocacy campaign</span></>}
      line={<span className="sl-gist">To {listNames(s, k)} · {audienceLine(a)} · {k.copies.length} copies</span>}
      acts={<>
        <Btn size="sm" disabled={!a.to.length} onClick={() => d({ type: 'strategy/adv/start', id: k.id })}><Send size={14} />Approve and send</Btn>
        <Link to={`/strategy/advocacy/${k.id}`} className="btn sm ghost">Open</Link>
      </>} />
  )
}

/** Strategy › Campaigns: the advocacy campaigns, by status (Agorapulse's Active / Draft / Archived). */
export function KitList() {
  const { s, d } = useStore()
  const now = useNow()
  const kits = s.strategy.kits
  const [show, setShow] = useState<Kit['status']>(kits.some(k => k.status === 'active') ? 'active' : kits.some(k => k.status === 'draft') ? 'draft' : 'archived')
  const [about, setAbout] = useState('')
  const [ask, setAsk] = useState(false)
  const rows = kits.filter(k => k.status === show).sort((a, b) => b.start - a.start)
  const items = (['active', 'draft', 'archived'] as Kit['status'][]).map(v => ({ value: v, label: STATUS[v].label, count: kits.filter(k => k.status === v).length }))
  const prepare = () => { if (!about.trim()) return; d({ type: 'strategy/adv/prepare', input: { about } }); setAbout(''); setAsk(false) }
  return (
    <section className="stack" aria-labelledby="st-adv">
      <div className="row between wrap">
        <h2 id="st-adv" className="section-title flush">Advocacy campaigns <span className="faint num">{kits.length}</span></h2>
        <Pop open={ask} onOpenChange={setAsk} trigger={<Btn size="sm" variant="ghost"><Sparkles size={14} />Ask Sage for one</Btn>}>
          <form className="stack" onSubmit={e => { e.preventDefault(); prepare() }}>
            <label className="stack tight"><span className="t-sm">What should advocates share?</span>
              <textarea className="textarea" rows={3} autoFocus value={about} onChange={e => setAbout(e.target.value)} placeholder="Our free repair programme: 1,200 bags fixed in 2025" /></label>
            <span className="row"><span className="spacer" /><Btn size="sm" variant="primary" type="submit" disabled={!about.trim()}>Prepare it</Btn></span>
          </form>
        </Pop>
      </div>
      <Filters label="Status" value={show} onChange={setShow} items={items.filter(i => i.count || i.value === show)} />
      {rows.length ? (
        <section className="card sl-list"><ul className="rows">
          {rows.map(k => {
            const shares = k.recipients.reduce((n, r) => n + (r.shared?.length ?? 0), 0)
            const visits = k.recipients.reduce((n, r) => n + r.visits, 0)
            return (
              <li key={k.id}><Link to={`/strategy/advocacy/${k.id}`} className="kit-row">
                <span className="kit-main"><b>{k.name}</b><span className="t-sm muted">{k.topic} · {listNames(s, k)} · {date(k.start)} – {date(k.end)}</span></span>
                {k.status === 'active' && !k.sent && <Pill tone="caution">Sending in {minutesLeft(k, now)} min</Pill>}
                {k.sent ? <span className="kit-nums t-sm"><span><b className="num">{k.recipients.length}</b> contacted</span><span><b className="num">{shares}</b> shares</span><span><b className="num">{visits}</b> visits</span></span>
                  : <span className="t-sm muted">{audienceOf(s, k).to.length} advocates</span>}
              </Link></li>
            )
          })}
        </ul></section>
      ) : <Empty title="No advocacy campaign here" body="Ask Sage for one, or wait for the next campaign: Sage prepares a kit when one goes live." />}
    </section>
  )
}

/** One advocacy campaign: what advocates share, who gets it, the email, and the decision while it's a draft. */
export function KitView() {
  const { id } = useParams()
  const { s, d } = useStore()
  const now = useNow()
  const nav = useNavigate()
  const [del, setDel] = useState(false)
  const k = s.strategy.kits.find(x => x.id === id)
  if (!k) return <Empty title="This advocacy campaign is gone" body="It may have been deleted. Undo is in the journal for 10 minutes." action={<Link to="/strategy" className="btn sm">Back to Campaigns</Link>} />
  const a = audienceOf(s, k)
  const linked = k.campaignId ? s.strategy.campaigns.find(c => c.id === k.campaignId) : undefined
  const people = (ids: string[]) => s.strategy.advocates.filter(x => ids.includes(x.id))
  const to = k.sent ? people(k.recipients.map(r => r.id)) : people(a.to)
  return (
    <div className="stack lg">
      <div className="campaign-head">
        <div>
          <Link to="/strategy" className="link-btn t-sm row tight"><ArrowLeft size={14} />Campaigns</Link>
          <h1 className="row tight">{k.name} <Pill tone={STATUS[k.status].tone}>{STATUS[k.status].label}</Pill></h1>
          <p className="muted">{k.topic} · {date(k.start)} – {date(k.end)}{linked && <> · part of <Link to={`/strategy/campaigns/${linked.id}`}>{linked.name}</Link></>}</p>
        </div>
        {k.status === 'draft' && <span className="row tight">
          <Btn variant="primary" disabled={!a.to.length} onClick={() => d({ type: 'strategy/adv/start', id: k.id })}><Send size={14} />Approve and send</Btn>
          <Menu trigger={<Btn variant="ghost">More ▾</Btn>} items={[{ label: <span className="danger-ink">Refuse</span>, onSelect: () => setDel(true) }]} />
        </span>}
      </div>
      <p className="row tight"><Mark agent="sage" /><span>{k.why}{k.status === 'draft' ? ' Emails go out 10 minutes after you approve; you can take it back until then.' : ''}</span></p>
      {k.status === 'active' && !k.sent && <p className="row tight"><Pill tone="caution">Sending in {minutesLeft(k, now)} min</Pill><span className="muted">Undo it from the journal until then. Once the emails leave, it can’t be taken back.</span></p>}

      <div className="grid-2">
        <section className="card pad stack" aria-label="Shared content">
          <h2 className="section-title flush">Shared content</h2>
          <p className="t-sm">Link <span className="mono">{k.url}</span></p>
          <ul className="stack">
            {k.copies.map(c => (
              <li key={c.network} className="well row tight kit-copy"><Net n={c.network} /><span className="kit-copy-text">{c.text}</span><span className="t-sm muted nowrap row tight"><Mark agent={c.by} />{c.by === 'atlas' ? 'Atlas' : 'Sage'}</span></li>
            ))}
          </ul>
        </section>
        <section className="card pad stack" aria-label="Audience">
          <div className="row between wrap">
            <h2 className="section-title flush">Audience <span className="faint num">{to.length}</span></h2>
            {k.status === 'draft' && <Menu trigger={<Btn size="sm" variant="ghost">Lists ▾</Btn>} items={s.strategy.lists.map(l => {
              const on = k.lists.includes(l.id)
              return { label: <>{on ? '✓ ' : ''}{l.name}</>, onSelect: () => d({ type: 'strategy/adv/kitLists', id: k.id, lists: on ? k.lists.filter(x => x !== l.id) : [...k.lists, l.id] }) }
            })} />}
          </div>
          <p className="t-sm">{listNames(s, k)}</p>
          {!k.sent && (a.busy.length > 0 || a.pending.length > 0) && <p className="t-sm muted">Left out: {[a.busy.length && `${people(a.busy).map(x => x.name.split(' ')[0]).join(', ')} (already got one this week, guardrail 1 a week)`, a.pending.length && `${a.pending.length} with a pending invitation`].filter(Boolean).join('; ')}.</p>}
          <p className="t-sm">{to.slice(0, 12).map(x => x.name).join(', ')}{to.length > 12 ? ` and ${to.length - 12} more` : ''}</p>
          {k.sent && <p className="t-sm muted">Sent {ago(k.sent, now)}.</p>}
        </section>
      </div>

      <section className="card pad stack" aria-label="Email preview">
        <h2 className="section-title flush">What advocates get</h2>
        <div className="well stack">
          <p className="t-sm muted">From Fernway · Subject: {k.name}: share it if you like it</p>
          <p>Hi {to[0]?.name.split(' ')[0] ?? 'there'}, {k.about.replace(/\.$/, '')}. Here is a link and a few lines you can use as they are or in your own words. Nobody is paid to share, and nothing is expected.</p>
          <p className="t-sm muted">Share buttons: {k.copies.map(c => c.network === 'x' ? 'X' : c.network === 'linkedin' ? 'LinkedIn' : 'Facebook').join(', ')} · link {k.url.split('?')[0]}</p>
        </div>
      </section>

      <Modal open={del} onOpenChange={setDel} title={`Refuse ${k.name}?`}
        footer={<><span className="spacer" /><Btn variant="ghost" onClick={() => setDel(false)}>Keep it</Btn><Btn variant="danger" onClick={() => { d({ type: 'strategy/adv/discard', id: k.id }); setDel(false); nav('/strategy') }}>Refuse</Btn></>}>
        <p className="muted">Sage deletes the draft. Nothing was sent; you can undo for 10 minutes.</p>
      </Modal>
    </div>
  )
}
