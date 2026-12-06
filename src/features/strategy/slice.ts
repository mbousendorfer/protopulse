import type { State } from '../../app/state'
import type { AgentId, Decision, Handoff, LogEntry, Network } from '../../app/types'
import { actionOf, agentOf, notify, now, pushHandoff, pushLog, uid } from '../../app/core'
import { CADENCE, CAMPAIGNS, PILLARS, PROPOSALS, applyChange, generatePlan, pillarMix, postsLastWeek, revisePlan, targetsFrom, type Cadence, type CPost, type Campaign, type Pillar, type Proposal, type TargetsChange, type BriefInput, type Adjustment, MOMENTS, MOMENT_LEAD, type Moment } from '../../data/strategy'
import { BEST_SLOT, type Post } from '../../data/publishing'
import { NETWORK_LABEL } from '../../data/agents'
import { arriveIdeas, receivePosts, withdrawPosts } from '../publishing/slice'
import { reduceInbox } from '../inbox/slice'
import { writeCampaignReport } from '../insights/slice'
import type { IdeaSeed } from '../../data/ideas'
import { T } from '../../app/time'
import { kitsDue, kitsToSend, tickKits } from '../advocacy/campaigns'
import { autoRemind, remindDue, trackKits } from '../advocacy/stats'
import { autoResend, resendDue } from '../advocacy/recruit'
import { initialAdvocacy, keepLists, onResolveAdvocacy, reduceAdvocacy, toFile, type AdvocacyAction, type AdvocacyState, type AdvUndo } from '../advocacy/slice'
import { DAY, dayLabel } from '../../app/time'

/** `moments`: calendar moments Sage watches; added ones show in Atlas's calendar (`themesOf`). */
export type StrategyState = { campaigns: Campaign[]; pillars: Pillar[]; cadence: Cadence[]; proposals: Proposal[]; moments: Moment[] } & AdvocacyState

export const initialStrategy = (): StrategyState => ({
  campaigns: structuredClone(CAMPAIGNS), pillars: structuredClone(PILLARS), cadence: structuredClone(CADENCE), proposals: structuredClone(PROPOSALS), moments: structuredClone(MOMENTS), ...initialAdvocacy(),
})

export type StrategyAction =
  | AdvocacyAction
  | { type: 'strategy/create'; id: string; brief: string; budget?: number; input?: Omit<BriefInput, 'text'> }
  | { type: 'strategy/approve'; id: string }
  | { type: 'strategy/changes'; id: string; feedback: string }
  | { type: 'strategy/discard'; id: string }
  | { type: 'strategy/reassign'; id: string; task: string; agent: AgentId }
  | { type: 'strategy/adjust'; id: string; adj: string; accept: boolean }
  | { type: 'strategy/proposal'; id: string; accept: boolean }
  | { type: 'strategy/reopen'; id: string; adj?: string }
  | { type: 'strategy/cadence'; network: Network; target: number }
  | { type: 'strategy/propose'; proposal: Proposal }
  | { type: 'strategy/pillars'; pillars: Pillar[] }
  | { type: 'strategy/moment'; id: string; add: boolean }
  | { type: 'strategy/label'; id: string }

const patch = (s: State, p: Partial<StrategyState>): State => ({ ...s, strategy: { ...s.strategy, ...p } })
const campaign = (s: State, id: string) => s.strategy.campaigns.find(c => c.id === id)
const updateCampaign = (s: State, id: string, f: (c: Campaign) => Campaign): State =>
  patch(s, { campaigns: s.strategy.campaigns.map(c => (c.id === id ? f(c) : c)) })

/** Sage's pillars and weekly cadence: the one source. Atlas (Ideas, plan review, calendar) and the Playbook read them here. */
export const targetsOf = (s: State) => targetsFrom(s.strategy)
/** What actually went out, per pillar (% of posts, 30 days) and per network (posts, 7 days), from Atlas's posts. */
export const mixOf = (s: State, t = now(s)) => pillarMix(s.publishing.posts, s.strategy.pillars, t)
export const lastWeekOf = (s: State, t = now(s)) => postsLastWeek(s.publishing.posts, t)
/** Posts out last week on one of Atlas's extra profiles (Fernway Repair); they count in their network's target. */
export const accountLastWeek = (s: State, account: string, t = now(s)) => Object.values(postsLastWeek(s.publishing.posts.filter(p => p.account === account), t)).reduce<number>((n, v) => n + (v ?? 0), 0)

declare module '../../app/types' {
  interface LogEntry {
    /** What Sage changed, so Undo puts it back. `card`: the Desk card it came from, whose Undo is the core's journal line. */
    sage?: SageUndo
  }
}
export type SageUndo = { card?: string; campaigns?: Campaign[]; posts?: { added: string[]; before: Post[] }; targets?: Pick<StrategyState, 'pillars' | 'cadence'>; proposals?: Proposal[]; moments?: Moment[]; ideas?: string[]; novaRule?: string; reassigned?: string } & AdvUndo

/** What a Sage Desk card changes when it's approved (or its first option picked). */
export type SageCard = { campaign?: string; goal?: number; adjust?: string; change?: TargetsChange; moment?: string; reassign?: Reassign }
declare module '../../app/types' {
  interface Handoff { sage?: SageCard }
}
/** Cards seeded outside Sage's files (the Desk seed, Day 1) say what they change here. */
const SEED_CARDS: Record<string, SageCard> = {
  'h-cadence': { campaign: 'trail-week', adjust: 'adj1' },
  'd1-sage': { change: { pillars: { 'Gear that lasts': 35, 'Trail stories': 25, 'Repair & care': 20, Community: 20 }, cadence: { instagram: 5, tiktok: 4, facebook: 3, linkedin: 3, youtube: 1, x: 1 } } },
}
export const cardOf = (h: Handoff): SageCard | undefined => h.sage ?? SEED_CARDS[h.id]

/* ---------- Atlas's calendar ---------- */

// Atlas's entry point for campaign posts (requests/atlas-from-sage-campaign-posts-done.md).
const toAtlas = (s: State, posts: Post[]) => receivePosts(s, posts, 'sage')
const fromAtlas = (s: State, ids: string[]) => withdrawPosts(s, ids)

/** When a campaign post goes out: its day, at Atlas's best slot for the network. */
export function slotOf(c: Campaign, p: CPost): number {
  const [h, m] = (BEST_SLOT[p.network]?.time ?? '18:00').split(':').map(Number)
  const d = new Date(c.base + p.day * DAY)
  d.setHours(h, m, 0, 0)
  return d.getTime()
}

/** The campaign's posts still to come, as Atlas schedules them: campaign, pillar and label kept. */
export function campaignPosts(c: Campaign, t: number): Post[] {
  return c.posts.filter(p => !p.published && slotOf(c, p) > t).map((p, i) => ({
    id: p.postId ?? p.id, network: p.network, at: slotOf(c, p), text: `${p.title}. ${c.messages[i % Math.max(1, c.messages.length)] ?? ''}`.trim(),
    status: 'scheduled', author: 'atlas', pillar: p.pillar ?? 'Gear that lasts', campaign: c.name, campaignId: c.id, labels: [c.name],
    note: `Campaign post from Sage’s ${c.name} plan.`,
  }))
}

/* ---------- Guardrail: active campaigns ---------- */

