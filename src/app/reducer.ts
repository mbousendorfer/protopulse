import type { State, Preset } from './state'
import { initialState } from './state'
import type { AgentId, Autonomy, Decision, Flagged, Handoff, ThreadMsg } from './types'
import { DAY, MIN, startClock } from './time'
import {
  actionOf, addRule, agentOf, logAndNotify, now, pronoun, notify, pushHandoff, pushLog, removeHandoff, setAutonomy, track, uid, updateHandoff,
} from './core'
import { CLAIRE } from '../data/script'
import { levelFor } from '../data/agents'
import { registry, scriptEvents } from './agents-registry'
import { reduceInbox, type InboxAction } from '../features/inbox/slice'
import { reducePublishing, type PublishingAction } from '../features/publishing/slice'
import { reduceInsights, type InsightsAction } from '../features/insights/slice'
import { reduceListening, type ListeningAction } from '../features/listening/slice'
import { reduceStrategy, type StrategyAction } from '../features/strategy/slice'
import { reducePlaybook, type PlaybookAction } from '../features/playbook/slice'
import { deliverFollowUps, reduceChats, type ChatsAction } from '../features/chats/slice'
import { reduceVideo, type VideoAction } from '../features/video/slice'
import { reduceAds, type AdsAction } from '../features/ads/slice'
import { reduceSetup, type SetupAction } from '../features/onboarding/slice'
import { reduceAdmin, type AdminAction } from '../features/settings/slice'
import { approverOf } from '../features/settings/team'
import { reduceLibrary, type LibraryAction } from '../features/library/slice'
import { deliverDue } from '../features/onboarding/day1'

export type CoreAction =
  /** `notice`: settled outside the Desk (Agents, Shared rules): the decision's journal line gets 10 min of Undo and its notice shows in the dock. */
  | { type: 'core/resolve'; id: string; decision: Decision; ms?: number; notice?: string }
  | { type: 'core/bulk'; ids: string[]; decision?: Decision; snooze?: { until: number; label: string }; claire?: boolean; summary: string; agent: AgentId }
  | { type: 'core/snooze'; id: string; until: number; label: string }
  | { type: 'core/takeBack'; id: string }
  | { type: 'core/askClaire'; id: string; note?: string }
  | { type: 'core/thread'; id: string; text: string }
  | { type: 'core/acceptRule'; id: string; msg: string }
  | { type: 'core/editDraft'; id: string; text: string }
  | { type: 'core/undo'; id: string }
  | { type: 'core/redo'; id: string }
  | { type: 'core/autonomy'; agent: AgentId; action: string; level: Autonomy }
  | { type: 'core/preset'; agent: AgentId; preset: 'cautious' | 'balanced' | 'autonomous' }
  | { type: 'core/agentStatus'; agent: AgentId; status: 'on' | 'paused'; until?: string }
  | { type: 'core/guardrail'; agent: AgentId; id: string; value: string }
  | { type: 'core/guardrailAdd'; agent: AgentId; label: string; value: string }
  | { type: 'core/guardrailDelete'; agent: AgentId; id: string }
  | { type: 'core/fire'; eventId?: string }
  | { type: 'core/heartbeat' }
  | { type: 'core/engine'; live?: boolean; cadence?: number }
  | { type: 'core/skipDay' }
  | { type: 'core/advance'; minutes: number }
  | { type: 'core/reset'; preset?: Preset; onboarding?: boolean }
  | { type: 'core/onboarded' }
  | { type: 'core/dropNotice' }
  /** The pointer or the focus is on the notice: its 10 seconds stop running until it leaves. */
  | { type: 'core/holdNotice'; on: boolean }
  /**
   * A change of yours that the feature reducer doesn't journal itself (delete a rule, a view, a chat…): `do` runs,
   * one journal line says `text`, undoable 10 min by replaying `undo`, and its notice shows in the dock.
   */
  | { type: 'core/do'; do: Action; undo: Action[]; text: string; agent: AgentId; link?: string }
  | { type: 'core/briefRead'; read: boolean }
  | { type: 'core/unfresh' }
  | { type: 'core/track'; kind: string; detail?: Record<string, unknown> }
  | { type: 'core/clearTracker' }
  | { type: 'core/hydrate'; state: State }
  | { type: 'core/restore'; handoff: Handoff }

