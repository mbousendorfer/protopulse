import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, MoreHorizontal, RefreshCw } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import { useTheme, type Theme } from '../../app/theme'
import { ago } from '../../app/time'
import { Btn, BtnLink, Menu, Meta, Net, PageHead, Pill, SectionHead, Seg, Switch, Tabs, Thinking } from '../../ui'
import { SocialAvatar } from '../../ui/SocialAvatar'
import { NetIcon, ShopifyMark } from '../onboarding/parts'
import { accountsOf, removalImpact, type Account } from './accounts'
import { invitationsOf } from './team'
import { BELL_KINDS } from './bell'
import type { TimeZone } from './slice'
import './settings.css'

type Tab = 'accounts' | 'notifications' | 'profile'

const TABS: Tab[] = ['accounts', 'notifications', 'profile']

export default function SettingsPage() {
  // `?tab=` so the avatar and ⌘K can open a tab directly.
  const [params, setParams] = useSearchParams()
  const tab: Tab = TABS.includes(params.get('tab') as Tab) ? (params.get('tab') as Tab) : 'accounts'
  const setTab = (t: Tab) => setParams(t === 'accounts' ? {} : { tab: t }, { replace: true })
  return (
    <div className="page narrow">
      <PageHead title="Settings" />
      <Tabs value={tab} onChange={setTab} items={[
        { value: 'accounts', label: 'Connected accounts' }, { value: 'notifications', label: 'Notifications' }, { value: 'profile', label: 'Profile' },
      ]} />
      {/* Tabs stay mounted (hidden) so a reconnect, a switch or an unsaved edit survives switching tabs. */}
      <div hidden={tab !== 'accounts'}><div className="stack lg"><Accounts /><Invitations /></div></div>
      <div hidden={tab !== 'notifications'}><Notifications /></div>
      <div hidden={tab !== 'profile'}><div className="stack lg"><Profile /><Appearance /></div></div>
    </div>
  )
}

function Accounts() {
  const now = useNow()
  const { s, d } = useStore()
  const list = accountsOf(s)
  // The OAuth round trip is the only local state: what it changes lands in the store.
  const [busy, setBusy] = useState<string | null>(null)
  // One removal pattern (matrix §7): the menu says what stops, the dock says it happened and offers Undo for 10 minutes.
  const remove = (a: Account) => {
    const agent = a.id === 'shop' || a.id === 'tp' || a.net === 'google' ? 'nova' : 'atlas'
    d({ type: 'core/do', do: { type: 'admin/remove', id: a.id }, undo: [{ type: 'admin/remove', id: a.id, undo: true }], agent, text: `You removed ${a.name} ${a.handle}. ${removalImpact(a)}`, link: '/settings' })
  }
  const reconnect = (a: Account) => {
    setBusy(a.id)
    setTimeout(() => {
      if (a.off) d({ type: 'setup/connect', ids: [a.id] })
      else if (s.phase === 'day1' && a.state === 'error') d({ type: 'setup/patch', patch: { fixed: [...s.setup.fixed, a.id] } })
      d({ type: 'admin/account', id: a.id, patch: { state: 'ok', syncedAt: now } })
      setBusy(null)
    }, 1400)
  }
  return (
    <>
    <ul className="card rows">
      {list.map(a => (
        <li key={a.id} className="set-acc">
          {a.net ? <NetIcon id={a.net} size={20} /> : a.id === 'shop' ? <ShopifyMark /> : <Net n="trustpilot" size={20} />}
          <div className="grow">
            <div className="row tight"><b>{a.name}</b><span className="muted">{a.handle}</span></div>
            {a.off ? <Meta items={['Not connected yet']} /> : <Meta items={[a.followers, a.note, busy !== a.id && `Synced ${ago(a.syncedAt, now)}`]} />}
          </div>
          {busy === a.id ? <Thinking label={a.off ? 'Connecting…' : a.state === 'ok' ? 'Syncing…' : 'Reconnecting…'} /> : a.off ? <Btn size="sm" onClick={() => reconnect(a)}>Connect</Btn> : (
            <>
              {a.state === 'expiring' && <Pill tone="caution" dot>Expires soon</Pill>}
              {a.state === 'error' && <Pill tone="alert" dot>{s.phase === 'day1' ? 'Permissions missing' : 'Disconnected'}</Pill>}
              {/* Reconnect (secondary) on a broken or expiring profile, Resync (ghost) on a healthy one; only Remove, destructive, sits in ⋯. */}
              {a.state !== 'ok' ? <Btn size="sm" onClick={() => reconnect(a)}><RefreshCw size={14} />Reconnect</Btn>
                : <Btn size="sm" variant="ghost" onClick={() => reconnect(a)}><RefreshCw size={14} />Resync</Btn>}
              <Menu trigger={<Btn size="sm" variant="ghost" icon aria-label={`More for ${a.name} ${a.handle}`}><MoreHorizontal size={16} /></Btn>} items={[
                { label: 'Remove', danger: true, desc: removalImpact(a), onSelect: () => remove(a) },
              ]} />
            </>
          )}
        </li>
      ))}
    </ul>
    </>
  )
}