/** Why Sage can't launch this campaign now, or nothing. Reads the guardrail as Sam set it on Sage's profile. */
export function launchBlock(s: State, c: Campaign): string | undefined {
  const g = agentOf(s, 'sage').guardrails.find(x => x.id === 'g2')
  const max = g ? parseInt(g.value, 10) : NaN
  if (!Number.isFinite(max)) return undefined
  const live = s.strategy.campaigns.filter(x => x.status === 'live' && x.id !== c.id)
  if (live.length < max) return undefined
  const first = live.reduce((a, b) => (b.end < a.end ? b : a))
  return `${list(live.map(x => x.name))} ${live.length > 1 ? 'are' : 'is'} already live and the guardrail is ${max} active campaign${max > 1 ? 's' : ''}. ${c.name} can launch when ${first.name} ends, on ${dateLabel(first.end)}.`
}
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
const dateLabel = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/* ---------- Plans ---------- */

/** A new plan: a Desk card at Draft, a heads-up at Suggest, launched straight away at Act (guardrail permitting). */
function addPlan(s: State, c: Campaign, opts: { brief: string; source?: string; from?: AgentId }): State {
  const level = actionOf(s, 'sage', 'sage-plan')?.autonomy ?? 'draft'
  const from = opts.from ? cap(opts.from) : undefined
  let next = patch(s, { campaigns: [c, ...s.strategy.campaigns] })
  next = pushLog(next, { agent: 'sage', text: from ? `Built a campaign plan from ${from}’s brief: ${c.name}` : `Built a campaign plan: ${c.name}`, status: 'done', reason: opts.source ?? 'Your brief', link: `/strategy/campaigns/${c.id}` })
  if (level === 'act' && !launchBlock(next, c)) return approveCampaign(next, c.id, { why: 'Campaign plans are set to Act' })
  const suggest = level === 'suggest'
  return pushHandoff(next, {
    agent: 'sage', kind: suggest ? 'news' : 'approval', urgency: 'week', topic: 'Campaign plan', action: 'sage-plan', chain: opts.from ? [opts.from, 'sage'] : undefined, ref: c.id,
    title: `Campaign plan ready: ${c.name}`, context: `${c.posts.length} posts in 3 phases, goal ${c.goal.target.toLocaleString('en-GB')} ${c.goal.label}. Brief: “${opts.brief}”`,
    why: suggest ? 'Campaign plans are set to Suggest: you launch them from Strategy.' : launchBlock(next, c) ?? 'Campaign plans are set to Draft.', confidence: 72, link: `/strategy/campaigns/${c.id}`,
    preview: { type: 'plan', title: c.name, lines: [`Goal: ${c.goal.target.toLocaleString('en-GB')} ${c.goal.label}`, `${c.posts.length} posts · boost budget €${c.budget}`, `Starts ${dayLabel(c.start, now(s))}`] },
    ...(suggest ? { cta: { label: 'Review the plan', to: `/strategy/campaigns/${c.id}` } } : {}),
  })
}

/** Sage turns a brief into a plan to review, and puts a card on the Desk. Used by Listening's “Brief Sage” and Atlas's Ideas. */
export function briefSage(s: State, brief: string, source: string, from: AgentId = 'echo'): State {
  return addPlan(s, generatePlan(uid('cmp'), brief, now(s), { source, cadence: targetsOf(s).cadence }), { brief, source, from })
}

/**
 * Launch: the campaign goes live, every post still to come lands in Atlas's calendar, the plan card leaves the Desk.
 * `card`: settled from the Desk (the core's journal line carries the Undo). `why`: Sage did it alone (Act).
 */
function approveCampaign(s: State, id: string, opts: { card?: Handoff; why?: string } = {}): State {
  const c = campaign(s, id)
  if (!c || c.status === 'live' || c.status === 'done') return s
  const block = launchBlock(s, c)
  if (block) return opts.card ? pushHandoff(s, { ...opts.card, why: block, fresh: true }) : s
  const posts = campaignPosts(c, now(s))
  const ids = new Set(posts.map(p => p.id))
  const before = s.publishing.posts.filter(p => ids.has(p.id))
  const cards = s.handoffs.filter(h => h.topic === 'Campaign plan' && h.ref === id)
  let next = updateCampaign(s, id, x => ({ ...x, status: 'live', diff: undefined, tasks: x.tasks.map((t, i) => (i < 2 && t.status === 'todo' ? { ...t, status: 'doing' } : t)) }))
  next = toAtlas({ ...next, handoffs: next.handoffs.filter(h => !cards.includes(h)) }, posts)
  const hadRule = !!novaRuleFor(next, c)
  next = askNovaToLabel(next, c)
  const rule = hadRule ? undefined : novaRuleFor(next, c)?.id
  const byAgent = c.tasks.reduce<Record<string, number>>((m, t) => ({ ...m, [t.agent]: (m[t.agent] ?? 0) + 1 }), {})
  const tasks = Object.entries(byAgent).filter(([a]) => a !== 'atlas').map(([a, n]) => `${n} task${n > 1 ? 's' : ''} to ${cap(a)}`)
  return pushLog(next, {
    agent: 'sage', text: `Launched ${c.name}: ${posts.length} post${posts.length === 1 ? '' : 's'} in Atlas’s calendar${tasks.length ? `, ${list(tasks)}` : ''}`,
    status: opts.why ? 'done' : 'approved', reason: opts.why ?? 'You approved the campaign', link: `/strategy/campaigns/${id}`,
    undoMinutes: opts.card ? undefined : opts.why ? 30 : 10, restore: opts.card ? undefined : cards,
    sage: { card: opts.card?.id, campaigns: [c], posts: { added: posts.map(p => p.id), before }, novaRule: rule },
  })
}

/** Put back what one of Sage's journal lines changed. */
function reverse(s: State, u: SageUndo): State {
  let next = s
  if (u.campaigns) {
    const back = new Map(u.campaigns.map(c => [c.id, c]))
    const gone = u.campaigns.filter(c => !next.strategy.campaigns.some(x => x.id === c.id))
    next = patch(next, { campaigns: [...gone, ...next.strategy.campaigns.map(c => back.get(c.id) ?? c)] })
  }
  if (u.posts) next = toAtlas(fromAtlas(next, u.posts.added), u.posts.before)
  if (u.targets) next = patch(next, u.targets)
  if (u.proposals) next = patch(next, { proposals: u.proposals })
  if (u.moments) next = patch(next, { moments: u.moments })
  if (u.adv) next = patch(next, u.adv)
  if (u.novaRule) next = reduceInbox(next, { type: 'inbox/ruleDelete', id: u.novaRule })
  // ponytail: Atlas's ideas from a moment leave his list by key; swap for an Atlas withdraw when he exposes one.
  if (u.ideas) next = { ...next, publishing: { ...next.publishing, ideas: next.publishing.ideas.filter(i => !u.ideas!.includes(i.key)) } }
  return next
}

/** A journal line was undone: Sage's own, or the core's line for a Sage card settled on the Desk. */
export function onUndoStrategy(s: State, entry: LogEntry): State {
  if (entry.sage) return reverse(s, entry.sage)
  let next = s
  for (const h of entry.restore ?? []) {
    const mine = next.log.find(l => l.sage?.card === h.id && l.status !== 'undone')
    if (mine?.sage) next = { ...reverse(next, mine.sage), log: next.log.map(l => (l.id === mine.id ? { ...l, status: 'undone' as const } : l)) }
  }
  return next
}

/* ---------- Live goals: results come in, Sage watches the trajectory ---------- */

