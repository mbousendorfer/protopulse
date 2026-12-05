import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Clock } from 'lucide-react'
import { useNow, useStore } from '../../app/store'
import { hhmm } from '../../app/time'
import { Btn, Meter, Pill, SectionHead, TopicIcon } from '../../ui'
import type { AgentId } from '../../app/types'
import { ConnectModal } from '../onboarding/Connect'
import { WelcomeHead } from './widgets'
import { InfoPop } from '../../ui/More'
import { checklist, firstBriefAt, type CheckItem } from '../onboarding/day1'

/** Day 1 replaces the morning brief until the first one is written: who started, and when the brief lands. */
export function Welcome() {
  const { s } = useStore()
  const now = useNow()
  const started = s.setup.startedAt ?? now
  // The latest thing each agent did since it started.
  const first = (agent: string) => s.log.find(l => l.agent === agent && l.status === 'done' && !l.text.startsWith('You ') && l.at >= started - 60_000)
  const connected = s.setup.connected.length > 0
  const line = (id: AgentId) => {
    const p = s.setup.pending.find(x => x.agent === id)
    if (p && !first(id)?.text.startsWith('Found') && !first(id)?.text.startsWith('Wrote your first')) return `${p.label} at ${hhmm(p.at)}`
    const iris = s.setup.pending.find(x => x.id === 'iris')
    if (id === 'sage' && iris) return `Pillars and cadence at ${hhmm(iris.at)}, from your history`
    if (!connected && ['nova', 'echo'].includes(id)) return 'Needs an account'
    return first(id)?.text ?? (id === 'juno' ? 'Starts with your next YouTube video' : 'Starts working tonight')
  }
  return <WelcomeHead started={started} briefAt={firstBriefAt(started)} first={s.setup.first} line={line} />
}

/** Each step's icon, in the colour of the agent it wakes up. */
const STEP: Record<string, { agent: AgentId | 'claire'; topic: string }> = {
  connect: { agent: 'claire', topic: 'start' }, schedule: { agent: 'atlas', topic: 'plan' }, reply: { agent: 'nova', topic: 'reply' },
  report: { agent: 'iris', topic: 'report' }, playbook: { agent: 'sage', topic: 'playbook' },
}

/** What's left to set up: one compact row per step, only the next one open (what it takes, what it unlocks). Folds away. */
export function Checklist() {
  const { s, d } = useStore()
  const now = useNow(5000)
  const items = checklist(s, now)
  const done = items.filter(i => i.done).length
  const next = items.find(i => !i.done && i.action)
  const open = s.setup.checklistOpen
  const toggle = () => d({ type: 'setup/patch', patch: { checklistOpen: !open } })
  return (
    <section className="card desk-checklist" aria-labelledby="checklist-title">
      <SectionHead id="checklist-title" title={done === items.length ? 'You’re all set' : 'Getting started'} count={`${done} of ${items.length} done`}
        action={<>
          <Meter value={done} max={items.length} tone="ok" label="Steps done" />
          <Btn size="sm" variant="ghost" aria-expanded={open} aria-controls="checklist-items" onClick={toggle}>{open ? 'Hide steps' : 'Show steps'}</Btn>
        </>} />
      {open && <ol id="checklist-items" className="desk-steps">{items.map((i, n) => <Step key={i.id} i={i} n={n + 1} next={i === next} />)}</ol>}
    </section>
  )
}

function Step({ i, n, next }: { i: CheckItem; n: number; next: boolean }) {
  const nav = useNavigate()
  const [connecting, setConnecting] = useState(false)
  const run = () => {
    if (i.action?.connect) setConnecting(true)
    else if (i.action?.to) nav(i.action.to)
  }
  const step = STEP[i.id] ?? { agent: 'claire', topic: 'info' }
  return (
    <li className={`desk-step ${i.done ? 'done' : ''} ${next ? 'next' : ''}`}>
      <span className="desk-step-mark" aria-hidden>{i.done ? <Check size={12} /> : i.at ? <Clock size={12} /> : <span className="num">{n}</span>}</span>
      <TopicIcon agent={step.agent} topic={step.topic} size={24} />
      <div className="desk-step-text">
        <b>{i.label}</b><span className="sr-only">{i.done ? ' (done)' : ''}</span>
        {/* Only the next step says what it takes and what it unlocks; the others are one line. */}
        {next && <p className="muted">{i.detail}</p>}
        {next && i.unlocks && <p className="desk-step-unlocks"><b>Then:</b> {i.unlocks}</p>}
        {/* The other open steps keep what they take and unlock one click away. */}
        {!next && !i.done && <span><InfoPop label="More info"><div className="desk-step-pop"><p>{i.detail}</p>{i.unlocks && <p className="desk-step-unlocks"><b>Then:</b> {i.unlocks}</p>}</div></InfoPop></span>}
      </div>
      <div className="desk-step-act">
        {i.done ? <Pill tone="ok">Done</Pill>
          : i.action ? <Btn size="sm" variant={next ? 'primary' : 'secondary'} onClick={run}>{i.action.label}</Btn>
          : i.at ? <span className="faint t-sm">About {hhmm(i.at)}</span> : null}
      </div>
      {i.action?.connect && <ConnectModal open={connecting} onOpenChange={setConnecting} why="Your agents read and reply through it. Its history imports as soon as it’s connected." />}
    </li>
  )
}