/** Invitations sent at sign-up: they stay visible, and can be cancelled, until the person joins. */
function Invitations() {
  const { s, d } = useStore()
  const list = invitationsOf(s)
  if (!list.length) return null
  // Cancelling goes through the dock too: Undo sends the invitation back.
  const cancel = (email: string) => d({ type: 'core/do', agent: 'nova',
    do: { type: 'setup/patch', patch: email === s.setup.validator ? { validator: undefined } : { invites: s.setup.invites.filter(x => x !== email) } },
    undo: [{ type: 'setup/patch', patch: email === s.setup.validator ? { validator: s.setup.validator } : { invites: s.setup.invites } }],
    text: `Cancelled the invitation to ${email}`, link: '/settings' })
  return (
    <section aria-labelledby="set-inv">
      <SectionHead id="set-inv" title="Invitations" count={list.length} action={<BtnLink to="/agents/escalation" size="sm" variant="ghost">What goes to Claire</BtnLink>} />
      <p className="set-sub">Sent when you signed up. They stay here until the person joins.</p>
      <ul className="card rows">
        {list.map(i => (
          <li key={i.email} className="set-row">
            <div><b>{i.email}</b><Meta items={[i.as]} /></div>
            <div className="row tight nowrap">
              <Pill tone={i.status === 'Joined' ? 'ok' : undefined}>{i.status}</Pill>
              {i.status === 'Pending' && <Btn size="sm" variant="ghost" onClick={() => cancel(i.email)}>Cancel invitation</Btn>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Notifications() {
  const { s, d } = useStore()
  return (
    <section className="card">
      <div className="card-head"><h2>In-app notifications</h2><span className="muted t-sm">What reaches the bell in the top bar. Everything stays in Activity.</span></div>
      <ul className="rows">
        {BELL_KINDS.map(n => (
          <li key={n.kind} className="set-row">
            <span>{n.label}</span>
            <Switch checked={s.admin.bell[n.kind]} onChange={on => d({ type: 'admin/bell', kind: n.kind, on })} label={n.label} hideLabel />
          </li>
        ))}
      </ul>
    </section>
  )
}

function Appearance() {
  const [theme, setTheme] = useTheme()
  return (
    <section className="card">
      <div className="card-head"><h2>Theme</h2><span className="muted t-sm">Saved on this device. Also the sun / moon in the top bar.</span></div>
      <div className="set-row">
        <span>Light or dark</span>
        <Seg<Theme> name="theme" label="Theme" value={theme} onChange={setTheme} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
      </div>
    </section>
  )
}

function Profile() {
  const { s, d } = useStore()
  const me = s.admin.me
  // Typing stays a draft until Save; the time zone applies at once (it is a choice, not a text).
  const [saved, setSaved] = useState(false)
  const [name, setName] = useState(me.name)
  const [role, setRole] = useState(me.role)
  return (
    <form className="card pad stack set-profile" onSubmit={e => { e.preventDefault(); d({ type: 'admin/me', patch: { name: name.trim() || me.name, role: role.trim() } }); setSaved(true) }} onChange={() => setSaved(false)}>
      <div className="row nowrap"><SocialAvatar name={me.name} size={48} /><div><b>{me.name}</b><div className="muted">{s.phase === 'day1' && s.setup.email ? s.setup.email : 'sam@fernway.co'}</div></div></div>
      <div className="grid-2">
        <div className="field"><label htmlFor="p-name">Name</label><input id="p-name" className="input" value={name} onChange={e => setName(e.target.value)} /></div>
        <div className="field"><label htmlFor="p-role">Role</label><input id="p-role" className="input" value={role} onChange={e => setRole(e.target.value)} /></div>
      </div>
      <div className="field">
        <span className="label">Time zone</span>
        <Seg<TimeZone> name="tz" label="Time zone" value={me.tz} onChange={tz => d({ type: 'admin/me', patch: { tz } })} options={[{ value: 'cet', label: 'Paris (CET)' }, { value: 'utc', label: 'London (UTC)' }, { value: 'est', label: 'New York (EST)' }]} />
        <span className="hint">Your morning brief arrives at 07:00 in this time zone.</span>
      </div>
      <div className="row"><Btn type="submit" variant="primary">Save</Btn>{saved && <span className="muted" role="status"><Check size={14} aria-hidden /> Saved</span>}</div>
    </form>
  )
}
