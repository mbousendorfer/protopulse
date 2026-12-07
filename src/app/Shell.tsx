import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bot, ChevronRight, Inbox, LayoutDashboard, LineChart, Menu as MenuIcon, PanelLeftClose, PanelLeftOpen,
  Radar, Search, Clapperboard, Send, Settings, Target, Undo2, Bell, MessageCircle, Sun, Moon,
} from 'lucide-react'
import { useNow, useStore } from './store'
import { groupOf } from './reducer'
import { agentsNeedsCount, departmentNeeds } from '../features/agents/needs'
import { virtualConvs } from '../features/inbox/slice'
import { reportList } from '../features/insights/reports'
import { useTheme } from './theme'
import type { AgentId } from './types'
import { Btn, Empty, Kbd, Mark, Modal, Pop, SectionHead, Wordmark } from '../ui'
import { ago, hhmm } from './time'
import { approverOf } from '../features/settings/team'
import { bellItems, isUnread, type BellItem } from '../features/settings/bell'
import '../features/settings/bell.css'
import CommandBar from '../features/command/CommandBar'
import Boundary from './Boundary'
import { SocialAvatar } from '../ui/SocialAvatar'
import Moderator from '../features/moderator/Moderator'
import { ActionDock } from '../ui/Feedback'
import './shell.css'

const DEPTS: { to: string; label: string; agent: AgentId; icon: ReactNode }[] = [
  { to: '/inbox', label: 'Inbox', agent: 'nova', icon: <Inbox size={16} /> },
  { to: '/publishing', label: 'Publishing', agent: 'atlas', icon: <Send size={16} /> },
  { to: '/insights', label: 'Insights', agent: 'iris', icon: <LineChart size={16} /> },
  { to: '/listening', label: 'Listening', agent: 'echo', icon: <Radar size={16} /> },
  { to: '/strategy', label: 'Strategy', agent: 'sage', icon: <Target size={16} /> },
  { to: '/video', label: 'Video', agent: 'juno', icon: <Clapperboard size={16} /> },
]

const CRUMB: Record<string, string> = {
  '': 'Desk', focus: 'Focus', inbox: 'Inbox', publishing: 'Publishing', insights: 'Insights', listening: 'Listening', strategy: 'Strategy', video: 'Video',
  agents: 'Agents', chats: 'Chats', activity: 'Activity', settings: 'Settings', onboarding: 'Onboarding',
}

// Agents › Shared rules and Escalation are tabs of the Agents page, named in the crumbs.
const AGENT_TABS: Record<string, string> = { rules: 'Shared rules', escalation: 'Escalation', activity: 'Activity' }
// Crumbs a capital first letter can't spell.
const CRUMB_WORD: Record<string, string> = { roi: 'ROI' }

const GOTO: Record<string, string> = { d: '/', i: '/inbox', p: '/publishing', n: '/insights', l: '/listening', s: '/strategy', v: '/video', a: '/agents', y: '/agents/activity', b: '/agents/rules' }

