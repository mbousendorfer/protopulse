import { strategyNeedsCount } from './slice'
// Sage · Strategy: everything Sage plugs into the core (see src/app/agents-registry.ts).
import { defineIntent, type AgentModule } from '../../app/agent-module'
import { HBars, LineChart } from '../../ui/charts'
import { campaignStatus, campaignsDue, closeCampaigns, findCampaign, onResolveStrategy, onUndoStrategy, pillarProposal, pillarStatus } from './slice'
import { SCRIPT } from './script'
import { leaderboard, participation } from '../../data/advocacy'
import { addKit, audienceLine, audienceOf, buildFromPost, buildKit, listNames } from '../advocacy/campaigns'
import { kitStats } from '../advocacy/stats'
import { brandOf, ctaUrls } from '../playbook/slice'
import type { State } from '../../app/state'

declare module '../../data/command' {
  interface IntentTypes {
    campaign: { brief: string }
    campaignStatus: { name?: string }
    pillars: { pillar?: string }
    pillarChange: { pillar: string; more: boolean }
    advocates: { list?: string }
    kit: { about: string; campaignId?: string }
    kitStats: { name?: string }
    brand: object
  }
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const PILLAR = /\b(community|gear that lasts|trail stories|repair(?: & care| and care)?)\b/
const pillarName = (m: string) => (m.startsWith('repair') ? 'Repair & care' : m.split(' ').map(cap).join(' ').replace('That', 'that'))

const campaign = defineIntent({
  kind: 'campaign', owner: 'sage', order: 50,
  parse: (t, { raw }) => (/^brief\b|campaign|launch/.test(t) ? { kind: 'campaign', brief: raw.replace(/^\s*(sage[,:]?\s*)?(brief:?\s*)?/i, '').trim() } : undefined),
  bar: (i, { go }) => ({
    text: `Got the brief. I’m opening Strategy to turn “${i.brief}” into a campaign plan: goal, phases, posts and who does what.`,
    after: () => setTimeout(() => go(`/strategy/new?brief=${encodeURIComponent(i.brief)}&auto=1`), 600),
  }),
  chat: i => ({ replies: [{ from: 'sage', text: 'I can turn that into a full campaign plan: goal, phases, posts and who does what. It takes me about a minute.', card: { type: 'brief', text: cap(i.brief), status: 'proposed' } }], effects: [] }),
})

/** “How is Trail Week doing?”: the campaign page's numbers, in a sentence. */
const campaignStatusIntent = defineIntent({
  kind: 'campaignStatus', owner: 'sage', order: 45,
  parse: t => {
    if (!/campaign|launch|trail week|repair friday|gift guide/.test(t) || !/how|doing|going|status|progress|on track|behind|ahead/.test(t)) return
    const m = t.match(/(?:how(?:'?s| is| are)|is) (?:the )?(.+?) (?:campaign )?(?:doing|going|performing|tracking|on track|behind|ahead)/)
    return { kind: 'campaignStatus', name: m?.[1] }
  },
  bar: (i, { s, go }) => {
    const c = findCampaign(s, i.name)
    if (!c) return { text: 'No campaign yet. Write me a two-line brief and I’ll build the plan.', ctas: [{ label: 'New campaign brief', primary: true, run: () => go('/strategy/new') }] }
    const st = campaignStatus(s, c)
    return {
      text: st.text,
      visual: c.actual.length ? <LineChart label="Plan versus actual" labels={c.planned.map((_, n) => `Day ${n}`)} h={150} series={[{ name: 'Planned', data: c.planned, dashed: true, tone: 'faint' }, { name: 'Actual', data: c.actual, color: 'var(--a-sage)' }]} /> : undefined,
      sources: [`Strategy › ${c.name}`, 'Goal tracking by Iris'],
      ctas: [{ label: 'Open the campaign', primary: true, run: () => go(`/strategy/campaigns/${c.id}`) }],
    }
  },
  chat: (i, { s }) => {
    const c = findCampaign(s, i.name)
    if (!c) return { replies: [{ from: 'sage', text: 'No campaign yet. Write me a two-line brief and I’ll build the plan.' }], effects: [] }
    const st = campaignStatus(s, c)
    return {
      replies: [{ from: 'sage', text: st.text, ...(c.actual.length ? { card: { type: 'chart' as const, label: `${c.name}: ${c.goal.label.replace(' (€)', '')} so far`, value: c.goal.current.toLocaleString('en-GB'), delta: st.trajectory ? `${st.trajectory}% of trajectory` : `${st.pct}% of goal`, down: !!st.trajectory && st.trajectory < 100, series: c.actual, sources: [`Strategy › ${c.name}`] } } : {}) }],
      effects: [],
    }
  },
})

/** “Is Community behind?”: pillar shares against Sage's targets, read from Atlas's posts. */
const pillars = defineIntent({
  kind: 'pillars', owner: 'sage', order: 46,
  parse: t => {
    const p = t.match(PILLAR)?.[1]
    if (/pillar|content mix|cadence/.test(t) || (p && /behind|ahead|on track|under|over|enough|how|where|doing|share/.test(t))) return { kind: 'pillars', pillar: p && pillarName(p) }
  },
  bar: (i, { s, go }) => {
    const rows = pillarStatus(s)
    const me = rows.find(r => r.name === i.pillar)
    const worst = rows[0]
    const line = (r: typeof worst) => `${r.name} is at ${r.actual}% of posts against a target of ${r.target}%`
    return {
      text: me ? `${line(me)}, ${me.gap < -5 ? 'behind' : me.gap > 5 ? 'ahead' : 'on track'}. ${me.gap < -5 ? 'Ask me for more of it and I’ll propose the change.' : ''}`.trim() : `${line(worst)}: the one furthest behind. Over the last 30 days, from what Atlas published.`,
      visual: <HBars items={rows.map(r => ({ label: r.name, value: r.actual, sub: `target ${r.target}%` }))} format={v => `${v}%`} highlight={me?.name ?? worst.name} color="var(--a-sage)" />,
      sources: ['Atlas’s posts, last 30 days', 'Sage’s pillar targets'],
      ctas: [{ label: 'Open Pillars and cadence', primary: true, run: () => go('/strategy/pillars') }],
    }
  },
  chat: (i, { s }) => {
    const rows = pillarStatus(s)
    const me = rows.find(r => r.name === i.pillar) ?? rows[0]
    return { replies: [{ from: 'sage', text: `${me.name} is at ${me.actual}% of posts over the last 30 days, against a target of ${me.target}%. ${rows.filter(r => r !== me).map(r => `${r.name} ${r.actual}% (target ${r.target}%)`).join(', ')}.`, card: { type: 'chart', label: 'Share of posts by pillar (%)', value: `${me.actual}%`, delta: `target ${me.target}%`, down: me.gap < 0, series: rows.map(r => r.actual), labels: rows.map(r => r.name.split(' ')[0]), sources: ['Atlas’s posts · last 30 days'] } }], effects: [] }
  },
})

/** “Put more Community in the mix”: pillars are locked, so Sage writes the proposal and Sam applies it. */
const pillarChange = defineIntent({
  kind: 'pillarChange', owner: 'sage', order: 44,
  parse: t => {
    const p = t.match(PILLAR)?.[1]
    const dir = t.match(/\b(more|less|fewer|raise|increase|lower|cut|reduce)\b/)?.[1]
    return p && dir ? { kind: 'pillarChange', pillar: pillarName(p), more: /more|raise|increase/.test(dir) } : undefined
  },
  bar: (i, { s, d, go }) => {
    const p = pillarProposal(s, i.pillar, i.more)
    if (!p) return { text: `I can’t move ${i.pillar} that way without dropping another pillar under 5%.`, ctas: [{ label: 'Open Pillars and cadence', run: () => go('/strategy/pillars') }] }
    return {
      text: `${p.why} I’d ${p.text.charAt(0).toLowerCase() + p.text.slice(1)}. Pillars are yours to change: I’ll add it to my proposals and you apply it.`,
      sources: ['Atlas’s posts, last 30 days', 'Sage’s pillar targets'],
      ctas: [{ label: 'Add to Sage’s proposals', primary: true, run: () => { d({ type: 'strategy/propose', proposal: p }); go('/strategy/pillars') } }],
    }
  },
  chat: (i, { s }) => {
    const p = pillarProposal(s, i.pillar, i.more)
    if (!p) return { replies: [{ from: 'sage', text: `I can’t move ${i.pillar} that way without dropping another pillar under 5%.` }], effects: [] }
    return {
      replies: [{ from: 'sage', text: `${p.why} I added it to my proposals in Strategy: ${p.text}. Pillars are yours to change, so you apply it there.`, card: { type: 'list', items: [{ title: p.text, agent: 'sage', meta: 'Proposal · waiting for you', link: '/strategy/pillars' }] } }],
      effects: [st => (st.strategy.proposals.some(x => x.text === p.text && x.status === 'proposed') ? st : { ...st, strategy: { ...st.strategy, proposals: [p, ...st.strategy.proposals] } })],
    }
  },
})

/** “How many advocates do we have?”, “Who shares the most?”: the Advocates tab's numbers, read from the state. */
function advocatesAnswer(s: State, list?: string) {
  const l = list ? s.strategy.lists.find(x => x.name.toLowerCase().includes(list)) : undefined
  const xs = l ? s.strategy.advocates.filter(a => l.members.includes(a.id)) : s.strategy.advocates
  const internal = xs.filter(a => a.type === 'internal').length
  const pending = xs.filter(a => a.invite === 'pending').length
  const top = leaderboard(xs).slice(0, 3)
  const text = `${l ? `${l.name} has` : 'You have'} ${xs.length} advocates: ${internal} internal and ${xs.length - internal} external${pending ? `, ${pending} with a pending invitation` : ''}. ${top.length ? `Top sharers: ${top.map(a => `${a.name} (${participation(a)}% of campaigns shared, ${a.stats.visits} visits)`).join(', ')}.` : ''}`.trim()
  return { text, top, to: l ? '/strategy/advocates/lists' : '/strategy/advocates' }
}
const advocates = defineIntent({
  kind: 'advocates', owner: 'sage', order: 47,
  parse: t => (/\badvocates?\b|ambassadors?|diffusion list|leaderboard|who shares/.test(t) ? { kind: 'advocates', list: t.match(/(workshop|guides|whole team|customers|creators)/)?.[1] } : undefined),
  bar: (i, { s, go }) => {
    const a = advocatesAnswer(s, i.list)
    return {
      text: a.text,
      visual: a.top.length ? <HBars items={leaderboard(s.strategy.advocates).slice(0, 5).map(x => ({ label: x.name, value: participation(x), sub: `${x.stats.shares} shares` }))} format={v => `${v}%`} color="var(--a-sage)" /> : undefined,
      sources: ['Strategy › Advocates', 'Leaderboard: campaigns shared ÷ received'],
      ctas: [{ label: 'Open Advocates', primary: true, run: () => go(a.to) }],
    }
  },
  chat: (i, { s }) => {
    const a = advocatesAnswer(s, i.list)
    return { replies: [{ from: 'sage', text: a.text, ...(a.top.length ? { card: { type: 'list' as const, items: a.top.map(x => ({ title: x.name, agent: 'sage' as const, meta: `${participation(x)}% shared · ${x.stats.visits} visits`, link: '/strategy/advocates/leaderboard' })) } } : {}) }], effects: [] }
  },
})

/** Atlas's post a sentence names (« the Lac Blanc reel »). */
function postFor(s: State, about: string) {
  if (!/\b(post|reel|video|carousel|photo|clip)\b/i.test(about)) return
  const words = about.toLowerCase().replace(/\b(the|our|a|an|post|kit)\b/g, ' ').split(/\W+/).filter(w => w.length > 2)
  if (words.length < 2) return
  const score = (t: string) => words.filter(w => t.toLowerCase().includes(w)).length
  // The post sharing the most words (2 at least), the latest on a tie.
  const best = [...s.publishing.posts].sort((a, b) => score(b.text) - score(a.text) || b.at - a.at)[0]
  return best && score(best.text) >= 2 ? best : undefined
}
/** “Send Trail Week to our advocates”, “An advocacy campaign about the repair programme”: Sage prepares the kit. */
const kit = defineIntent({
  kind: 'kit', owner: 'sage', order: 43,
  parse: (t, { raw }) => {
    if (!/advocacy (campaign|kit)|(to|with) (our |the )?advocates|ambassadors? campaign/.test(t)) return
    const live = /trail week|repair friday|gift guide/.exec(t)?.[0]
    const about = raw.replace(/^\s*(sage[,:]?\s*)?/i, '').replace(/^(prepare|send|make|create|start|run|share)\s+(an?\s+)?/i, '').replace(/advocacy (campaign|kit)\s*(about|for|on)?\s*/i, '').replace(/\s*(to|with) (our |the )?advocates\.?$/i, '').trim()
    return { kind: 'kit', about: live ? live.replace(/\b\w/g, c => c.toUpperCase()) : about || 'Our latest news' }
  },
  bar: (i, { s, d, go }) => {
    const c = s.strategy.campaigns.find(x => x.status === 'live' && x.name.toLowerCase() === i.about.toLowerCase())
    const p = c ? undefined : postFor(s, i.about)
    const k = (p && buildFromPost(s, p.id)) || buildKit(s, { about: c ? c.messages[0] ?? c.name : i.about, campaignId: c?.id })
    if (p) return {
      text: `I’ll make “${k.name}” from Atlas’s post for ${listNames(s, k)}: ${audienceLine(audienceOf(s, k))}. ${k.why.split('. ').slice(1).join('. ') || 'It waits for your approval.'}`,
      sources: ['Publishing › Atlas’s post', 'Strategy › Advocates'],
      ctas: [{ label: 'Prepare it', primary: true, run: () => { d({ type: 'strategy/adv/fromPost', postId: p.id }); go('/strategy') } }],
    }
    return {
      text: `I’ll prepare “${k.name}” for ${listNames(s, k)}: ${audienceLine(audienceOf(s, k))}, ${k.copies.length} suggested copies. It waits for your approval, and the emails leave 10 minutes after it.`,
      sources: ['Strategy › Advocates', 'Guardrail: 1 advocacy email per advocate a week'],
      ctas: [{ label: 'Prepare it', primary: true, run: () => { d({ type: 'strategy/adv/prepare', input: { about: k.about, campaignId: c?.id } }); go('/strategy') } }],
    }
  },
  chat: (i, { s }) => {
    const c = s.strategy.campaigns.find(x => x.status === 'live' && x.name.toLowerCase() === i.about.toLowerCase())
    const p = c ? undefined : postFor(s, i.about)
    const k = (p && buildFromPost(s, p.id)) || buildKit(s, { about: c ? c.messages[0] ?? c.name : i.about, campaignId: c?.id })
    return {
      replies: [{ from: 'sage', text: `Prepared “${k.name}” for ${listNames(s, k)}: ${audienceLine(audienceOf(s, k))}. It’s in Strategy › Campaigns, waiting for your approval.`, card: { type: 'list', items: [{ title: k.name, agent: 'sage', meta: 'Advocacy campaign · draft', link: '/strategy' }] } }],
      effects: [st => addKit(st, { ...k }, { asked: true })],
    }
  },
})

/** “How did the Trail Week kit do?”: the kit page's Overview, in a sentence. */
function kitAnswer(s: State, name?: string) {
  const sent = s.strategy.kits.filter(k => k.sent).sort((a, b) => b.sent! - a.sent!)
  const k = (name && sent.find(x => x.name.toLowerCase().includes(name))) || sent[0]
  if (!k) return { text: 'No advocacy campaign has gone out yet. Ask me to prepare one.' }
  const st = kitStats(k)
  const best = st.best && s.strategy.advocates.find(a => a.id === st.best!.id)
  return { k, st, text: `${k.name}: ${st.contacted} contacted, ${st.opened} opened, ${st.clicked} clicked, ${st.shares} shares by ${st.sharers} advocates, ${st.visits} visits.${best ? ` Best advocate: ${best.name} (${st.best!.visits} visits).` : ''}` }
}
const kitStatsIntent = defineIntent({
  kind: 'kitStats', owner: 'sage', order: 42,
  parse: t => (/\bkit\b|advocacy campaign/.test(t) && /how|did|doing|going|results|stats|shares|visits/.test(t) ? { kind: 'kitStats', name: t.match(/(trail week|repair friday|storm jacket)/)?.[1] } : undefined),
  bar: (i, { s, go }) => {
    const a = kitAnswer(s, i.name)
    return { text: a.text, sources: a.k ? [`Strategy › ${a.k.name}`] : [], ctas: a.k ? [{ label: 'Open the campaign', primary: true, run: () => go(`/strategy/advocacy/${a.k!.id}/performance`) }] : [] }
  },
  chat: (i, { s }) => ({ replies: [{ from: 'sage', text: kitAnswer(s, i.name).text }], effects: [] }),
})

/** “Who is our audience?”, “Which links do we push?”: the Playbook's Brand section, read from the state. */
const brandAnswer = (s: State) => {
  const b = brandOf(s)
  return `Our primary audience is ${b.primary || 'not set'}${b.audiences.length > 1 ? `, then ${b.audiences.filter(x => x !== b.primary).join(', ')}` : ''}. Objective: ${b.objective || 'not set'}; the action we ask for: ${b.action || 'not set'}. Links for readers: ${ctaUrls(s).join(', ') || 'none yet'}. Language: ${b.language}.`
}
const brand = defineIntent({
  kind: 'brand', owner: 'sage', order: 48,
  parse: t => (/our (target )?audience|who (do|are) we (target|talk|write)|brand (brief|summary)|links? (do we|for readers)|cta url|our objective/.test(t) ? { kind: 'brand' } : undefined),
  bar: (_i, { s, go }) => ({ text: brandAnswer(s), sources: ['Playbook › Brand'], ctas: [{ label: 'Open Brand', primary: true, run: () => go('/agents/rules?section=brand') }] }),
  chat: (_i, { s }) => ({ replies: [{ from: 'sage', text: brandAnswer(s) }], effects: [] }),
})

const sage: AgentModule = {
  needs: strategyNeedsCount,
  id: 'sage',
  script: SCRIPT,
  onResolve: onResolveStrategy,
  onUndo: onUndoStrategy,
  due: campaignsDue,
  tick: closeCampaigns,
  intents: [campaign, campaignStatusIntent, pillars, pillarChange, advocates, kit, kitStatsIntent, brand],
  testerStats: ev => [['Advocacy changes', ev.filter(e => e.kind === 'advocacy/edit').length], ['Advocacy reminders sent', ev.filter(e => e.kind === 'advocacy/remind').length], ['Advocate invitations', ev.filter(e => e.kind === 'advocacy/invite').length]],
  // Moderator › Hard to see: what a tester rarely stumbles on (⇧D).
  triggers: [{ event: 'ev-trajectory', to: '/strategy/campaigns/trail-week' }, { event: 'ev-campaign-end', to: '/strategy/campaigns/trail-week' }, { event: 'ev-moment', to: '/' }, { event: 'ev-adv-confirm', to: '/strategy/advocates/lists' }, { event: 'ev-adv-ready', to: '/strategy' }, { event: 'ev-adv-results', to: '/strategy' }, { event: 'ev-adv-candidates', to: '/strategy/advocates' }],
}
export default sage
