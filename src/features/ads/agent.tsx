// Vega · Ads: everything Vega plugs into the core (see src/app/agents-registry.ts).
import { defineIntent, type AgentModule } from '../../app/agent-module'
import type { ScriptEvent } from '../../data/script'
import { ADS } from '../../data/ads'
import { adBotWave } from '../inbox/slice'
import { adsNeeds, budgetLine, cpa, cpaCap, findAd, onResolveAds, onUndoAds, raiseWaste, reduceAds, wasting } from './slice'

declare module '../../data/command' {
  interface IntentTypes {
    adBudget: object
    adWaste: object
    adPause: { name?: string }
    adBoost: { post: string; amount: number }
  }
}

const reel = ADS.find(a => a.id === 'ad-reel')!

/** Vega's scripted events. `order` places each one in the shared feed (see the registry). */
const SCRIPT: ScriptEvent[] = [
  { id: 'ev-ad-waste', order: 145, agent: 'vega', label: 'Vega · An ad over the cost cap', tag: 'ads', run: s => raiseWaste(s) },
  {
    id: 'ev-ad-variant', order: 175, agent: 'vega', label: 'Vega · A tiring ad gets a variant', tag: 'ads',
    handoff: {
      agent: 'vega', kind: 'approval', urgency: 'week', topic: 'Ad creative', action: 'vega-variant', ref: reel.id,
      title: 'Add a second hook to the Trail Week reel?', context: 'People who saw it 3 times or more click 40% less. A new first line usually brings it back.',
      why: 'Variants are set to Draft. Same €25 a day, split between the two.', confidence: 71, link: '/ads',
      preview: { type: 'plan', title: 'Variant B', lines: ['Hook: “3 days, 1 pack, 0 regrets.”', 'Same video, first 2 seconds recut on the summit shot', 'Runs next to the current one; Vega keeps the better one after 4 days'] },
      vega: { ad: reel.id, add: { ...reel, id: 'ad-reel-b', name: 'Trail Week reel, variant B: 3 days, 1 pack', spend: 0, results: 0, age: 0, trend: Array(14).fill(0) } },
    },
  },
  {
    id: 'ev-ad-realloc', order: 195, agent: 'vega', label: 'Vega · Move budget to the ad that works', tag: 'ads',
    handoff: {
      agent: 'vega', kind: 'decision', urgency: 'today', topic: 'Ad budget', action: 'vega-realloc', ref: 'ad-summit',
      title: 'Move €10 a day from the Summit ad to the TikTok ad?', context: 'Summit Bottle: €17.09 per sign-up and falling. Pack in 30 seconds: €2.34 and rising.',
      why: 'Budget moves are locked to Suggest. Same total: €35 a day.', confidence: 78, link: '/ads',
      options: [{ label: 'Move €10 a day', recommended: true }, { label: 'Keep the split' }],
      vega: { ad: 'ad-summit', set: { daily: 10 }, was: { daily: 20 }, also: { ad: 'ad-tiktok', set: { daily: 25 }, was: { daily: 15 } } },
    },
  },
  { id: 'ev-ad-bots', order: 207, agent: 'vega', label: 'Vega · bot comments under an ad (spam)', tag: 'spam', run: s => adBotWave(s) },
  {
    id: 'ev-ad-audience', order: 215, agent: 'vega', label: 'Vega · Narrow an audience', tag: 'ads',
    handoff: {
      agent: 'vega', kind: 'approval', urgency: 'week', topic: 'Ad audience', action: 'vega-audience', ref: 'ad-summit', chain: ['iris', 'vega'],
      title: 'Narrow the Summit Bottle audience to 25–44?', context: 'Iris: 9 of its 11 sign-ups are 25–44. The 45–65 half takes 58% of the spend.',
      why: 'Audience changes are set to Suggest.', confidence: 68, link: '/ads',
      preview: { type: 'plan', title: 'Audience', lines: ['Before: Outdoor interests, 35–65, France', 'After: Outdoor interests, 25–44, France and Switzerland'] },
      vega: { ad: 'ad-summit', set: { audience: 'Outdoor interests, 25–44, France and Switzerland' }, was: { audience: 'Outdoor interests, 35–65, France' } },
    },
  },
]