declare module './types' {
  interface LogEntry {
    /** Actions that put back what this entry did (core/do). */
    undoWith?: Action[]
  }
}

export type Action = CoreAction | InboxAction | PublishingAction | InsightsAction | ListeningAction | StrategyAction | PlaybookAction | ChatsAction | SetupAction | VideoAction | AdminAction | LibraryAction | AdsAction

const QUIET = new Set(['core/heartbeat', 'core/track', 'core/dropNotice', 'core/holdNotice', 'core/unfresh', 'core/hydrate', 'core/clearTracker'])

export function reducer(s: State, a: Action): State {
  const next = reduceAll(s, a)
  if (QUIET.has(a.type) || next === s) return next
  const { type, ...detail } = a as { type: string } & Record<string, unknown>
  return track(next, type, detail)
}

function reduceAll(s: State, a: Action): State {
  if (a.type.startsWith('inbox/')) return reduceInbox(s, a as InboxAction)
  if (a.type.startsWith('publishing/')) return reducePublishing(s, a as PublishingAction)
  if (a.type.startsWith('insights/')) return reduceInsights(s, a as InsightsAction)
  if (a.type.startsWith('listening/')) return reduceListening(s, a as ListeningAction)
  if (a.type.startsWith('strategy/')) return reduceStrategy(s, a as StrategyAction)
  if (a.type.startsWith('playbook/')) return reducePlaybook(s, a as PlaybookAction)
  if (a.type.startsWith('video/')) return reduceVideo(s, a as VideoAction)
  if (a.type.startsWith('ads/')) return reduceAds(s, a as AdsAction)
  if (a.type.startsWith('chats/')) return reduceChats(s, a as ChatsAction, resolve)
  if (a.type.startsWith('setup/')) return reduceSetup(s, a as SetupAction, initialState)
  if (a.type.startsWith('admin/')) return reduceAdmin(s, a as AdminAction)
  if (a.type.startsWith('library/')) return reduceLibrary(s, a as LibraryAction)
  return reduceCore(s, a as CoreAction)
}

/** Text of a flagged draft, flags removed. */
export const plain = (parts: Flagged[]) => parts.map(p => (typeof p === 'string' ? p : p.text)).join('')

function verb(d: Decision, h: Handoff): { text: string; status: 'approved' | 'edited' | 'rejected' | 'done' } {
  switch (d.kind) {
    case 'approve': return { text: d.edited ? `${h.title}: approved with your edits` : `${h.title}: approved`, status: d.edited ? 'edited' : 'approved' }
    case 'reject': return { text: `${h.title}: rejected${d.reason ? ` (${d.reason})` : ''}`, status: 'rejected' }
    case 'option': return { text: `${h.title}: ${d.option}`, status: 'approved' }
    case 'answer': return { text: `${h.title}: ${d.text}`, status: 'approved' }
    case 'trial': return { text: `${h.title}: trial for a week`, status: 'approved' }
  }
}

/**
 * What an agent decides alone once its action is on Act: approve, or pick the option it recommends.
 * A choice it never recommended, missing information and promotions stay with Sam.
 */
export function actDecision(h: Handoff): Decision | undefined {
  if (h.kind === 'promotion' || h.kind === 'info' || h.field) return
  if (!h.options) return { kind: 'approve' }
  const index = h.options.findIndex(o => o.recommended)
  return index < 0 ? undefined : { kind: 'option', option: h.options[index].label, index }
}

/**
 * Change one action's level. Moving to Act has the agent do its pending Desk cards for that action, through the same
 * path as Sam's approval (every agent's onResolve, the journal, a real Undo). The others stay on the Desk.
 */
function setLevel(s: State, agent: AgentId, action: string, level: Autonomy, why = 'You switched this action to Act'): State {
  let next = setAutonomy(s, agent, action, level)
  if (next === s || level !== 'act') return next
  for (const h of s.handoffs) {
    if (h.action !== action || h.lane) continue
    const d = actDecision(h)
    if (d) next = resolve(next, h.id, d, { act: why })
  }
  return next
}

