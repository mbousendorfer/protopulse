import type { AgentId } from '../app/types'

type Who = AgentId | 'claire'

/* The agent marks from the brandbook (deskmates shared/marks, 24u grid): one solid core + one 2u detail.
   No face, no limbs. Claire is human: line only, grey, never in the team row. */
const MARKS: Record<Who, { fill?: string; stroke?: string }> = {
  nova: { fill: 'M8 4H16A5 5 0 0 1 21 9V12A5 5 0 0 1 16 17H11.2L7.3 20.4C6.65 20.95 5.7 20.5 5.75 19.65L5.95 16.4A5 5 0 0 1 3 12V9A5 5 0 0 1 8 4ZM6.5 10.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0ZM10.5 10.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0ZM14.5 10.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z' },
  atlas: { fill: 'M20 3.05C20.8 2.8 21.25 3.25 20.95 4.05L16.1 17.25C15.85 17.95 14.9 18 14.6 17.3L12.1 11.9 6.75 9.45C6.05 9.15 6.1 8.2 6.85 7.95Z', stroke: 'M3.5 20.5C4.25 17 6.5 14.75 9.75 14.25' },
  iris: { fill: 'M2.5 12a9.5 9.5 0 1 1 19 0a9.5 9.5 0 1 1 -19 0ZM4.91 10.49L4.91 10.49A1 1 0 0 0 6.86 10.91A5.25 5.25 0 0 1 11.63 6.76A1 1 0 0 0 11.49 4.77A7.25 7.25 0 0 0 4.91 10.49Z' },
  echo: { fill: 'M9.5 12a2.5 2.5 0 1 1 5 0a2.5 2.5 0 1 1 -5 0ZM5.5 12a6.5 6.5 0 1 1 13 0a6.5 6.5 0 1 1 -13 0ZM7.5 12a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0ZM1.5 12a10.5 10.5 0 1 1 21 0a10.5 10.5 0 1 1 -21 0ZM3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0Z' },
  sage: { fill: 'M7 17C7 9.5 11.5 4 20.5 3.5C20 12.5 14.5 17 7 17ZM10.71 14.71L16.21 9.21A1 1 0 0 0 14.79 7.79L9.29 13.29A1 1 0 0 0 10.71 14.71Z', stroke: 'M3.5 20.5L8 16' },
  juno: { fill: 'M9.5 8.6C9.5 7.85 10.3 7.4 10.95 7.8L16.6 11.2C17.2 11.57 17.2 12.43 16.6 12.8L10.95 16.2C10.3 16.6 9.5 16.15 9.5 15.4Z', stroke: 'M3 8V5.5A2.5 2.5 0 0 1 5.5 3H8M16 3H18.5A2.5 2.5 0 0 1 21 5.5V8M21 16V18.5A2.5 2.5 0 0 1 18.5 21H16M8 21H5.5A2.5 2.5 0 0 1 3 18.5V16' },
  // Provisional: not in the brandbook yet (design-plans/agent-depth/vega-brand-patch.md). Solid cone + one 2u sound line.
  vega: { fill: 'M4 9.5A1.5 1.5 0 0 1 5.5 8H9L15.6 4.7C16.27 4.37 17 4.85 17 5.6V18.4C17 19.15 16.27 19.63 15.6 19.3L9 16H5.5A1.5 1.5 0 0 1 4 14.5Z', stroke: 'M20.5 9.5V14.5' },
  claire: { stroke: 'M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18ZM8 12.25L10.75 15L16 9.5' },
}

/** The agent's mark. Default: on its wash tile (40u, 25% radius, mark 24u centred), base colour.
 *  `mono`: the bare mark in the agent's ink, for 16px inline use beside the name. Token-driven, follows the theme. */
export function AgentAvatar({ agent, size = 28, title, mono }: { agent: Who; size?: number; title?: string; mono?: boolean }) {
  const m = MARKS[agent]
  const c = mono ? `var(--a-${agent}-ink)` : `var(--a-${agent})`
  const glyph = (
    <>
      {m.fill && <path className="mark-core" d={m.fill} fill={c} fillRule="evenodd" />}
      {m.stroke && <path className="mark-detail" pathLength={1} d={m.stroke} stroke={c} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
    </>
  )
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true as const }
  if (mono) return <svg width={size} height={size} viewBox="0 0 24 24" {...a11y}>{glyph}</svg>
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" {...a11y}>
      <rect width="40" height="40" rx="10" fill={`var(--a-${agent}-wash)`} />
      <g transform="translate(8 8)">{glyph}</g>
    </svg>
  )
}