export default function Shell() {
  const { s, d } = useStore()
  const loc = useLocation()
  const nav = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [cmd, setCmd] = useState(false)
  const [mod, setMod] = useState(false)
  const [help, setHelp] = useState(false)
  const unread = s.chats.list.reduce((n, c) => n + c.unread, 0)
  const gPressed = useRef(0)

  // Counts everywhere mean the same thing: cards in Needs you. Worth a look and Good news never badge.
  const open = s.handoffs.filter(h => !h.lane && groupOf(h) === 'need')
  // A department's badge is `departmentNeeds`: Agents › Team shows the same number per agent. The Inbox's counts its
  // own Needs you view (conversations), not Nova's Desk cards.
  const urgentFor = (agent: AgentId) => open.some(h => h.agent === agent && h.urgency === 'urgent')

  // Track navigation for the tester log, close mobile rail.
  useEffect(() => { d({ type: 'core/track', kind: 'nav', detail: { path: loc.pathname } }); setMobileOpen(false) }, [loc.pathname, d])

  // Global shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target instanceof Element ? e.target : null
      const typing = el?.closest('input, textarea, [contenteditable="true"], [role="dialog"]')
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmd(o => !o); return }
      if (e.shiftKey && e.key.toLowerCase() === 'd' && !typing) { e.preventDefault(); setMod(o => !o); return }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === '?') { setHelp(true); return }
      if (e.key === '/') { e.preventDefault(); setCmd(true); return }
      if (loc.pathname === '/focus') return
      if (e.key.toLowerCase() === 'g') { e.preventDefault(); gPressed.current = Date.now(); return }
      if (Date.now() - gPressed.current < 900 && GOTO[e.key.toLowerCase()]) { e.preventDefault(); nav(GOTO[e.key.toLowerCase()]); gPressed.current = 0; return }
      if (e.key.toLowerCase() === 'f' && loc.pathname === '/' && open.length) { e.preventDefault(); nav('/focus') }
    }
    // Capture phase: the shell sees G-then-key before the Desk's decision keys, which then ignore it.
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [loc.pathname, nav, open.length])

  const seg = loc.pathname.split('/')[1] ?? ''
  // A conversation shows as its author in the crumbs, never as its id (Desk cards open as `h:<card id>`).
  const inboxConv = (id: string) => (seg === 'inbox' ? [...s.inbox.convs, ...virtualConvs(s)].find(c => c.id === decodeURIComponent(id)) : undefined)
  const sub = loc.pathname.split('/').slice(2).filter(Boolean)

  if (!s.onboarded && seg !== 'onboarding') { setTimeout(() => nav('/onboarding')); return null }
  if (seg === 'focus' || seg === 'onboarding') return (
    <>
      <Boundary resetKey={loc.pathname}><Outlet /></Boundary>
      <CommandBar open={cmd} onOpenChange={setCmd} />
      <Moderator open={mod} onOpenChange={setMod} />
    </>
  )

  return (
    <div className={`app ${collapsed ? 'rail-collapsed' : ''} ${mobileOpen ? 'rail-open' : ''}`}>
      <nav className="rail" aria-label="Main">
        <div className="rail-brand">
          <Wordmark />
          <small className="hide-collapsed">Fernway demo</small>
        </div>

        <RailLink to="/" icon={<LayoutDashboard size={16} />} label="Desk" count={open.length} hot={open.some(h => h.urgency === 'urgent')} end />

        <div className="rail-group">
          <span className="label hide-collapsed">Departments</span>
          {DEPTS.map(dp => {
            const ag = s.agents.find(a => a.id === dp.agent)!
            return (
              <RailLink key={dp.to} to={dp.to} label={dp.label} count={departmentNeeds(s, dp.agent)} hot={urgentFor(dp.agent)}
                icon={<Mark agent={dp.agent} state={ag.status === 'on' ? 'on' : 'paused'} />} />
            )
          })}
        </div>

        {/* The team that works the departments: the agents (rules, escalation, journal are tabs of Agents) and your chats with them. */}
        <div className="rail-group">
          <span className="label hide-collapsed">Team</span>
          <RailLink to="/agents" icon={<Bot size={16} />} label="Agents" count={agentsNeedsCount(s)} />
          <RailLink to="/chats" icon={<MessageCircle size={16} />} label="Chats" count={unread || undefined} />
        </div>

        <div className="rail-foot">
          <RailLink to="/settings" icon={<Settings size={16} />} label="Settings" />
          <Link to="/settings?tab=profile" className="rail-link" title={`${s.admin.me.name} · your profile`}>
            <SocialAvatar name={s.admin.me.name} size={24} />
            <span className="hide-collapsed">{s.admin.me.name}</span>
          </Link>
          {/* The phone drawer closes on its own: collapsing it would only shrink it. */}
          {!mobileOpen && (
            <button className="rail-link bare" onClick={() => setCollapsed(c => !c)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
              {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}<span className="hide-collapsed">Collapse</span>
            </button>
          )}
        </div>
      </nav>
      {mobileOpen && <div className="overlay mobile-only" onClick={() => setMobileOpen(false)} />}

      {/* The dock (selection bar, then the notice) floats at the bottom of this column, centred on it. */}
      <ActionDock>
      <div className="main">
        <header className="top">
          <Btn variant="ghost" icon size="sm" className="mobile-only" aria-label="Open menu" onClick={() => setMobileOpen(true)}><MenuIcon size={16} /></Btn>
          <div className="crumbs">
            {/* The first crumb leads back to the section's landing: no separate Back button on sub-pages. */}
            {sub.length ? <Link to={`/${seg}`} className="link-btn">{CRUMB[seg] ?? seg}</Link> : <b>{CRUMB[seg] ?? seg}</b>}
            {sub.slice(0, 2).filter(x => !/^[a-z]{1,4}[-:]/.test(x) || seg === 'agents' || (seg === 'inbox' && inboxConv(x))).map(x => {
              // Ids never show as crumbs; an agent id shows as the agent's name.
              const t = seg === 'agents' ? (s.agents.find(a => a.id === x)?.name ?? AGENT_TABS[x] ?? x)
                : seg === 'inbox' && inboxConv(x) ? inboxConv(x)!.author
                : seg === 'listening' && s.listening.searches.some(q => q.id === x) ? s.listening.searches.find(q => q.id === x)!.name
                : seg === 'strategy' && s.strategy.campaigns.some(c => c.id === x) ? s.strategy.campaigns.find(c => c.id === x)!.name
                : seg === 'insights' && sub[0] === 'reports' && x !== 'reports' ? (reportList(s).find(r => r.id === x)?.title ?? x)
                : decodeURIComponent(x).replace(/-/g, ' ')
              return <span key={x} className="row tight nowrap"><ChevronRight size={14} /> <span className="ellipsis mw-200">{CRUMB_WORD[t] ?? t.charAt(0).toUpperCase() + t.slice(1)}</span></span>
            })}
          </div>
          <div className="spacer" />
          <button className="cmd-trigger" onClick={() => setCmd(true)}>
            <Search size={14} aria-hidden /><span>Ask or brief an agent…</span><Kbd>⌘K</Kbd>
          </button>
          <ClaireStatus />
          <ThemeToggle />
          <Notifications />
        </header>
        <main className="content" id="main">
          <Boundary resetKey={loc.pathname}><Outlet /></Boundary>
        </main>
      </div>
      </ActionDock>

      <CommandBar open={cmd} onOpenChange={setCmd} />
      <Moderator open={mod} onOpenChange={setMod} />
      <ShortcutHelp open={help} onOpenChange={setHelp} />
    </div>
  )
}