const adBudget = defineIntent({
  kind: 'adBudget', owner: 'vega', order: 44,
  parse: t => (/\bad (budget|spend)|paid (spend|budget)|boost budget|\broas\b|how('?s| are| is) (the |my |our )?ads|ads? doing/.test(t) ? { kind: 'adBudget' } : undefined),
  bar: (_i, { s, go }) => ({ text: budgetLine(s), sources: ['Ads › Campaigns', 'Vega’s guardrails'], ctas: [{ label: 'Open Ads', primary: true, run: () => go('/ads') }] }),
  chat: (_i, { s }) => ({ replies: [{ from: 'vega', text: budgetLine(s) }], effects: [] }),
})

const wasteText = (s: Parameters<typeof wasting>[0]) => {
  const w = wasting(s)
  if (!w.length) return `No live ad is over the €${cpaCap(s)} cost cap. Nothing is wasting money right now.`
  const a = w[0]
  return `${a.name}: €${cpa(a).toFixed(2)} per ${a.result.replace(/s$/, '')}, over the €${cpaCap(s)} cap, and falling. Pausing it saves €${a.daily} a day.`
}
const adWaste = defineIntent({
  kind: 'adWaste', owner: 'vega', order: 43,
  parse: t => (/wasting|which ad|worst ad|ads? (is|are) (too )?expensive|cost per (result|sign-?up)/.test(t) ? { kind: 'adWaste' } : undefined),
  bar: (_i, { s, d, go }) => {
    const a = wasting(s)[0]
    return { text: wasteText(s), sources: ['Ads › Campaigns'], ctas: a ? [{ label: 'Pause it', primary: true, run: () => d({ type: 'ads/pause', id: a.id }) }, { label: 'Open Ads', run: () => go('/ads') }] : [{ label: 'Open Ads', run: () => go('/ads') }] }
  },
  chat: (_i, { s }) => ({ replies: [{ from: 'vega', text: wasteText(s) + (wasting(s).length ? ' I’ve put the pause on your Desk.' : '') }], effects: [raiseWaste] }),
})

const adPause = defineIntent({
  kind: 'adPause', owner: 'vega', order: 42,
  parse: t => {
    const m = t.match(/^(?:pause|stop|turn off) (?:the )?(.+?) ad\b/)
    return m ? { kind: 'adPause', name: m[1] } : undefined
  },
  bar: (i, { s, d, go }) => {
    const a = findAd(s, i.name)
    if (!a) return { text: `I can’t find a “${i.name}” ad.`, ctas: [{ label: 'Open Ads', primary: true, run: () => go('/ads') }] }
    if (a.status !== 'live') return { text: `${a.name} isn’t running.`, ctas: [{ label: 'Open Ads', run: () => go('/ads') }] }
    return { text: `${a.name}: €${a.spend} spent, €${cpa(a).toFixed(2)} per ${a.result.replace(/s$/, '')}. Pausing saves €${a.daily} a day; you can undo for 10 minutes.`, ctas: [{ label: 'Pause it', primary: true, run: () => d({ type: 'ads/pause', id: a.id }) }] }
  },
  chat: (i, { s }) => {
    const a = findAd(s, i.name)
    return { replies: [{ from: 'vega', text: a ? `Done: ${a.name} is paused. It saves €${a.daily} a day.` : `I can’t find a “${i.name}” ad.` }], effects: a && a.status === 'live' ? [x => reduceAds(x, { type: 'ads/pause', id: a.id })] : [] }
  },
})

const adBoost = defineIntent({
  kind: 'adBoost', owner: 'vega', order: 41,
  parse: (t, { raw }) => {
    const m = t.match(/^boost (?:the )?(.+?)(?: with| for)? €?(\d+)\s*€?$/)
    return m ? { kind: 'adBoost', post: raw.replace(/^\s*(vega[,:]?\s*)?boost (the )?/i, '').replace(/\s*(with|for)?\s*€?\d+\s*€?\s*$/i, '').trim(), amount: +m[2] } : undefined
  },
  bar: (i, { s, d }) => {
    return {
      text: `€${i.amount} of paid ad spend on “${i.post}” over 3 days, billed to Fernway’s ad account. ${budgetLine(s).split('.')[0]}.`,
      ctas: [{ label: `Confirm €${i.amount} boost`, primary: true, run: () => d({ type: 'ads/boost', post: i.post, amount: i.amount, days: 3, via: 'You asked in ⌘K' }) }],
    }
  },
  chat: i => ({ replies: [{ from: 'vega', text: 'Here’s the boost. It goes out once you confirm.', card: { type: 'boost', post: i.post, amount: i.amount, status: 'proposed' } }], effects: [] }),
})

const vega: AgentModule = {
  id: 'vega',
  needs: adsNeeds,
  script: SCRIPT,
  onResolve: onResolveAds,
  onUndo: onUndoAds,
  intents: [adBudget, adWaste, adPause, adBoost],
  triggers: [{ event: 'ev-ad-waste', to: '/' }, { event: 'ev-ad-variant', to: '/' }, { event: 'ev-ad-audience', to: '/' }, { event: 'ev-ad-realloc', to: '/' }, { event: 'ev-ad-bots', to: '/inbox?view=hidden' }],
}
export default vega