/** The plan has 9 points from start to end; results arrive at the same pace. */
const POINTS = 9
const stepOf = (c: Campaign) => (c.end - c.start) / (POINTS - 1)
/** The chart's x labels: each point is a step of the campaign, labelled with its real day (« Day 0 … Day 14 »). */
export const dayLabels = (c: Campaign) => c.planned.map((_, i) => `Day ${Math.round((i * stepOf(c)) / DAY)}`)
const seed = (id: string) => [...id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 997, 7)
// ponytail: results are simulated, drifting toward a pace per campaign; Iris's real attribution replaces this when she exposes it.
export const paceOf = (c: Campaign) => c.pace ?? 0.8 + (seed(c.id) % 45) / 100
const resultsDue = (c: Campaign, t: number) => c.status === 'live' && c.actual.length < POINTS && c.start + c.actual.length * stepOf(c) <= t

/** The next result: last ratio to plan, half-way toward the campaign's pace (or the ratio given). */
function nextResult(c: Campaign, ratio?: number): Campaign {
  const i = c.actual.length
  const last = i > 0 && c.planned[i - 1] ? c.actual[i - 1] / c.planned[i - 1] : 1
  const r = ratio ?? last + (paceOf(c) - last) * 0.5
  const v = Math.max(c.actual[i - 1] ?? 0, Math.round(c.planned[i] * r))
  return { ...c, actual: [...c.actual, v], goal: { ...c.goal, current: v } }
}

const OFF_LOW = 0.85, OFF_HIGH = 1.2
const round10 = (n: number) => Math.max(10, Math.round(n / 10) * 10)

/** Off trajectory: Sage proposes a fix with real moves (a Desk card on Draft, applied on Act). */
function watchTrajectory(s: State, id: string, t: number): State {
  const c = campaign(s, id)
  const i = (c?.actual.length ?? 0) - 1
  if (!c || i < 1 || !c.planned[i]) return s
  const r = c.actual[i] / c.planned[i]
  if (r >= OFF_LOW && r <= OFF_HIGH) return s
  // One trajectory card at a time per campaign (the seeded goal card counts).
  if (s.handoffs.some(h => cardOf(h)?.campaign === id && (!!cardOf(h)?.goal || /trajectory/.test(h.title)))) return s
  const pct = Math.round(r * 100)
  const u = unit(c)
  let adj: Adjustment
  if (r > OFF_HIGH) {
    const goal = round10(c.goal.target * Math.min(r, 1.3))
    adj = { id: uid('adj'), status: 'proposed', goal, text: `${c.name} is at ${pct}% of its trajectory. Raise the goal from ${fmtN(c, c.goal.target)} to ${fmtN(c, goal)} ${u}.` }
  } else {
    // Posts another open adjustment already moves stay out of this one.
    const taken = new Set(c.adjustments.filter(a => a.status === 'proposed').flatMap(a => a.moves ?? []).map(m => m.post))
    const upcoming = c.posts.filter(p => !p.published && slotOf(c, p) > t && !taken.has(p.id))
    // Where the campaign already works: the network most of its published posts are on.
    const done = c.posts.filter(p => p.published)
    const best = [...new Set(done.map(p => p.network))].sort((a, b) => done.filter(p => p.network === b).length - done.filter(p => p.network === a).length)[0]
    const count = (n: Network) => upcoming.filter(p => p.network === n).length
    const nets = [...new Set(upcoming.map(p => p.network))].sort((a, b) => count(b) - count(a))
    const from = nets.find(n => n !== best) ?? nets[0], to = best && best !== from ? best : nets.find(n => n !== from && n !== 'x') ?? (from === 'tiktok' ? 'instagram' : 'tiktok')
    const moved = from ? upcoming.filter(p => p.network === from).slice(0, 2) : []
    adj = moved.length
      ? { id: uid('adj'), status: 'proposed', moves: moved.map(p => ({ post: p.id, network: to })), text: `${c.name} is at ${pct}% of its trajectory. Move ${list(moved.map(p => `“${p.title}”`))} from ${NETWORK_LABEL[from]} to ${NETWORK_LABEL[to]}.` }
      : { id: uid('adj'), status: 'proposed', goal: round10(c.goal.target * r), text: `${c.name} is at ${pct}% of its trajectory with no post left to move. Lower the goal from ${fmtN(c, c.goal.target)} to ${fmtN(c, round10(c.goal.target * r))} ${u}.` }
  }
  let next = updateCampaign(s, id, x => ({ ...x, adjustments: [adj, ...x.adjustments] }))
  const card: Omit<Handoff, 'id' | 'at'> = {
    agent: 'sage', kind: 'approval', urgency: r < OFF_LOW ? 'today' : 'week', topic: 'Campaign', action: 'sage-cadence', chain: ['iris', 'sage'], ref: id,
    title: `${c.name} ${r < OFF_LOW ? 'below' : 'ahead of'} its trajectory (${pct}%)`, context: `${fmtN(c, c.actual[i])} ${u} against ${fmtN(c, c.planned[i])} planned by now.`,
    why: 'Campaign adjustments are set to Draft.', confidence: 74, link: `/strategy/campaigns/${id}`,
    preview: { type: 'plan', title: 'Sage’s adjustment', lines: [adj.text.split('. ').slice(1).join('. ') || adj.text, `Goal ${fmtN(c, c.goal.target)} ${u}`] },
    sage: { campaign: id, adjust: adj.id },
  }
  if (actionOf(next, 'sage', 'sage-cadence')?.autonomy !== 'act') return pushHandoff(next, card)
  // On Act, Sage applies it: the same path as an approval, with its own Undo.
  next = applyAdjust(next, id, adj.id, true)
  return { ...next, log: next.log.map((l, n) => (n === 0 ? { ...l, status: 'done', reason: 'Campaign adjustments, set to Act', undoUntil: l.at + 30 * 60_000 } : l)) }
}

/** Results arrive for live campaigns; Sage checks each new one against the plan. `force` adds one now, at that ratio. */
export function trackCampaigns(s: State, t: number, force?: { id: string; ratio: number }): State {
  let next = s
  for (const c of s.strategy.campaigns) {
    if (force ? c.id !== force.id || c.actual.length >= POINTS : !resultsDue(c, t)) continue
    let x = c
    // The moderator's push: results come in early at that ratio until they show it (results never go down).
    if (force) do x = nextResult(x, force.ratio)
    while (x.actual.length < POINTS && x.planned[x.actual.length - 1] && x.actual[x.actual.length - 1] / x.planned[x.actual.length - 1] >= OFF_LOW && force.ratio < OFF_LOW)
    else while (resultsDue(x, t)) x = nextResult(x)
    next = watchTrajectory(updateCampaign(next, c.id, () => x), c.id, t)
  }
  return next
}

/** Campaigns past their end date close themselves. */
export const campaignsDue = (s: State, t: number) => s.strategy.campaigns.some(c => (c.status === 'live' && c.end < t) || resultsDue(c, t)) || pausedTasks(s).some(r => !raised(s, r)) || toFile(s).length > 0 || kitsDue(s, t) || remindDue(s, t) || resendDue(s, t) || s.strategy.kits.some(k => k.status === 'active' && !!k.sent && !k.seeded)
export function closeCampaigns(s: State, t: number): State {
  let next = autoResend(autoRemind(trackKits(tickKits(keepLists(coverPaused(trackCampaigns(s, t))), t), t), t), t)
  for (const c of next.strategy.campaigns.filter(x => x.status === 'live' && x.end < t)) next = endCampaign(next, c.id)
  return next
}

/** What went out for a campaign: its posts marked published, and Atlas's published posts that carry its id. */
function sentPosts(s: State, c: Campaign): { network: Network }[] {
  const atlas = s.publishing.posts.filter(p => p.campaignId === c.id && p.status === 'published')
  const ids = new Set(atlas.map(p => p.id))
  return [...c.posts.filter(p => p.published && !ids.has(p.postId ?? p.id)), ...atlas]
}

