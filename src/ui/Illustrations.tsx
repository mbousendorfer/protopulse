import type { ReactNode } from 'react'
import type { AgentId } from '../app/types'
import { AgentAvatar } from './Avatar'
import './illustrations.css'

// Schemes (brandbook deskmates §8): abstract diagrams of what the team does, on a flat stage.
// No landscapes, no characters, no faces. An agent colour only says who drew a line.

const TEAM: AgentId[] = ['nova', 'atlas', 'iris', 'echo', 'sage', 'juno', 'vega']
const STAGE = 'var(--void)'
const SKEL = 'var(--lift-2)'
const LINE = 'var(--line)'

type Svg = { label?: string; viewBox: string; children: ReactNode; className?: string }
const Scene = ({ label, viewBox, children, className }: Svg) => (
  <svg viewBox={viewBox} width="100%" className={`scene ${className ?? ''}`} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
    {children}
  </svg>
)

/** A tile placed in a scheme, centred on (x, y). */
const Tile = ({ a, x, y, s = 28 }: { a: AgentId | 'claire'; x: number; y: number; s?: number }) => (
  <svg x={x - s / 2} y={y - s / 2} width={s} height={s} viewBox="0 0 40 40" overflow="visible"><AgentAvatar agent={a} size={40} /></svg>
)

/** A card skeleton: a hairline frame and grey-10 text lines. */
const Card = ({ x, y, w, h, lines = 3 }: { x: number; y: number; w: number; h: number; lines?: number }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx="8" fill="var(--panel)" stroke={LINE} />
    {Array.from({ length: lines }, (_, i) => <rect key={i} x={x + 10} y={y + 12 + i * 10} width={i ? w * 0.5 : w - 20} height="4" rx="2" fill={SKEL} />)}
  </g>
)

/** Morning brief: the team's overnight work flows into one card for you. */
export function BriefScene(_: { hour: number }) {
  return (
    <Scene viewBox="0 0 240 140" label="The team's overnight work, gathered into one brief">
      <rect width="240" height="140" rx="8" fill={STAGE} />
      {TEAM.map((a, i) => {
        const y = 18 + i * 21
        return <g key={a}><path d={`M44 ${y} C 100 ${y}, 110 70, 148 70`} stroke={`var(--a-${a})`} strokeWidth="2" fill="none" strokeLinecap="round" /><Tile a={a} x={30} y={y} s={18} /></g>
      })}
      <Card x={148} y={44} w={76} h={52} />
    </Scene>
  )
}

/** Nothing needs you: every line has landed, your approval ring is closed. */
export function AllClearScene() {
  return (
    <Scene viewBox="0 0 220 130" label="Every agent's work is done; nothing needs you">
      <rect width="220" height="130" rx="8" fill={STAGE} />
      {TEAM.map((a, i) => <Tile key={a} a={a} x={35 + i * 30} y={34} s={22} />)}
      <circle cx="110" cy="88" r="22" fill="none" stroke="var(--a-claire)" strokeWidth="2" />
      <path d="M100 88.5l6.5 6.5 13-13.5" stroke="var(--a-claire)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Scene>
  )
}

export type EmptyKind = 'search' | 'tray' | 'calendar' | 'quiet'

/** Small, grey scheme for empty states: no agent owns an empty list. */
export function EmptyScene({ kind = 'quiet' }: { kind?: EmptyKind }) {
  return (
    <Scene viewBox="0 0 160 110" className="empty-scene">
      <rect width="160" height="110" rx="8" fill={STAGE} />
      {kind === 'search' && <>
        <Card x={34} y={30} w={72} h={44} />
        <circle cx="112" cy="70" r="12" fill="none" stroke="var(--ink-2)" strokeWidth="2" />
        <path d="M121 79l8 8" stroke="var(--ink-2)" strokeWidth="2" strokeLinecap="round" />
      </>}
      {kind === 'tray' && <>
        <Card x={44} y={22} w={72} h={30} lines={2} />
        <Card x={36} y={44} w={88} h={40} />
      </>}
      {kind === 'calendar' && <>
        <rect x="42" y="22" width="76" height="66" rx="8" fill="var(--panel)" stroke={LINE} />
        <path d="M42 38h76" stroke={LINE} />
        {[0, 1, 2, 3].map(c => [0, 1, 2].map(r => <rect key={`${c}${r}`} x={52 + c * 16} y={46 + r * 13} width="8" height="6" rx="2" fill={SKEL} />))}
      </>}
      {kind === 'quiet' && <>
        <Card x={38} y={30} w={84} h={50} />
        <circle cx="118" cy="78" r="10" fill="var(--panel)" stroke="var(--ink-2)" strokeWidth="2" />
        <path d="M113.5 78.5l3 3 5.5-6" stroke="var(--ink-2)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </>}
    </Scene>
  )
}

/** Sign-up: the seven agents in department order, each reporting to you. */
export function TrailScene() {
  return (
    <Scene viewBox="0 0 320 220" label="Seven agents, each reporting to you" className="trail-scene">
      <rect width="320" height="220" rx="12" fill={STAGE} />
      <rect x="136" y="34" width="48" height="26" rx="13" fill="var(--panel)" stroke={LINE} />
      <rect x="148" y="45" width="24" height="4" rx="2" fill="var(--ink-2)" />
      {TEAM.map((a, i) => {
        const x = 28 + i * 44
        return (
          <g key={a} className="trail-stop" style={{ animationDelay: `${120 + i * 30}ms` }}>
            <path d={`M160 60 C 160 100, ${x} 100, ${x} 136`} stroke={`var(--a-${a})`} strokeWidth="2" fill="none" strokeLinecap="round" />
            <Tile a={a} x={x} y={156} s={36} />
          </g>
        )
      })}
    </Scene>
  )
}

/** The agent's profile stage: its tile on its wash, nothing else. */
export function AgentScene({ agent }: { agent: AgentId }) {
  return (
    <div className="agent-scene" role="img" aria-label={`${agent[0].toUpperCase()}${agent.slice(1)}`}>
      <Scene viewBox="0 0 240 160"><rect width="240" height="160" rx="12" fill={`var(--a-${agent}-wash)`} /></Scene>
      <span className="agent-scene-avatar"><AgentAvatar agent={agent} size={96} /></span>
    </div>
  )
}