/** Undo what a Desk decision changed outside the card: autonomy moves and Playbook rules added from it. */
function reverseDecision(s: State, h: Handoff): State {
  let next = s
  if (h.kind === 'promotion' && h.promote) {
    next = setLevel(next, h.agent, h.promote.action, h.promote.from, 'You undid this decision')
    next = { ...next, agents: next.agents.map(ag => ag.id !== h.agent ? ag : { ...ag, actions: ag.actions.map(x => x.id === h.promote!.action ? { ...x, trialUntil: undefined, trialFrom: undefined } : x) }) }
  }
  const drop = (r: { text: string; origin?: string }) =>
    (!!h.proposal && r.text === h.proposal.text) || (h.kind === 'info' && r.text.startsWith(`${h.field?.label ?? h.topic}: `) && !!r.origin?.startsWith('Your answer'))
  return { ...next, playbook: { ...next.playbook, rules: next.playbook.rules.filter(r => !drop(r)) } }
}

/** Settle a Desk card. `act`: the agent did it alone (on Act), with this reason; it stays off Sam's done list. */
export function resolve(s: State, id: string, d: Decision, opts: { quiet?: boolean; ms?: number; act?: string } = {}): State {
  const h = s.handoffs.find(x => x.id === id)
  if (!h) return s
  let next = removeHandoff(s, id)

  if (h.kind === 'promotion' && h.promote) {
    const { action, to, from } = h.promote
    const label = actionOf(s, h.agent, action)?.label ?? action
    if (d.kind === 'approve' || d.kind === 'trial') {
      next = setLevel(next, h.agent, action, to, `You moved “${label}” to ${to}`)
      if (d.kind === 'trial') next = { ...next, agents: next.agents.map(ag => ag.id !== h.agent ? ag : { ...ag, actions: ag.actions.map(x => x.id === action ? { ...x, trialUntil: now(s) + 7 * DAY, trialFrom: from } : x) }) }
    }
  }

  if (h.proposal && d.kind === 'approve') {
    next = addRule(next, { kind: 'dont', text: h.proposal.text, agents: h.proposal.agents, origin: `Learned from your edits · ${agentOf(s, h.agent).name}` })
  }

  const dm: Decision = opts.act ? { ...d, act: true } : d
  for (const m of registry()) if (m.onResolve) next = m.onResolve(next, h, dm)

  // An answer to "missing info" becomes a Playbook fact, so the agent never asks twice.
  if (h.kind === 'info' && d.kind === 'answer') {
    next = addRule(next, { kind: 'fact', text: `${h.field?.label ?? h.topic}: ${d.text}`, agents: [h.agent], origin: `Your answer to ${agentOf(s, h.agent).name}` })
  }

  if (opts.act) return pushLog(next, { agent: h.agent, text: `Handled on ${pronoun(h.agent)} own: ${h.title}`, status: 'done', bell: 'auto', reason: opts.act, link: h.link, undoMinutes: 30, restore: [h] })
  const v = verb(d, h)
  next = { ...next, desk: { done: [{ id: h.id, title: h.title, text: doneText(d, h), at: now(s), ms: opts.ms, h }, ...next.desk.done.filter(x => x.id !== h.id)] } }
  if (opts.quiet) return next
  return pushLog(next, { agent: h.agent, text: v.text, status: v.status, reason: 'Your call from the Desk', link: h.link, undoMinutes: d.kind === 'reject' ? undefined : 10, restore: [h] })
}

/** Short line shown on a done row. */
function doneText(d: Decision, h: Handoff) {
  if (h.kind === 'promotion') return d.kind === 'reject' ? 'Kept as is' : d.kind === 'trial' ? 'Trial for a week' : `Moved to ${h.promote?.to}`
  if (h.kind === 'news') return d.kind === 'reject' ? 'Noted' : h.cta?.label ?? 'Done'
  switch (d.kind) {
    case 'approve': return h.proposal ? 'Rule added' : h.preview?.type === 'reply' ? (d.edited ? 'Sent with your edits' : 'Reply sent') : h.preview?.type === 'post' ? 'Scheduled' : 'Approved'
    case 'reject': return `Rejected${d.reason ? ` · ${d.reason}` : ''}`
    case 'option': return d.option
    case 'answer': return `Answered: ${d.text}`
    case 'trial': return 'Trial for a week'
  }
}