/** Sage's recap, written from the state: the goal, where it worked, what you changed, what it cost; and the lesson as a proposal. */
export function recapOf(s: State, c: Campaign): { recap: string[]; lesson?: Proposal } {
  const pct = Math.round((c.goal.current / c.goal.target) * 100)
  const sent = sentPosts(s, c)
  const by = (n: Network) => sent.filter(p => p.network === n).length
  const nets = [...new Set(sent.map(p => p.network))].sort((a, b) => by(b) - by(a))
  const applied = c.adjustments.filter(a => a.status === 'accepted')
  const movedTo = applied.flatMap(a => a.moves ?? []).map(m => m.network).filter((n): n is Network => !!n).at(-1)
  const per = c.goal.current ? c.budget / c.goal.current : 0
  const one = unit(c).replace(/s$/, '').replace(/^revenue from social$/, '€ of revenue')
  const recap = [
    `${fmtN(c, c.goal.current)} ${unit(c)}, ${pct}% of the ${fmtN(c, c.goal.target)} goal.`,
    nets[0] ? `${sent.length} post${sent.length === 1 ? '' : 's'} went out; ${NETWORK_LABEL[nets[0]]} carried the most (${by(nets[0])}).` : 'No campaign post went out.',
    applied.length ? `You applied ${applied.length} adjustment${applied.length > 1 ? 's' : ''}: ${applied.map(a => a.text.split('. ').slice(-1)[0].replace(/\.$/, '')).join('; ')}.` : 'No adjustment during the campaign.',
    per ? `€${c.budget.toLocaleString('en-GB')} of boosts, €${per.toFixed(2)} per ${one}.` : `€${c.budget.toLocaleString('en-GB')} of boost budget.`,
  ]
  const net = movedTo ?? nets[0]
  const weekly = net ? targetsOf(s).cadence[net] ?? 0 : 7
  const lesson: Proposal | undefined = net && weekly < 7 && !s.strategy.proposals.some(p => p.status === 'proposed' && p.change?.add?.[net])
    ? { id: uid('pr'), status: 'proposed', change: { add: { [net]: 1 } }, text: `Add 1 ${NETWORK_LABEL[net]} post a week`, why: `${NETWORK_LABEL[net]} ${movedTo ? 'is where you moved posts' : 'carried the most posts'} in ${c.name}, which reached ${pct}% of its goal.` }
    : undefined
  return { recap, lesson }
}

/** A campaign ends: the rest of its results come in, Sage writes the recap, raises it on the Desk and proposes the lesson. */
export function endCampaign(s: State, id: string): State {
  let c = campaign(s, id)
  if (!c || c.status !== 'live') return s
  while (c.actual.length < POINTS) c = nextResult(c)
  const { recap, lesson } = recapOf(s, c)
  const pct = Math.round((c.goal.current / c.goal.target) * 100)
  let next = updateCampaign(s, id, () => ({ ...c!, status: 'done', recap: c!.recap ?? recap, recapBy: c!.recap ? c!.recapBy : 'sage' }))
  // Iris writes the full report (Report Studio), which “Full recap” opens.
  if (!c.reportId) next = updateCampaign(writeCampaignReport(next, campaign(next, id)!), id, x => ({ ...x, reportId: `campaign-${id}` }))
  if (lesson) next = patch(next, { proposals: [lesson, ...next.strategy.proposals] })
  next = pushHandoff(next, {
    agent: 'sage', kind: 'news', group: pct >= 100 ? 'good' : 'look', urgency: 'week', topic: 'Campaign recap', ref: id, chain: ['iris', 'sage'],
    title: `${c.name} is over: ${pct}% of its goal`, context: recap.slice(0, 2).join(' '), why: 'Sage writes the recap when a campaign ends, with Iris’s numbers.', confidence: 90,
    link: `/strategy/campaigns/${id}`, cta: { label: 'Read the recap', to: `/strategy/campaigns/${id}` },
  })
  return pushLog(next, { agent: 'sage', text: `${c.name} ended: ${fmtN(c, c.goal.current)} of ${fmtN(c, c.goal.target)} ${unit(c)}. Recap written${lesson ? `, proposed: ${lesson.text}` : ''}`, status: 'done', reason: `The campaign ran until ${dateLabel(c.end)}`, link: `/strategy/campaigns/${id}` })
}

/** Sam's decisions from Strategy are confirmed where he made them, with the journal's Undo. */
const DECIDED: Partial<Record<StrategyAction['type'], true>> = { 'strategy/approve': true, 'strategy/discard': true, 'strategy/moment': true, 'strategy/adjust': true, 'strategy/proposal': true }
export function reduceStrategy(s: State, a: StrategyAction): State {
  const next = reduceStrategyRaw(s, a)
  if (!DECIDED[a.type] || next === s || next.log[0] === s.log[0]) return next
  const l = next.log[0]
  return notify(next, `${l.text}.`, l.undoUntil ? { undo: l.id } : {})
}