function RailLink({ to, icon, label, count, hot, end }: { to: string; icon: ReactNode; label: string; count?: number; hot?: boolean; end?: boolean }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `rail-link ${isActive ? 'active' : ''}`} title={label}>
      {icon}
      <span className="hide-collapsed">{label}</span>
      {!!count && <span className={`count hide-collapsed ${hot ? 'hot' : ''}`} aria-label={`${count} need you`}>{count}</span>}
    </NavLink>
  )
}

function ClaireStatus() {
  const { s } = useStore()
  useNow()
  const ap = approverOf(s)
  const waiting = s.handoffs.filter(h => h.lane === 'claire').length
  const label = ap.status === 'none' ? 'No approver' : ap.status === 'pending' ? 'Claire · invited' : waiting ? `${waiting} with Claire` : 'Claire'
  return (
    <Pop trigger={
      <Btn size="sm" variant="ghost" aria-label={ap.status === 'none' ? 'No approver yet' : `Claire Dubois, approver${ap.status === 'pending' ? ', invitation pending' : ''}`}>
        <Mark agent="claire" state={ap.status === 'active' ? 'on' : 'paused'} />
        <span className="hide-sm">{label}</span>
      </Btn>
    }>
      <div className="stack w-280">
        {ap.status === 'none' ? (
          <>
            <b>No approver yet</b>
            <div className="muted">You didn’t invite one when you signed up. Press, legal and budget stay on your Desk: you decide them yourself.</div>
          </>
        ) : (
          <>
            <div className="row nowrap"><Mark agent="claire" size="md" /><div><b>Claire Dubois</b><div className="muted t-xs">Head of Brand · approves what you send her</div></div></div>
            <div className="muted">
              {ap.status === 'pending' ? `Invitation sent to ${ap.email}. Until she joins (about ${hhmm(ap.joinsAt!)}), press, legal and budget stay on your Desk.`
                : <>Usually replies in about a minute. {waiting ? `${waiting} card${waiting > 1 ? 's' : ''} waiting on her decision.` : 'Nothing waiting on her right now.'}</>}
            </div>
          </>
        )}
        <Link to="/agents/escalation" className="link-btn t-sm">What goes to Claire</Link>
      </div>
    </Pop>
  )
}