/** Which Desk group a card belongs to. */
export function groupOf(h: Handoff): 'need' | 'look' | 'good' {
  if (h.group) return h.group
  if (h.kind === 'news') return 'good'
  if (h.kind === 'alert' || /^(Competitor|Trend|Anomaly|Negative spike)$/.test(h.topic)) return 'look'
  return 'need'
}

/** Fire one scripted event: a Desk card, or a journal entry if the agent is on Act for that action. */
function fire(s: State, eventId?: string): State {
  const script = scriptEvents()
  const ev = script[eventId ? script.findIndex(e => e.id === eventId) : s.engine.cursor % script.length]
  if (!ev) return s
  let next: State = eventId ? s : { ...s, engine: { ...s.engine, cursor: s.engine.cursor + 1 } }
  // A Day 1 workspace has no history: no promotion earned, no rule learned, no campaign running.
  if (ev.history && s.phase === 'day1' && !eventId) return next
  // Custom events (Atlas ideas, Juno videos…) do their own thing.
  if (ev.run) return ev.run(next, !!eventId)
  if (!ev.handoff) return next
  // Never raise the same thing twice: skip it if it's already on the Desk or was settled since the brief.
  const handoff = ev.handoff
  const seen = next.handoffs.some(h => h.ref === ev.id || h.title === handoff.title) || next.desk.done.some(x => x.title === handoff.title)
  if (seen && !eventId) {
    // Once the script has played, the feed keeps the day alive with quiet work done alone.
    if (!ev.auto) return next
    return next.log.some(l => l.text === ev.auto!.text) ? next : pushLog(next, { agent: handoff.agent, text: ev.auto.text, reason: ev.auto.reason, status: 'done', undoMinutes: 10, link: ev.auto.link })
  }
  const agent = agentOf(next, handoff.agent)
  if (agent.status !== 'on' && !eventId) return next
  const level = actionOf(next, agent.id, handoff.action)?.autonomy
  if (!ev.always && level === 'act' && ev.auto) {
    // Work done alone shows up in the Live feed and the journal, without interrupting. Once is enough.
    if (next.log.some(l => l.text === ev.auto!.text)) return next
    return pushLog(next, { agent: agent.id, text: ev.auto.text, reason: ev.auto.reason, status: 'done', undoMinutes: 10, link: ev.auto.link })
  }
  // New cards land in Your day quietly, urgent ones included (PROMPT §5): the Desk ranks them.
  return pushHandoff(next, { ...structuredClone(handoff), ref: handoff.ref ?? ev.id, proposal: ev.rule })
}

const AGENT_REPLY = (h: Handoff, text: string): ThreadMsg => ({ id: uid('m'), from: 'agent', text, at: h.at })