const isAdv = (a: StrategyAction): a is AdvocacyAction => a.type.startsWith('strategy/adv/')
function reduceStrategyRaw(s: State, a: StrategyAction): State {
  if (isAdv(a)) return reduceAdvocacy(s, a)
  switch (a.type) {
    case 'strategy/create':
      return addPlan(s, generatePlan(a.id, { ...a.input, text: a.brief }, now(s), { budget: a.budget, cadence: targetsOf(s).cadence }), { brief: a.brief })
    case 'strategy/approve':
      return approveCampaign(s, a.id)
    case 'strategy/changes': {
      const c = campaign(s, a.id)
      if (!c) return s
      const v = revisePlan(c, a.feedback)
      return pushLog(updateCampaign(s, a.id, () => v), { agent: 'sage', text: `Revised ${c.name} (v${v.version}): ${v.diff?.length ?? 0} changes`, status: 'done', reason: `Your note: ${a.feedback}` })
    }
    case 'strategy/discard':
      return discardPlan(s, a.id)
    case 'strategy/reassign': {
      const c = campaign(s, a.id)
      const t = c?.tasks.find(x => x.id === a.task)
      if (!c || !t || t.agent === a.agent) return s
      return pushLog(updateCampaign(s, a.id, x => ({ ...x, tasks: x.tasks.map(y => (y.id === a.task ? { ...y, agent: a.agent } : y)) })),
        { agent: 'sage', text: `Moved “${t.label}” from ${cap(t.agent)} to ${cap(a.agent)}`, status: 'approved', reason: `You reassigned it in ${c.name}` })
    }
    case 'strategy/adjust':
      return applyAdjust(s, a.id, a.adj, a.accept)
    case 'strategy/reopen':
      // A decline is taken back here; an applied change is undone from the journal.
      return a.adj
        ? updateCampaign(s, a.id, x => ({ ...x, adjustments: x.adjustments.map(y => (y.id === a.adj && y.status === 'declined' ? { ...y, status: 'proposed' } : y)) }))
        : s.strategy.moments.some(m => m.id === a.id)
          ? patch(s, { moments: s.strategy.moments.map(m => (m.id === a.id && m.status === 'skipped' ? { ...m, status: undefined } : m)) })
          : patch(s, { proposals: s.strategy.proposals.map(x => (x.id === a.id && x.status === 'declined' ? { ...x, status: 'proposed' } : x)) })
    case 'strategy/proposal': {
      const p = s.strategy.proposals.find(x => x.id === a.id)
      if (!p || p.status !== 'proposed') return s
      const next = patch(s, { proposals: s.strategy.proposals.map(x => (x.id === a.id ? { ...x, status: a.accept ? 'accepted' : 'declined' } : x)) })
      if (!a.accept) return pushLog(next, { agent: 'sage', text: `${p.text}: declined`, status: 'rejected', reason: 'Your call on the pillars', link: '/strategy/pillars', undoMinutes: 10, sage: { proposals: s.strategy.proposals } })
      return changeTargets(next, p.change ?? {}, { text: `${p.text}: applied`, reason: 'You applied Sage’s proposal', before: s.strategy })
    }
    case 'strategy/label': {
      const c = campaign(s, a.id)
      if (!c || novaRuleFor(s, c)) return s
      const next = askNovaToLabel(s, c)
      return pushLog(next, { agent: 'sage', text: `Asked Nova to label ${c.name} conversations: ${labelStats(next, c).convs} so far`, status: 'done', reason: 'You asked for it', link: `/strategy/campaigns/${c.id}` })
    }
    case 'strategy/moment':
      return a.add ? addMoment(s, a.id, {}) : skipMoment(s, a.id)
    case 'strategy/pillars': {
      const check = pillarCheck(s, a.pillars)
      if (!check.ok) return s
      const was = new Map(s.strategy.pillars.map(p => [p.id, p]))
      // A renamed pillar keeps its old name as an alias; Atlas's posts still to come take the new name.
      const renamed = a.pillars.filter(p => was.get(p.id) && was.get(p.id)!.name !== p.name)
      const pillars = a.pillars.map(p => {
        const old = was.get(p.id)
        return old && old.name !== p.name ? { ...p, name: p.name.trim(), aliases: [...new Set([...(old.aliases ?? []), old.name])] } : { ...p, name: p.name.trim() }
      })
      const before = s.publishing.posts.filter(p => p.status !== 'published' && renamed.some(r => was.get(r.id)!.name === p.pillar))
      const moved = before.map(p => ({ ...p, pillar: renamed.find(r => was.get(r.id)!.name === p.pillar)!.name.trim() }))
      const next = toAtlas(patch(s, { pillars }), moved)
      return pushLog(next, { agent: 'sage', text: `You changed the pillars: ${check.changes.join(', ')}`, status: 'done', reason: 'Your edit, checked by Sage', link: '/strategy/pillars', undoMinutes: 10, sage: { targets: { pillars: s.strategy.pillars, cadence: s.strategy.cadence }, posts: { added: [], before } } })
    }
    case 'strategy/propose': {
      if (s.strategy.proposals.some(p => p.text === a.proposal.text && p.status === 'proposed')) return s
      return pushLog(patch(s, { proposals: [a.proposal, ...s.strategy.proposals] }), { agent: 'sage', text: `Proposed: ${a.proposal.text}`, status: 'done', reason: 'You asked for it', link: '/strategy/pillars' })
    }
    case 'strategy/cadence': {
      const c = s.strategy.cadence.find(x => x.network === a.network)
      const target = Math.max(0, a.target)
      if (!c || c.target === target) return s
      // Steppers clicked in a row make one journal line, undone in one go.
      const last = s.log[0]
      const again = last?.agent === 'sage' && last.status === 'done' && last.sage?.targets && last.text.startsWith(`You set ${NETWORK_LABEL[a.network]} to `) && (last.undoUntil ?? 0) > now(s)
      const base = again ? { ...s, log: s.log.slice(1) } : s
      return changeTargets(base, { cadence: { [a.network]: target } }, {
        text: `You set ${NETWORK_LABEL[a.network]} to ${target} post${target === 1 ? '' : 's'} a week. Atlas plans to it from next week.`,
        reason: 'Your change to the cadence', status: 'done', before: again ? { ...s.strategy, ...last.sage!.targets! } : s.strategy,
      })
    }
  }
}

const cap = (x: string) => x[0].toUpperCase() + x.slice(1)

/** Sage's targets change: pillars, cadence, or both. Logged with a real Undo; Atlas reads the new targets at once. */
function changeTargets(s: State, ch: TargetsChange, o: { text: string; reason: string; status?: 'approved' | 'done'; card?: Handoff; before?: StrategyState; record?: Proposal }): State {
  const before = o.before ?? s.strategy
  let next = patch(s, applyChange(s.strategy, ch))
  if (o.record) next = patch(next, { proposals: [o.record, ...next.strategy.proposals] })
  return pushLog(next, {
    agent: 'sage', text: o.text, status: o.status ?? 'approved', reason: o.reason, link: '/strategy/pillars', undoMinutes: o.card ? undefined : 10,
    sage: { card: o.card?.id, targets: { pillars: before.pillars, cadence: before.cadence }, proposals: before.proposals },
  })
}

/** An adjustment to a live campaign: its moves change the campaign's posts and their copies in Atlas's calendar. */
function applyAdjust(s: State, id: string, adj: string, accept: boolean, card?: Handoff): State {
  const c = campaign(s, id)
  const a = c?.adjustments.find(x => x.id === adj)
  if (!c || !a || a.status !== 'proposed') return s
  const moves = accept ? a.moves ?? [] : []
  const posts = c.posts.map(p => {
    const m = moves.find(x => x.post === p.id)
    return m ? { ...p, network: m.network ?? p.network, title: m.title ?? p.title } : p
  })
  const k = accept && a.goal ? a.goal / c.goal.target : 1
  const after: Campaign = { ...c, posts, ...(k !== 1 ? { goal: { ...c.goal, target: a.goal! }, planned: c.planned.map(v => Math.round(v * k)) } : {}), adjustments: c.adjustments.map(y => (y.id === adj ? { ...y, status: accept ? 'accepted' : 'declined' } : y)) }
  const touched = new Set(moves.map(m => posts.find(p => p.id === m.post)).filter((p): p is CPost => !!p).map(p => p.postId ?? p.id))
  const inCalendar = s.publishing.posts.filter(p => touched.has(p.id) && p.status !== 'published')
  const moved = inCalendar.map(p => {
    const cp = posts.find(x => (x.postId ?? x.id) === p.id)!
    const m = moves.find(x => x.post === cp.id)!
    return { ...p, network: cp.network, text: m.title ? `${m.title}. ${c.messages[0] ?? ''}`.trim() : p.text, note: `Changed by Sage: ${a.text}` }
  })
  // The Desk card raising the same adjustment goes with it.
  const cards = s.handoffs.filter(h => h.id !== card?.id && cardOf(h)?.adjust === adj && cardOf(h)?.campaign === id)
  let next = toAtlas({ ...updateCampaign(s, id, () => after), handoffs: s.handoffs.filter(h => !cards.includes(h)) }, moved)
  const what = a.text.split('. ').slice(-1)[0].replace(/\.$/, '')
  if (!accept) return pushLog(next, { agent: 'sage', text: `${c.name}: ${what} (declined)`, status: 'rejected', reason: 'Your call on the campaign', link: `/strategy/campaigns/${id}`, ...(card ? {} : { undoMinutes: 10, restore: cards, sage: { campaigns: [c] } }) })
  next = pushLog(next, {
    agent: 'sage', text: `${c.name}: ${what}${moved.length ? ` (${moved.length} post${moved.length > 1 ? 's' : ''} changed in Atlas’s calendar)` : ''}`, status: 'approved', reason: 'Your call on the campaign',
    link: `/strategy/campaigns/${id}`, undoMinutes: card ? undefined : 10, restore: card ? undefined : cards,
    sage: { card: card?.id, campaigns: [c], posts: { added: [], before: inCalendar } },
  })
  return next
}