/** The bell (Admin): what agents flag for you, filtered by Settings › Notifications. A dot, never a number: counts mean "needs you". */
function Notifications() {
  const { s, d } = useStore()
  const now = useNow()
  const nav = useNavigate()
  const items = bellItems(s, now)
  const unread = items.filter(i => isUnread(s, i))
  const [shown, setShown] = useState(false)
  const go = (to: string) => { setShown(false); nav(to) }
  const open = (i: BellItem) => { d({ type: 'admin/read', ids: [i.id] }); if (i.link) go(i.link) }
  return (
    <Pop open={shown} onOpenChange={setShown} trigger={
      <Btn variant="ghost" icon size="sm" className="bell" aria-label={unread.length ? `Notifications, ${unread.length} unread` : 'Notifications'}>
        <Bell size={16} />{unread.length > 0 && <span className="bell-dot" aria-hidden />}
      </Btn>
    }>
      <div className="w-360">
        <SectionHead title="Notifications" action={unread.length > 0 && <Btn size="sm" variant="ghost" onClick={() => d({ type: 'admin/readAll', at: now })}>Mark all as read</Btn>} />
        {items.length ? (
          <ul className="rows scroll-360">
            {items.slice(0, 12).map(i => (
              <li key={i.id} className="row nowrap py-2 items-start bell-item">
                <Mark agent={i.who} />
                <button className="grow bare bell-open" onClick={() => open(i)}>
                  <div className={i.undone ? 'struck' : isUnread(s, i) ? 'strong' : undefined}>{i.text}</div>
                  <div className="faint mono">{ago(i.at, now)}</div>
                </button>
                {isUnread(s, i) && <span className="bell-dot inline" aria-label="Unread" />}
                {i.logId && i.undoUntil && i.undoUntil > now && !i.undone && <Btn size="xs" variant="ghost" onClick={() => d({ type: 'core/undo', id: i.logId! })}><Undo2 size={12} />Undo</Btn>}
              </li>
            ))}
          </ul>
        ) : <Empty inline title="Nothing for you right now." body="What agents do lives in Activity." />}
        {/* One tertiary look for both ways out. */}
        <div className="row between bell-foot">
          <Btn size="sm" variant="ghost" onClick={() => go('/agents/activity')}>View more</Btn>
          <Btn size="sm" variant="ghost" onClick={() => go('/settings?tab=notifications')}>Settings</Btn>
        </div>
      </div>
    </Pop>
  )
}

// Grouped by where they work (Shift-click and Esc belong to every list). ⇧D stays unlisted: it's the moderator's.
const SHORTCUTS: { group: string; keys: [string, string][] }[] = [
  { group: 'Navigation', keys: [
    ['⌘K or /', 'Ask or brief an agent'], ['G then D', 'Desk'], ['G then I', 'Inbox'], ['G then P', 'Publishing'], ['G then N', 'Insights'], ['G then L', 'Listening'],
    ['G then S', 'Strategy'], ['G then V', 'Video'], ['G then A', 'Agents'], ['G then Y', 'Agents › Activity'], ['G then B', 'Shared rules'], ['?', 'This help'],
  ] },
  { group: 'Desk & Focus', keys: [
    ['F', 'Process the Desk in Focus'], ['↑ / ↓ or J / K', 'Next / previous card'], ['A', 'Approve, or pick the recommended option'], ['1–9', 'Pick an option'],
    ['E', 'Edit (⌘↵ approves the edit)'], ['R then 1–4', 'Reject with a reason'], ['S then 1–4', 'Snooze'], ['T / N', 'Autonomy request: try for a week / not yet'],
    ['C', 'Ask Claire'], ['Z', 'Focus: undo the last decision'],
  ] },
  { group: 'Lists', keys: [['Shift-click', 'Select a range of rows'], ['Esc', 'Step back, or clear the selection'], ['⌘Z', 'Undo your last action']] },
]

function ShortcutHelp({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Keyboard shortcuts">
      <div className="stack lg">
        {SHORTCUTS.map(g => (
          <section key={g.group} aria-label={g.group}>
            <SectionHead as="h3" title={g.group} />
            <ul className="rows">
              {g.keys.map(([k, v]) => (
                <li key={k} className="row between py-2"><span className="muted">{v}</span><Kbd>{k}</Kbd></li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  )
}

function ThemeToggle() {
  const [theme, setTheme] = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <Btn variant="ghost" icon size="sm" aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`} onClick={() => setTheme(next)}>
      {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
    </Btn>
  )
}
