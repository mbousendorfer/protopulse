// The day timeline (Agorapulse: Day timeline): one day's posts and notes, and Atlas's reading of it.
import type { State } from '../../app/state'
import type { Network } from '../../app/types'
import { DAY, hhmm } from '../../app/time'
import { NETWORK_LABEL } from '../../data/agents'
import { BEST_SLOT, type Post } from '../../data/publishing'
import { targetsOf } from '../strategy/slice'
import { waitsFor } from './approvals'
import { CAP } from './guards'
import { recommendNetwork } from './ideasModel'
import { notesOn, startOfDay } from './notes'

const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`
const k = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `${n}`)

export const postsOn = (s: State, day: number): Post[] => s.publishing.posts.filter(p => p.at >= day && p.at < day + DAY).sort((a, b) => a.at - b.at)

/** What a post waits for, said in a few words, or nothing. */
function pending(s: State, p: Post): string | undefined {
  if (p.status === 'failed') return `the ${NETWORK_LABEL[p.network]} post failed`
  if (p.status === 'paused') return `the ${NETWORK_LABEL[p.network]} post is paused`
  if (p.status === 'unapproved') return `the ${NETWORK_LABEL[p.network]} post is with Claire`
  if (p.status === 'needs') return `the ${NETWORK_LABEL[p.network]} post needs ${waitsFor(s, p) ?? 'your approval'}`
  if (p.status === 'draft') return `the ${NETWORK_LABEL[p.network]} draft isn’t scheduled`
}

/**
 * Atlas's reading of a day, from the state only: how many posts on which networks, what waits for Sam,
 * what Atlas changed, a network at its daily cap, or the slot it recommends on an empty day.
 * `idea`: the network Atlas would fill, when the day has room.
 */
export function dayReading(s: State, day: number, now: number): { text: string; idea?: Network } {
  day = startOfDay(day)
  const posts = postsOn(s, day)
  const quiet = notesOn(s.publishing.notes ?? [], day).find(n => n.quiet)
  if (quiet) return { text: `Quiet day: “${quiet.text}”. Atlas keeps it empty${posts.length ? `, ${plural(posts.length, 'post')} still on it` : ''}.` }
  const past = day + DAY <= now
  const idea = past ? undefined : recommendNetwork(s.publishing.posts, day, now, targetsOf(s)) ?? undefined
  if (!posts.length) return past
    ? { text: 'Nothing went out this day.' }
    : { text: idea ? `Nothing planned. ${NETWORK_LABEL[idea]}’s best slot is ${BEST_SLOT[idea].time}.` : 'Nothing planned.', idea }

  const counts = [...posts.reduce((m, p) => m.set(p.network, (m.get(p.network) ?? 0) + 1), new Map<Network, number>())]
  const parts = [`${plural(posts.length, 'post')}: ${counts.map(([n, c]) => `${c} ${NETWORK_LABEL[n]}`).join(', ')}.`]
  const reach = posts.reduce((n, p) => n + (p.status === 'published' ? p.stats?.reach ?? 0 : 0), 0)
  if (reach) parts.push(`${k(reach)} reach from what’s published.`)
  const waits = posts.map(p => pending(s, p)).filter((x): x is string => !!x)
  if (waits.length) parts.push(`${waits.length > 1 ? `${waits.length} need you: ` : ''}${waits.join('; ')}.`.replace(/^./, c => c.toUpperCase()))
  const moved = posts.find(p => /^Moved from \S+ to \S+ by Atlas/.test(p.note ?? ''))
  if (moved) parts.push(`Atlas moved the ${NETWORK_LABEL[moved.network]} post to ${hhmm(moved.at)}.`)
  const full = counts.find(([, c]) => c >= CAP)
  if (full && !past) parts.push(`${NETWORK_LABEL[full[0]]} is full: ${CAP} posts is Atlas’s daily limit.`)
  else if (idea) parts.push(`Room for ${NETWORK_LABEL[idea]} at ${BEST_SLOT[idea].time}.`)
  return { text: parts.join(' '), idea: full ? undefined : idea }
}

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
/** The day a sentence names ("today", "tomorrow", "saturday": the next one, today included), as a start of day. */
export function dayNamed(t: string, now: number): number | undefined {
  const today = startOfDay(now)
  if (/\btoday|tonight\b/.test(t)) return today
  if (/\btomorrow\b/.test(t)) return startOfDay(today + DAY + 3_600_000)
  const w = WEEKDAYS.findIndex(d => new RegExp(`\\b${d}\\b`).test(t))
  if (w < 0) return
  const ahead = (w - new Date(now).getDay() + 7) % 7
  return startOfDay(today + ahead * DAY + 3_600_000)
}