function threadReply(s: State, h: Handoff, input: string): { msg: ThreadMsg; patch?: Partial<Handoff>; claire?: boolean } {
  const t = input.toLowerCase().trim()
  const name = agentOf(s, h.agent).name
  const base = { id: uid('m'), from: 'agent' as const, at: now(s) }
  const draft = h.preview && (h.preview.type === 'reply' ? h.preview.draft : h.preview.type === 'post' ? h.preview.text : undefined)
  const setDraft = (text: string): Partial<Handoff> | undefined => {
    if (!h.preview) return
    if (h.preview.type === 'reply') return { preview: { ...h.preview, draft: [text] } }
    if (h.preview.type === 'post') return { preview: { ...h.preview, text: [text] } }
  }

  if (/claire/.test(t)) return { msg: { ...base, text: 'Sent to Claire. I’ll move the card to “Waiting on Claire” and tell you when she answers.' }, claire: true }
  if (/^why|reason|how come|explain/.test(t)) {
    const rules = h.rules?.length ? ` I applied ${h.rules.map(r => `“${r}”`).join(' and ')} from the Playbook.` : ''
    return { msg: { ...base, text: `${h.why}${rules} I’m ${h.confidence}% confident. ${h.confidence < 75 ? 'The marked passages are where I’m least sure.' : ''}`.trim() } }
  }
  const never = t.match(/^(?:please )?(?:don['’]?t|do not|never|stop|no more)\s+(.+?)[.!]?$/)
  if (never) {
    const rule = `Never ${never[1].replace(/^(?:ever )?/, '').replace(/\byou\b/g, 'we')}`
    return { msg: { ...base, text: `Understood. I’ll stop doing that here. Should I make it a Playbook rule so every agent follows it? “${rule}”`, rule } }
  }
  const instead = t.match(/^(?:use|say|write)\s+(.+?)\s+instead/)
  if (instead && draft) {
    return { msg: { ...base, text: `Done, I used “${instead[1]}” in the draft.` }, patch: setDraft(plain(draft).replace(/\.$/, '') + ` — ${instead[1]}.`) }
  }
  if (/short|concise|trim/.test(t) && draft) {
    const sentences = plain(draft).split(/(?<=[.!?])\s+/)
    const shorter = sentences.slice(0, Math.max(1, Math.ceil(sentences.length / 2))).join(' ')
    return { msg: { ...base, text: `Shorter version is in the draft: ${shorter.length} characters instead of ${plain(draft).length}.` }, patch: setDraft(shorter) }
  }
  if (/warm|friendl|kind/.test(t) && draft) {
    return { msg: { ...base, text: 'Warmer version is in the draft.' }, patch: setDraft(plain(draft).replace(/^(\w[^,]*),/, '$1, thanks for telling us,').replace(/Sorry\./, 'We’re really sorry.')) }
  }
  if (/formal|professional/.test(t) && draft) {
    return { msg: { ...base, text: 'More formal version is in the draft.' }, patch: setDraft(plain(draft).replace(/[🏕️😕🌿]/gu, '').replace(/Sorry\./, 'Please accept our apologies.').replace(/isn’t/g, 'is not').replace(/won’t/g, 'will not')) }
  }
  if (/source|data|number|proof/.test(t)) {
    return { msg: { ...base, text: h.preview?.type === 'metric' ? `${h.preview.label}: ${h.preview.value} (${h.preview.delta}). Source: native ${h.agent === 'iris' ? 'analytics' : 'listening'} data, refreshed at ${new Date(h.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}.` : `I used the conversation, the order history and the Playbook facts. Nothing else.` } }
  }
  return { msg: { ...base, text: `I’m not sure what you mean. I can explain why I raised this, make the draft shorter, warmer or more formal, use other words, or turn a “don’t…” into a Playbook rule for ${name} and the team.` } }
}

/** A scenario keeps the Desk cards the agents list for it and fires their events. Busy keeps everything. */
function applyPreset(s: State, p: Preset): State {
  if (p === 'busy') return s
  const keep = registry().flatMap(m => m.presets?.[p]?.keep ?? [])
  let next: State = { ...s, handoffs: s.handoffs.filter(h => keep.includes(h.id)) }
  for (const id of registry().flatMap(m => m.presets?.[p]?.fire ?? [])) next = fire(next, id)
  return { ...next, handoffs: next.handoffs.map(h => ({ ...h, fresh: false })), notice: undefined }
}

function reduceCore(s: State, a: CoreAction): State {
  switch (a.type) {
    case 'core/resolve': {
      const next = resolve(s, a.id, a.decision, { ms: a.ms })
      const l = next.log[0]
      if (!a.notice || next === s || !l?.restore?.some(h => h.id === a.id)) return next
      const log = l.undoUntil ? next.log : [{ ...l, undoUntil: now(s) + 10 * MIN }, ...next.log.slice(1)]
      return notify({ ...next, log }, a.notice, { undo: l.id })
    }

    case 'core/bulk': {
      const cards = s.handoffs.filter(h => a.ids.includes(h.id))
      if (!cards.length) return s
      let next = s
      for (const h of cards) {
        if (a.snooze) next = updateHandoff(next, h.id, { lane: 'snoozed', snoozedUntil: a.snooze.until })
        else if (a.claire) next = reduceCore(next, { type: 'core/askClaire', id: h.id })
        else if (a.decision) next = resolve(next, h.id, a.decision, { quiet: true })
      }
      next = pushLog(next, { agent: a.agent, text: a.summary, status: 'approved', reason: 'Your call from the Desk, in one go', undoMinutes: 10, restore: cards })
      return notify(next, a.summary, { undo: next.log[0].id })
    }

    case 'core/snooze': {
      const h = s.handoffs.find(x => x.id === a.id)
      if (!h) return s
      return pushLog(updateHandoff(s, a.id, { lane: 'snoozed', snoozedUntil: a.until }), { agent: h.agent, text: `${h.title}: snoozed until ${a.label}`, status: 'done', reason: 'Your call from the Desk' })
    }

    case 'core/askClaire': {
      const h = s.handoffs.find(x => x.id === a.id)
      // No approver yet (Day 1 without one, or her invitation still pending): nobody to ask.
      if (!h || approverOf(s).status !== 'active') return s
      const t = now(s)
      const wait = (30 + Math.round(Math.random() * 30)) * 1000
      const msg: ThreadMsg = { id: uid('m'), from: 'you', text: a.note ? `@Claire ${a.note}` : '@Claire can you take a look?', at: t }
      return updateHandoff(s, a.id, { lane: 'claire', claire: { askedAt: t, dueAt: t + wait }, thread: [...(h.thread ?? []), msg] })
    }

    case 'core/thread': {
      const h = s.handoffs.find(x => x.id === a.id)
      if (!h) return s
      const you: ThreadMsg = { id: uid('m'), from: 'you', text: a.text, at: now(s) }
      const r = threadReply(s, h, a.text)
      let next = updateHandoff(s, a.id, { ...r.patch, thread: [...(h.thread ?? [{ ...AGENT_REPLY(h, `${h.why}`), id: uid('m') }]), you, r.msg] })
      if (r.claire) next = reduceCore(next, { type: 'core/askClaire', id: a.id })
      return next
    }

    case 'core/acceptRule': {
      const h = s.handoffs.find(x => x.id === a.id)
      const m = h?.thread?.find(x => x.id === a.msg)
      if (!h || !m?.rule) return s
      let next = addRule(s, { kind: 'dont', text: m.rule, agents: [h.agent], origin: `From your conversation with ${agentOf(s, h.agent).name}` })
      next = updateHandoff(next, h.id, { thread: h.thread!.map(x => x.id === m.id ? { ...x, ruleAdded: true } : x).concat({ id: uid('m'), from: 'agent', at: now(s), text: `Added. I’ll follow “${m.rule}” from now on. You can pause or delete it in my Rules tab.` }) })
      return next
    }

    case 'core/editDraft': {
      const h = s.handoffs.find(x => x.id === a.id)
      if (!h?.preview) return s
      if (h.preview.type === 'reply') return updateHandoff(s, a.id, { preview: { ...h.preview, draft: [a.text] }, answer: a.text })
      if (h.preview.type === 'post') return updateHandoff(s, a.id, { preview: { ...h.preview, text: [a.text] }, answer: a.text })
      return s
    }

    case 'core/undo': {
      const l = s.log.find(x => x.id === a.id)
      if (!l || !l.undoUntil || l.undoUntil < now(s)) return s
      let next: State = { ...s, log: s.log.map(x => (x.id === a.id ? { ...x, status: 'undone' as const } : x)) }
      if (l.restore?.length) {
        const ids = new Set(l.restore.map(h => h.id))
        next = { ...next, handoffs: [...l.restore.map(h => ({ ...h, fresh: true, lane: undefined })), ...next.handoffs.filter(h => !ids.has(h.id))], desk: { done: next.desk.done.filter(x => !ids.has(x.id)) } }
        for (const h of l.restore) next = reverseDecision(next, h)
      }
      for (const x of l.undoWith ?? []) next = reduceAll(next, x)
      for (const m of registry()) if (m.onUndo) next = m.onUndo(next, l)
      return next.notice?.undo === a.id ? { ...next, notice: undefined } : next
    }

    case 'core/redo': {
      const l = s.log.find(x => x.id === a.id)
      if (!l || l.status !== 'undone') return s
      return { ...s, log: s.log.map(x => (x.id === a.id ? { ...x, status: 'redone' as const } : x)) }
    }

    case 'core/autonomy': {
      const next = setLevel(s, a.agent, a.action, a.level)
      const n = s.handoffs.filter(h => !next.handoffs.some(x => x.id === h.id)).length
      return n ? notify(next, `${n} card${n > 1 ? 's' : ''} left your Desk. ${agentOf(s, a.agent).name} handles ${n > 1 ? 'them' : 'it'} now.`, { link: { to: '/agents/activity', label: 'See in Activity' } }) : next
    }

    case 'core/preset': {
      const ag = agentOf(s, a.agent)
      let next = s
      for (const x of ag.actions) {
        if (x.locked) continue
        next = setLevel(next, a.agent, x.id, levelFor(x.risk, a.preset), `You set ${ag.name} to ${a.preset}`)
      }
      return next
    }

    case 'core/agentStatus': {
      const ag = agentOf(s, a.agent)
      const next = { ...s, agents: s.agents.map(x => (x.id === a.agent ? { ...x, status: a.status, pausedUntil: a.until } : x)) }
      return pushLog(next, { agent: a.agent, text: a.status === 'paused' ? `${ag.name} paused${a.until ? ` until ${a.until}` : ''}` : `${ag.name} is back on shift`, status: 'done', reason: 'You changed the shift' })
    }

    case 'core/guardrail':
      return { ...s, agents: s.agents.map(x => (x.id !== a.agent ? x : { ...x, guardrails: x.guardrails.map(g => (g.id === a.id ? { ...g, value: a.value } : g)) })) }

    case 'core/guardrailAdd':
      return { ...s, agents: s.agents.map(x => (x.id !== a.agent ? x : { ...x, guardrails: [...x.guardrails, { id: uid('g'), label: a.label, value: a.value }] })) }

    case 'core/guardrailDelete':
      return { ...s, agents: s.agents.map(x => (x.id !== a.agent ? x : { ...x, guardrails: x.guardrails.filter(g => g.id !== a.id) })) }

    case 'core/fire':
      return fire(s, a.eventId)

    case 'core/heartbeat': {
      const t = now(s)
      let next = s
      // Claire answers.
      for (const h of next.handoffs) {
        if (h.lane === 'claire' && h.claire && !h.claire.reply && h.claire.dueAt <= t) {
          const pool = CLAIRE[h.topic] ?? CLAIRE.default
          const r = pool[Math.floor(Math.random() * pool.length)]
          const msg: ThreadMsg = { id: uid('m'), from: 'claire', text: r.text, at: t }
          if (r.verdict === 'approve') {
            next = resolve(updateHandoff(next, h.id, { thread: [...(h.thread ?? []), msg] }), h.id, { kind: 'approve' })
            next = pushLog(next, { agent: h.agent, text: `Claire approved: ${h.title}`, status: 'approved', reason: r.text, bell: 'claire' })
          } else {
            next = updateHandoff(next, h.id, { lane: undefined, urgency: r.verdict === 'changes' ? 'urgent' : h.urgency, claire: { ...h.claire, reply: r.text, verdict: r.verdict }, thread: [...(h.thread ?? []), msg], fresh: true })
          }
        }
        if (h.lane === 'snoozed' && h.snoozedUntil && h.snoozedUntil <= t) next = updateHandoff(next, h.id, { lane: undefined, snoozedUntil: undefined, fresh: true })
      }
      // Trials ending.
      for (const ag of next.agents) for (const x of ag.actions) {
        if (x.trialUntil && x.trialUntil <= t && x.trialFrom) {
          next = setLevel(next, ag.id, x.id, x.trialFrom)
          next = pushLog(next, { agent: ag.id, text: `Trial week on “${x.label}” is over. Back to ${x.trialFrom}.`, status: 'done', reason: 'The trial you started ended' })
        }
      }
      // Agents coming back in a conversation.
      next = deliverFollowUps(next, t)
      // Day 1: what was announced with a delay (backfill, history import) lands when it's due.
      next = deliverDue(next, t)
      // Each agent's own clock: ideas expiring, videos processing…
      for (const m of registry()) if (m.tick) next = m.tick(next, t)
      // Proactive feed.
      if (next.engine.live && t >= next.engine.nextAt) {
        next = fire({ ...next, engine: { ...next.engine, nextAt: t + next.engine.cadence * 1000 } })
      }
      return next
    }

    case 'core/engine': {
      const live = a.live ?? s.engine.live
      const cadence = a.cadence ?? s.engine.cadence
      return { ...s, engine: { ...s.engine, live, cadence, nextAt: now(s) + cadence * 1000 } }
    }

    case 'core/advance': {
      // Moderator: move the clock forward, then let every agent's clock catch up at once.
      return reduceCore({ ...s, clock: startClock(now(s) + a.minutes * MIN) }, { type: 'core/heartbeat' })
    }

    case 'core/skipDay': {
      const t = now(s)
      const d = new Date(t)
      const tomorrow8 = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 8, 0).getTime()
      let next: State = { ...s, clock: startClock(tomorrow8), brief: { read: false, since: t }, handoffs: s.handoffs.map(h => ({ ...h, fresh: false })) }
      next = pushLog(next, { agent: 'iris', at: tomorrow8 - 60 * MIN, text: 'Wrote this morning’s brief', status: 'done' })
      next = pushLog(next, { agent: 'nova', at: tomorrow8 - 5 * 60 * MIN, text: 'Answered 14 questions overnight', reason: 'Product questions, set to Act', status: 'done' })
      for (let i = 0; i < 4; i++) next = { ...fire(next), engine: { ...next.engine, cursor: next.engine.cursor + 1 } }
      return { ...next, engine: { ...next.engine, nextAt: tomorrow8 + next.engine.cadence * 1000 }, notice: undefined }
    }

    case 'core/reset': {
      const fresh = { ...initialState(), tester: s.tester }
      if (a.onboarding) return { ...fresh, onboarded: false, engine: { ...fresh.engine, live: false } }
      return a.preset ? applyPreset(fresh, a.preset) : fresh
    }

    case 'core/onboarded': {
      return { ...initialState(), onboarded: true, tester: s.tester }
    }

    case 'core/dropNotice':
      return { ...s, notice: undefined }

    case 'core/do': {
      const next = reduceAll(s, a.do)
      return next === s ? s : logAndNotify(next, { agent: a.agent, text: a.text, status: 'done', reason: 'Your call', link: a.link, undoWith: a.undo })
    }

    case 'core/holdNotice': {
      const n = s.notice
      if (!n || (a.on ? n.held !== undefined : n.held === undefined)) return s
      const t = now(s)
      return { ...s, notice: a.on ? { ...n, held: Math.max(0, n.until - t) } : { ...n, until: t + n.held!, held: undefined } }
    }

    case 'core/briefRead':
      return { ...s, brief: { ...s.brief, read: a.read } }

    case 'core/unfresh':
      return s.handoffs.some(h => h.fresh) ? { ...s, handoffs: s.handoffs.map(h => (h.fresh ? { ...h, fresh: false } : h)) } : s

    case 'core/track': {
      // The getting-started list ticks pages off once you've been there.
      const path = String(a.detail?.path ?? '')
      const seen = a.kind === 'nav' && s.phase === 'day1' && ['/playbook', '/agents', '/agents/rules', '/insights', '/insights/explore'].includes(path) && !s.setup.seen.includes(path)
      return track(seen ? { ...s, setup: { ...s.setup, seen: [...s.setup.seen, path] } } : s, a.kind, a.detail)
    }

    case 'core/takeBack': {
      // Sam takes a card back from Claire's lane and decides himself.
      const h = s.handoffs.find(x => x.id === a.id)
      if (!h) return s
      return pushLog(updateHandoff(s, a.id, { lane: undefined, claire: undefined }), { agent: h.agent, text: `You took back “${h.title}” from Claire`, status: 'done', reason: 'You decide it yourself' })
    }
    case 'core/clearTracker':
      return { ...s, tester: [] }

    case 'core/hydrate':
      return a.state

    case 'core/restore': {
      // Undo of a Desk decision: the card comes back, the journal line is marked undone.
      const lastLog = s.log.find(l => l.text.startsWith(a.handoff.title) && l.status !== 'undone')
      const next = reverseDecision({ ...s, desk: { done: s.desk.done.filter(x => x.id !== a.handoff.id) }, handoffs: [{ ...a.handoff, fresh: true, lane: undefined }, ...s.handoffs.filter(h => h.id !== a.handoff.id)] }, a.handoff)
      return lastLog ? { ...next, log: next.log.map(l => (l.id === lastLog.id ? { ...l, status: 'undone' as const } : l)) } : next
    }
  }
}

export { pronoun }
