import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ExternalLink, Pencil, Plus, Trash2, X } from 'lucide-react'
import type { Network } from '../../app/types'
import { useStore } from '../../app/store'
import { NETWORK_LABEL } from '../../data/agents'
import { competitorCap, competitorReady, eventsOf } from './model'
import { InfoPop } from '../../ui/More'
import { Btn, Field, Meta, MoreMenu, Net, Select, Sheet, Switch, plural } from '../../ui'
import { SocialAvatar } from '../../ui/SocialAvatar'
import type { Watched } from './slice'

const NETWORKS: Network[] = ['instagram', 'tiktok', 'linkedin', 'facebook', 'youtube', 'x']

/** The competitors Echo watches, a settings Sheet of the Competitors tab (matrix §9): who, where, since when. Add and
 *  edit inline on top of the list, pause with the switch, remove with Undo in the dock. Suggestions wait in Needs you. */
export default function ManageCompetitors({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, d } = useStore()
  const nav = useNavigate()
  const [edit, setEdit] = useState<{ w: Watched; isNew: boolean } | null>(null)
  const blank = (): Watched => ({ id: `c-${Date.now().toString(36)}`, name: '', website: '', accounts: [{ network: 'instagram', handle: '' }], tracking: true, since: 0, custom: true })
  const tracked = s.listening.watch.filter(w => w.tracking).length
  const remove = (w: Watched, at: number) => d({ type: 'core/do', agent: 'echo', do: { type: 'listening/watchDelete', id: w.id }, undo: [{ type: 'listening/watchSave', w, at }],
    text: `Stopped watching ${w.name}. Past events stay in the history.` })
  return (
    <Sheet open={open} onOpenChange={o => { if (!o) { setEdit(null); onClose() } }} title="Competitors Echo watches">
      <div className="stack">
        <div className="ls-sheet-intro">
          <p className="meta"><span className="num">{tracked} of {competitorCap(s)}</span>&nbsp;competitor slots in use&nbsp;<InfoPop label="How Echo watches">Echo checks their accounts every hour, and their website’s price and product pages. A new competitor is read over its last 30 days first: benchmark in about 10 minutes, first event within the hour.</InfoPop></p>
          {!edit && <Btn size="sm" variant="primary" className="blue" onClick={() => setEdit({ w: blank(), isNew: true })}><Plus size={14} />Add a competitor</Btn>}
        </div>
        {edit && <EditCompetitor key={edit.w.id} w={edit.w} isNew={edit.isNew} onClose={() => setEdit(null)} onSave={w => { d({ type: 'listening/watchSave', w }); setEdit(null) }} />}
        <ul className="rows ls-rows">
          {s.listening.watch.map((w, i) => {
            const events = eventsOf(s).filter(e => e.competitor === w.id).length
            return (
              <li key={w.id} className={`ls-row ${w.tracking ? '' : 'ls-paused'}`}>
                <SocialAvatar name={w.name} org size={40} />
                <div className="ls-row-main">
                  <span className="row tight"><b>{w.name}</b>{w.website && <a href={`https://${w.website}`} target="_blank" rel="noreferrer" className="meta row tight">{w.website}<ExternalLink size={12} aria-hidden /></a>}</span>
                  <span className="row tight ls-accounts">{w.accounts.map(acc => <span key={acc.network + acc.handle} className="row tight meta"><Net n={acc.network} size={14} />{acc.handle}</span>)}</span>
                  <Meta items={[
                    `${w.tracking ? 'Watching' : 'Paused'} since ${new Date(w.since).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}`,
                    events ? `${plural(events, 'event')} raised` : competitorReady(s, w) ? 'Benchmark ready, first event within the hour' : 'Echo is reading their last 30 days',
                  ]} />
                </div>
                <Switch checked={w.tracking} onChange={() => d({ type: 'listening/watchToggle', id: w.id })} label={`Watch ${w.name}`} hideLabel />
                {competitorReady(s, w) && <Btn size="sm" variant="ghost" onClick={() => { onClose(); nav(`/listening/competitors/profile/${w.id}`) }}>Profile</Btn>}
                <Btn size="sm" variant="ghost" icon aria-label={`Edit ${w.name}`} title={`Edit ${w.name}`} onClick={() => setEdit({ w: structuredClone(w), isNew: false })}><Pencil size={14} /></Btn>
                <MoreMenu aria-label={`More for ${w.name}`} items={[
                  { label: 'Remove', icon: <Trash2 size={14} />, danger: true, onSelect: () => remove(w, i) },
                ]} />
              </li>
            )
          })}
        </ul>
      </div>
    </Sheet>
  )
}

function EditCompetitor({ w, isNew, onClose, onSave }: { w: Watched; isNew: boolean; onClose: () => void; onSave: (w: Watched) => void }) {
  const [draft, setDraft] = useState(w)
  const set = (p: Partial<Watched>) => setDraft(x => ({ ...x, ...p }))
  const setAcc = (i: number, p: Partial<Watched['accounts'][number]>) => set({ accounts: draft.accounts.map((a, j) => (j === i ? { ...a, ...p } : a)) })
  const valid = draft.name.trim() && draft.accounts.some(a => a.handle.trim())
  const save = () => { if (valid) onSave({ ...draft, name: draft.name.trim(), accounts: draft.accounts.filter(a => a.handle.trim()) }) }
  return (
    <form className="stack ls-form" aria-label={isNew ? 'Add a competitor' : `Edit ${w.name}`} onSubmit={e => { e.preventDefault(); save() }}>
      <Field id="cw-name" label="Name"><input id="cw-name" className="input" autoFocus value={draft.name} onChange={e => set({ name: e.target.value })} placeholder="Peakline" /></Field>
      <Field id="cw-web" label="Website" hint="Echo also watches price and product pages there."><input id="cw-web" className="input" value={draft.website} onChange={e => set({ website: e.target.value })} placeholder="peakline.eu" /></Field>
      <fieldset className="field ls-accounts-field">
        <legend>Accounts to watch</legend>
        {draft.accounts.map((a, i) => (
          <div key={i} className="row nowrap">
            <Select label={`Network of account ${i + 1}`} value={a.network} onChange={n => setAcc(i, { network: n })}
              options={NETWORKS.map(n => ({ value: n, label: <span className="row tight"><Net n={n} size={16} />{NETWORK_LABEL[n]}</span> }))} />
            <input className="input" value={a.handle} onChange={e => setAcc(i, { handle: e.target.value })} placeholder="@handle or page name" aria-label={`${NETWORK_LABEL[a.network]} account`} />
            <Btn size="sm" variant="ghost" icon aria-label="Remove this account" onClick={() => set({ accounts: draft.accounts.filter((_, j) => j !== i) })} disabled={draft.accounts.length === 1}><X size={14} /></Btn>
          </div>
        ))}
        <Btn size="sm" variant="ghost" onClick={() => set({ accounts: [...draft.accounts, { network: NETWORKS.find(n => !draft.accounts.some(x => x.network === n)) ?? 'instagram', handle: '' }] })} className="self-start"><Plus size={14} />Add an account</Btn>
      </fieldset>
      {isNew && <p className="meta">Echo reads their last 30 days: benchmark in about 10 minutes, first event within the hour.</p>}
      <div className="row ls-form-acts"><span className="spacer" /><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="primary" className="blue" type="submit" disabled={!valid}>{isNew ? 'Start watching' : 'Save'}</Btn></div>
    </form>
  )
}