/** A new goal for a live campaign: the planned trajectory scales with it. */
function setGoal(s: State, id: string, goal: number, card: Handoff): State {
  const c = campaign(s, id)
  if (!c || c.goal.target === goal) return s
  const k = goal / c.goal.target
  const next = updateCampaign(s, id, x => ({ ...x, goal: { ...x.goal, target: goal }, planned: x.planned.map(v => Math.round(v * k)) }))
  return pushLog(next, { agent: 'sage', text: `${c.name}: goal raised from ${c.goal.target.toLocaleString('en-GB')} to ${goal.toLocaleString('en-GB')} ${c.goal.label}`, status: 'approved', reason: 'Your call on the goal', link: `/strategy/campaigns/${id}`, sage: { card: card.id, campaigns: [c] } })
}

export function onResolveStrategy(s: State, h: Handoff, d: Decision): State {
  const k = cardOf(h)
  const yes = d.kind === 'approve' || d.kind === 'trial' || (d.kind === 'option' && d.index === 0)
  if (k?.adjust && k.campaign) return yes ? applyAdjust(s, k.campaign, k.adjust, true, h) : d.kind === 'reject' ? applyAdjust(s, k.campaign, k.adjust, false, h) : s
  if (k?.goal && k.campaign) return yes ? setGoal(s, k.campaign, k.goal, h) : s
  if (k?.moment) return yes ? addMoment(s, k.moment, { card: h }) : d.kind === 'reject' || (d.kind === 'option' && d.index === 1) ? skipMoment(s, k.moment) : s
  if (k?.change) {
    if (!yes) return s
    const record: Proposal = { id: uid('pr'), text: h.title, why: h.context, status: 'accepted', change: k.change }
    return changeTargets(s, k.change, { text: `${h.title}: applied`, reason: 'You approved it on the Desk', card: h, record })
  }
  if (h.topic === 'Campaign plan' && h.ref && h.kind === 'approval') {
    if (d.kind === 'approve' || d.kind === 'trial') return approveCampaign(s, h.ref, { card: h })
    if (d.kind === 'reject') return discardPlan(s, h.ref, h)
  }
  if (k?.reassign) return yes ? reassignTasks(s, k.reassign, { card: h }) : s
  if (h.adv) return onResolveAdvocacy(s, h, yes, d.kind === 'reject', d.kind === 'option' ? d.index : undefined)
  return s
}

/** A plan in review is discarded (from Strategy or by refusing its Desk card): journaled, undoable for 10 minutes. */
function discardPlan(s: State, id: string, card?: Handoff): State {
  const c = campaign(s, id)
  if (!c || c.status !== 'review') return s
  const cards = s.handoffs.filter(h => h.ref === id && h.id !== card?.id)
  const next = { ...patch(s, { campaigns: s.strategy.campaigns.filter(x => x.id !== id) }), handoffs: s.handoffs.filter(h => !cards.includes(h)) }
  return pushLog(next, { agent: 'sage', text: `Discarded the ${c.name} plan`, status: 'rejected', reason: card ? 'You refused it on the Desk' : 'Your call', link: '/strategy', undoMinutes: 10, restore: card ? [card] : cards, sage: { campaigns: [c] } })
}

/* ---------- Reallocation: a paused agent's campaign tasks go to one who is on shift ---------- */

/** Who covers whom: the first one on shift takes the task. */
const COVER: Record<AgentId, AgentId[]> = { atlas: ['juno', 'echo'], echo: ['nova', 'atlas'], nova: ['echo'], iris: ['sage'], juno: ['atlas'], sage: [] }
export type Reassign = { campaign: string; from: AgentId; to: AgentId; tasks: string[] }

/** Live campaigns' open tasks held by a paused agent, and who would take them. Cheap: runs every second. */
export function pausedTasks(s: State): Reassign[] {
  const off = new Set(s.agents.filter(a => a.status !== 'on').map(a => a.id))
  if (!off.size) return []
  const out: Reassign[] = []
  for (const c of s.strategy.campaigns) {
    if (c.status !== 'live') continue
    for (const from of off) {
      const tasks = c.tasks.filter(t => t.agent === from && t.status !== 'done').map(t => t.id)
      const to = COVER[from].find(a => !off.has(a))
      if (tasks.length && to) out.push({ campaign: c.id, from, to, tasks })
    }
  }
  return out
}
const reassignKey = (r: Reassign) => `${r.campaign}:${r.from}`
/** Sage already raised this one (card open or settled while the agent is still paused). */
// ponytail: once per campaign and paused agent for the session (an undone move stays undone); key by pause time if pauses repeat.
const raised = (s: State, r: Reassign) => [...s.handoffs, ...s.desk.done.map(x => x.h)].some(h => h?.sage?.reassign && reassignKey(h.sage.reassign) === reassignKey(r))
  || s.log.some(l => l.sage?.reassigned === reassignKey(r))

/** Sage moves the tasks: at Act on its own (30 min of Undo), on approval from the Desk otherwise. */
function reassignTasks(s: State, r: Reassign, o: { card?: Handoff; why?: string }): State {
  const c = campaign(s, r.campaign)
  if (!c) return s
  const ids = new Set(r.tasks)
  const moved = c.tasks.filter(t => ids.has(t.id) && t.agent === r.from)
  if (!moved.length) return s
  const next = updateCampaign(s, c.id, x => ({ ...x, tasks: x.tasks.map(t => (ids.has(t.id) && t.agent === r.from ? { ...t, agent: r.to } : t)) }))
  return pushLog(next, {
    agent: 'sage', text: `${c.name}: moved ${list(moved.map(t => `“${t.label}”`))} from ${cap(r.from)} to ${cap(r.to)} while ${cap(r.from)} is paused`,
    status: o.why ? 'done' : 'approved', reason: o.why ?? 'You approved it on the Desk', link: `/strategy/campaigns/${c.id}`,
    undoMinutes: o.card ? undefined : 30, sage: { card: o.card?.id, campaigns: [c], reassigned: reassignKey(r) },
  })
}

/** When an agent is paused during a live campaign: Act moves the tasks, Draft asks on the Desk, Suggest tells Sam. */
export function coverPaused(s: State): State {
  let next = s
  const level = actionOf(s, 'sage', 'sage-reassign')?.autonomy ?? 'act'
  for (const r of pausedTasks(s)) {
    if (raised(next, r)) continue
    if (level === 'act') { next = reassignTasks(next, r, { why: 'Task reallocation, set to Act' }); continue }
    const c = campaign(next, r.campaign)!
    const labels = c.tasks.filter(t => r.tasks.includes(t.id)).map(t => t.label)
    next = pushHandoff(next, {
      agent: 'sage', kind: level === 'suggest' ? 'news' : 'approval', urgency: 'today', topic: 'Campaign tasks', action: 'sage-reassign', ref: c.id,
      title: `${cap(r.from)} is paused: move ${labels.length} ${c.name} task${labels.length > 1 ? 's' : ''} to ${cap(r.to)}?`,
      context: labels.map(l => `“${l}”`).join(', '), confidence: 82, link: `/strategy/campaigns/${c.id}`,
      why: level === 'suggest' ? 'Task reallocation is set to Suggest: drag the tasks yourself in Who does what.' : 'Task reallocation is set to Draft.',
      ...(level === 'suggest' ? { cta: { label: 'Open Who does what', to: `/strategy/campaigns/${c.id}` } } : {}),
      sage: { reassign: r },
    })
  }
  return next
}

/* ---------- What Sage says in Chat and ⌘K (numbers read from the state, the same as the screens) ---------- */

const fmtN = (c: Campaign, v: number) => (c.goal.label.includes('€') ? `€${v.toLocaleString('en-GB')}` : v.toLocaleString('en-GB'))
const unit = (c: Campaign) => c.goal.label.replace(' (€)', '')

/** The campaign a question names, or the live one. */
export function findCampaign(s: State, name?: string): Campaign | undefined {
  const q = name?.toLowerCase().replace(/\b(the|campaign)\b/g, '').trim()
  const named = q ? s.strategy.campaigns.find(c => c.name.toLowerCase().includes(q) || q.includes(c.name.toLowerCase().split(' ').slice(0, 2).join(' '))) : undefined
  return named ?? s.strategy.campaigns.find(c => c.status === 'live') ?? s.strategy.campaigns[0]
}

/** How a campaign is doing, in one sentence, with the numbers the campaign page shows. */
export function campaignStatus(s: State, c: Campaign, t = now(s)): { text: string; pct: number; trajectory?: number } {
  const pct = Math.round((c.goal.current / c.goal.target) * 100)
  if (c.status === 'review') return { pct, text: `${c.name} is a plan waiting for your approval: goal ${fmtN(c, c.goal.target)} ${unit(c)}, ${c.posts.length} posts from ${dateLabel(c.start)}.${launchBlock(s, c) ? ` ${launchBlock(s, c)}` : ''}` }
  if (c.status === 'done') return { pct, text: `${c.name} is over: ${fmtN(c, c.goal.current)} ${unit(c)} against a goal of ${fmtN(c, c.goal.target)}, ${pct}% of goal.` }
  const days = Math.ceil((c.end - c.start) / DAY)
  const day = Math.min(days, Math.max(1, Math.ceil((t - c.start) / DAY)))
  const expected = c.planned[Math.min(c.planned.length - 1, c.actual.length - 1)] ?? 0
  const trajectory = expected > 0 ? Math.round((c.goal.current / expected) * 100) : undefined
  const left = c.posts.filter(p => !p.published && slotOf(c, p) > t).sort((a, b) => a.day - b.day)
  const open = c.adjustments.filter(a => a.status === 'proposed').length
  return {
    pct, trajectory,
    text: `${c.name}: ${fmtN(c, c.goal.current)} of ${fmtN(c, c.goal.target)} ${unit(c)} on day ${day} of ${days}, ${pct}% of goal${trajectory ? ` and ${trajectory}% of the trajectory (${fmtN(c, expected)} expected by now)` : ''}. ${left.length} post${left.length === 1 ? '' : 's'} to go${left[0] ? `, next “${left[0].title}” on ${dateLabel(slotOf(c, left[0]))}` : ''}.${open ? ` I have ${open} adjustment${open > 1 ? 's' : ''} waiting for you.` : ''}`,
  }
}

/** Every pillar against its target, the furthest behind first. */
export function pillarStatus(s: State, t = now(s)) {
  const mix = mixOf(s, t)
  return s.strategy.pillars.map(p => ({ name: p.name, target: p.target, actual: mix[p.name] ?? 0, gap: (mix[p.name] ?? 0) - p.target })).sort((a, b) => a.gap - b.gap)
}

/** “More Community”: +5 points to that pillar, taken from the one furthest above its target (or the reverse for “less”). */
export function pillarProposal(s: State, pillar: string, more: boolean): Proposal | undefined {
  const rows = pillarStatus(s)
  const me = rows.find(r => r.name.toLowerCase() === pillar.toLowerCase())
  if (!me) return
  const other = more ? [...rows].reverse().find(r => r.name !== me.name && r.target >= 5) : rows.find(r => r.name !== me.name)
  if (!other || (!more && me.target < 5)) return
  const d = more ? 5 : -5
  const change: TargetsChange = { pillars: { [me.name]: me.target + d, [other.name]: other.target - d } }
  return {
    id: uid('pr'), status: 'proposed', change,
    text: `${more ? 'Raise' : 'Lower'} ${me.name} from ${me.target}% to ${me.target + d}% of posts, ${other.name} from ${other.target}% to ${other.target - d}%`,
    why: `${me.name} is at ${me.actual}% of posts against ${me.target}%; ${other.name} is at ${other.actual}% against ${other.target}%. Last 30 days.`,
  }
}

/**
 * Sage checks Sam's pillar edit before it applies: shares add up to 100, no empty pillar,
 * and what each change means in posts a week (from Sage's cadence).
 */
export function pillarCheck(s: State, draft: Pillar[]): { ok: boolean; total: number; issues: string[]; changes: string[]; impact: string[] } {
  const total = draft.reduce((n, p) => n + p.target, 0)
  const weekly = Object.values(targetsOf(s).cadence).reduce<number>((n, v) => n + (v ?? 0), 0)
  const names = draft.map(p => p.name.trim().toLowerCase())
  const badName = names.some(n => !n) || new Set(names).size !== names.length
  const issues = [
    ...(names.some(n => !n) ? ['Every pillar needs a name.'] : []),
    ...(new Set(names).size !== names.length ? ['Two pillars have the same name.'] : []),
    ...(total !== 100 ? [`Shares add up to ${total}%: ${total < 100 ? `${100 - total} points to place` : `${total - 100} points too many`}.`] : []),
    ...draft.filter(p => p.target < 0 || !Number.isFinite(p.target)).map(p => `${p.name} needs a share between 0 and 100%.`),
    ...draft.filter(p => p.target === 0).map(p => `${p.name} at 0% means Atlas stops posting it.`),
  ]
  const was = new Map(s.strategy.pillars.map(p => [p.id, p]))
  const moved = draft.filter(p => was.get(p.id) && was.get(p.id)!.target !== p.target)
  const changes = [
    ...draft.filter(p => !was.get(p.id) && p.name.trim()).map(p => `new pillar ${p.name.trim()} at ${p.target}%`),
    ...draft.filter(p => was.get(p.id) && was.get(p.id)!.name !== p.name && p.name.trim()).map(p => `${was.get(p.id)!.name} renamed ${p.name.trim()}`),
    ...moved.map(p => `${p.name} ${was.get(p.id)!.target}% → ${p.target}%`),
    ...draft.filter(p => was.get(p.id) && was.get(p.id)!.desc !== p.desc).map(p => `${p.name}’s description`),
  ]
  const impact = draft.filter(p => (was.get(p.id)?.target ?? 0) !== p.target && Number.isFinite(p.target)).map(p => {
    const d = ((p.target - (was.get(p.id)?.target ?? 0)) / 100) * weekly
    const n = Math.round(Math.abs(d) * 10) / 10
    return `${p.name} ${p.target}% is about ${n} ${d > 0 ? 'more' : 'fewer'} post${n === 1 ? '' : 's'} a week`
  })
  return { ok: total === 100 && !badName && !draft.some(p => p.target < 0 || !Number.isFinite(p.target)) && changes.length > 0, total, issues, changes, impact }
}

/* ---------- Calendar moments ---------- */

/** Moments added to the calendar, for Atlas's calendar band. */
export const themesOf = (s: State) => s.strategy.moments.filter(m => m.status === 'added').map(({ id, name, start, end, why }) => ({ id, name, start, end, why }))
/** The next moment Sage should raise: undecided, starting within 3 weeks. */
export const nextMoment = (s: State, t = now(s)) => s.strategy.moments.find(m => !m.status && m.start - MOMENT_LEAD <= t && m.end > t && !s.handoffs.some(h => cardOf(h)?.moment === m.id))
const dateRange = (m: Moment) => (dateLabel(m.start) === dateLabel(m.end) ? dateLabel(m.start) : `${dateLabel(m.start)}–${dateLabel(m.end)}`)

/** Atlas's ideas for a moment, through his entry point for ideas. */
const momentSeeds = (m: Moment): IdeaSeed[] => m.ideas.map((x, n) => ({
  key: `${m.id}-${n + 1}`, kind: 'post', title: x.title, why: m.why, confidence: 78, pillar: x.pillar, networks: [x.network], action: 'atlas-plan',
  copy: { [x.network]: x.copy }, media: x.media, day: Math.round((m.start - T(0, 0, 0)) / DAY), topic: m.id,
  sources: [{ type: 'calendar', agent: 'sage', label: m.name, proof: m.why, link: '/strategy' }],
}))

/** Sage raises a moment: a Desk card on Suggest and Draft, added on its own on Act. */
export function raiseMoment(s: State, m: Moment): State {
  if (actionOf(s, 'sage', 'sage-moments')?.autonomy === 'act') return addMoment(s, m.id, { why: 'Calendar moments, set to Act' })
  return pushHandoff(s, {
    agent: 'sage', kind: 'decision', urgency: 'week', topic: 'Calendar moment', action: 'sage-moments', ref: m.id, group: 'look',
    title: `${m.name}: ${dateRange(m)}`, context: m.why, why: 'Calendar moments are set to Suggest: you decide what goes in the calendar.', confidence: 80, link: '/strategy',
    preview: { type: 'plan', title: `Ideas for Atlas · ${m.pillars.join(', ')}`, lines: [], items: m.ideas.map(x => ({ network: x.network, title: x.title, media: x.media })) },
    options: [{ label: 'Add to the calendar', recommended: true }, { label: 'Not this year' }],
    sources: [{ label: m.why, from: m.source }],
    sage: { moment: m.id },
  })
}

/** A moment goes in the calendar and Atlas gets its ideas. Undo takes both back. */
function addMoment(s: State, id: string, o: { card?: Handoff; why?: string }): State {
  const m = s.strategy.moments.find(x => x.id === id)
  if (!m || m.status === 'added') return s
  const before = s.strategy.moments
  const cards = s.handoffs.filter(h => h.id !== o.card?.id && cardOf(h)?.moment === id)
  let next = patch({ ...s, handoffs: s.handoffs.filter(h => !cards.includes(h)) }, { moments: before.map(x => (x.id === id ? { ...x, status: 'added' } : x)) })
  const seeds = momentSeeds(m)
  next = arriveIdeas(next, seeds, 'continuous', 'sage')
  return pushLog(next, {
    agent: 'sage', text: `Added “${m.name}” (${dateRange(m)}) to the calendar, with ${seeds.length} ideas for Atlas`, status: o.why ? 'done' : 'approved', reason: o.why ?? 'You added it',
    link: '/strategy', undoMinutes: o.card ? undefined : o.why ? 30 : 10, restore: o.card ? undefined : cards,
    sage: { card: o.card?.id, moments: before, ideas: seeds.map(x => x.key) },
  })
}

function skipMoment(s: State, id: string): State {
  const m = s.strategy.moments.find(x => x.id === id)
  if (!m || m.status) return s
  const cards = s.handoffs.filter(h => cardOf(h)?.moment === id)
  const next = patch({ ...s, handoffs: s.handoffs.filter(h => !cards.includes(h)) }, { moments: s.strategy.moments.map(x => (x.id === id ? { ...x, status: 'skipped' } : x)) })
  return pushLog(next, { agent: 'sage', text: `Left “${m.name}” out of the calendar this year`, status: 'rejected', reason: 'Your call', link: '/strategy', undoMinutes: 10, restore: cards, sage: { moments: s.strategy.moments } })
}

/* ---------- Campaign labels: Atlas's posts carry it, Nova labels the conversations ---------- */

/** What Nova matches to label a campaign's conversations: its name, its hashtags, its product. */
export function labelWords(c: Campaign): string[] {
  const tags = c.messages.flatMap(m => m.match(/#\w+/g) ?? [])
  return [...new Set([c.name.toLowerCase(), ...tags.map(t => t.toLowerCase()), ...(c.name.split(' ').length > 2 ? [c.name.split(' ').slice(0, 2).join(' ').toLowerCase()] : [])])]
}
export const novaRuleFor = (s: State, c: Campaign) => s.inbox.rules.find(r => r.then.op === 'label' && r.then.value === c.name)

/** Sage asks Nova, through her own Inbox rules, to label the campaign's conversations, now and as they come. */
export function askNovaToLabel(s: State, c: Campaign): State {
  if (novaRuleFor(s, c)) return s
  let next = s.inbox.labels.includes(c.name) ? s : reduceInbox(s, { type: 'inbox/labelAdd', name: c.name })
  next = reduceInbox(next, { type: 'inbox/ruleAdd', rule: { words: labelWords(c), then: { op: 'label', value: c.name } }, applyNow: true, origin: `Sage · ${c.name} campaign` })
  return { ...next, notice: s.notice }
}

/** The campaign's label across agents: Atlas's posts and Nova's conversations that carry it. */
export function labelStats(s: State, c: Campaign) {
  const posts = s.publishing.posts.filter(p => p.campaignId === c.id || p.labels?.includes(c.name) || p.campaign === c.name)
  const convs = s.inbox.convs.filter(x => x.labels?.includes(c.name))
  const latest = [...convs].sort((a, b) => b.at - a.at)[0]
  return {
    posts: posts.length, published: posts.filter(p => p.status === 'published').length, convs: convs.length,
    latest: latest && { author: latest.author, text: latest.messages.find(m => m.from === 'them')?.text ?? '' },
    rule: novaRuleFor(s, c),
  }
}

/* ---------- What waits for Sam (Strategy › Campaigns, the rail badge) ---------- */

/**
 * Decisions on Strategy, grouped by gesture: plans to approve, moments Sage raised (3 weeks before),
 * and the changes Sage proposes (live-campaign adjustments and pillar or cadence proposals). The rail badge counts exactly this.
 */
// ponytail: groupOf (app/reducer) for Sage's cards, kept here because importing the reducer into a slice loops the modules.
const isNeed = (h: Handoff) => (h.group ? h.group === 'need' : h.kind !== 'news' && h.kind !== 'alert')
export function strategyNeeds(s: State, t = now(s)) {
  const plans = s.strategy.campaigns.filter(c => c.status === 'review')
  const moments = s.strategy.moments.filter(m => !m.status && m.end > t && m.start - MOMENT_LEAD <= t)
  const adjustments = s.strategy.campaigns.filter(c => c.status === 'live').flatMap(c => c.adjustments.filter(a => a.status === 'proposed').map(a => ({ c, a })))
  // Sage's open Desk cards, minus those that raise a plan, adjustment or moment already listed: one row per decision.
  const kits = kitsToSend(s)
  const shown = (h: Handoff) => { const k = cardOf(h)
    return (h.topic === 'Campaign plan' && plans.some(c => c.id === h.ref)) || (h.topic === 'Advocacy campaign' && kits.some(x => x.id === h.ref)) || (!!k?.adjust && adjustments.some(x => x.a.id === k.adjust)) || (!!k?.moment && moments.some(m => m.id === k.moment)) }
  return {
    cards: s.handoffs.filter(h => h.agent === 'sage' && !h.lane && isNeed(h) && !shown(h)),
    plans,
    moments,
    adjustments,
    proposals: s.strategy.proposals.filter(p => p.status === 'proposed'),
    kits,
  }
}
export const strategyNeedsCount = (s: State) => Object.values(strategyNeeds(s)).reduce((n, xs) => n + xs.length, 0)
