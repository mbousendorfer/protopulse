import type { State } from '../../app/state'
import type { AgentId, Network, PlaybookRule, RuleKind } from '../../app/types'
import { addRule, pushHandoff } from '../../app/core'
import { BANNED, BRAND, ESCALATIONS, FACTS, PREFERRED, RULES, VOICE, validUrl, type Brand, type Escalation, type Voice } from '../../data/playbook'

export type PlaybookState = {
  rules: PlaybookRule[]
  voice: Voice
  banned: string[]
  preferred: { use: string; instead: string }[]
  escalate: Escalation[]
  /** Audience, goals, links and language. `undefined` until Sam edits it on Day 1: read it with `brandOf`. */
  brand?: Brand
}

export const initialPlaybook = (): PlaybookState => ({
  rules: structuredClone([...RULES, ...FACTS]),
  voice: { ...VOICE },
  banned: [...BANNED],
  preferred: structuredClone(PREFERRED),
  escalate: structuredClone(ESCALATIONS),
  brand: structuredClone(BRAND),
})

export type PlaybookAction =
  | { type: 'playbook/voice'; key: keyof Voice; value: number }
  | { type: 'playbook/addRule'; kind: RuleKind; text: string; agents: AgentId[]; origin: string; quiet?: boolean }
  | { type: 'playbook/editRule'; id: string; text: string }
  | { type: 'playbook/toggleRule'; id: string }
  | { type: 'playbook/deleteRule'; id: string }
  | { type: 'playbook/restoreRule'; rule: PlaybookRule; index: number }
  | { type: 'playbook/banned'; word: string; add: boolean }
  | { type: 'playbook/preferred'; use: string; instead?: string; add: boolean }
  | { type: 'playbook/escalate'; id: string; on?: boolean; to?: 'sam' | 'claire'; label?: string }
  | { type: 'playbook/escalateAdd'; rule: Escalation }
  | { type: 'playbook/escalateDelete'; id: string }
  | { type: 'playbook/brand'; patch: Partial<Brand> }
  // ponytail: the command bar owns no slice, so its one write (a brief to Atlas) rides on this prefix. Move to a `command/` slice if it grows.
  | { type: 'playbook/briefAtlas'; title: string; network: Network; slot: string; text: string; brief: string }

const set = (s: State, p: Partial<PlaybookState>): State => ({ ...s, playbook: { ...s.playbook, ...p } })

export function reducePlaybook(s: State, a: PlaybookAction): State {
  const pb = s.playbook
  switch (a.type) {
    case 'playbook/voice':
      return set(s, { voice: { ...pb.voice, [a.key]: a.value } })
    case 'playbook/addRule': {
      // The add form says so before you submit; a duplicate never lands twice.
      if (pb.rules.some(r => r.text.toLowerCase() === a.text.toLowerCase())) return s
      return addRule(s, { kind: a.kind, text: a.text, agents: a.agents, origin: a.origin })
    }
    case 'playbook/editRule':
      return set(s, { rules: pb.rules.map(r => (r.id === a.id ? { ...r, text: a.text, origin: 'Edited by you' } : r)) })
    case 'playbook/toggleRule':
      return set(s, { rules: pb.rules.map(r => (r.id === a.id ? { ...r, paused: !r.paused } : r)) })
    case 'playbook/deleteRule':
      return set(s, { rules: pb.rules.filter(r => r.id !== a.id) })
    case 'playbook/restoreRule': {
      const rules = pb.rules.filter(r => r.id !== a.rule.id)
      rules.splice(Math.min(a.index, rules.length), 0, a.rule)
      return set(s, { rules })
    }
    case 'playbook/banned': {
      const w = a.word.trim()
      if (!w) return s
      return set(s, { banned: a.add ? (pb.banned.includes(w) ? pb.banned : [...pb.banned, w]) : pb.banned.filter(x => x !== w) })
    }
    case 'playbook/preferred':
      return set(s, { preferred: a.add ? [...pb.preferred.filter(p => p.use !== a.use), { use: a.use, instead: a.instead ?? '' }] : pb.preferred.filter(p => p.use !== a.use) })
    case 'playbook/escalate':
      return set(s, { escalate: pb.escalate.map(e => (e.id === a.id ? { ...e, on: a.on ?? e.on, to: a.to ?? e.to, label: a.label ?? e.label } : e)) })
    case 'playbook/escalateAdd':
      return set(s, { escalate: [...pb.escalate, a.rule] })
    case 'playbook/escalateDelete':
      return set(s, { escalate: pb.escalate.filter(e => e.id !== a.id) })
    case 'playbook/brand': {
      const ctaUrls = a.patch.ctaUrls?.map(u => u.trim()).filter(Boolean)
      return set(s, { brand: { ...brandOf(s), ...a.patch, ...(ctaUrls ? { ctaUrls: [...new Set(ctaUrls)] } : {}), set: true } })
    }
    case 'playbook/briefAtlas':
      return pushHandoff(s, {
        agent: 'atlas', kind: 'approval', urgency: 'today', topic: 'Draft from your brief', action: 'atlas-fill',
        title: a.title, context: `Your brief: “${a.brief}”`,
        why: 'You asked for it from the command bar. Posts you brief always come back for approval.',
        confidence: 80, link: '/publishing/calendar', rules: ['One call to action per post', 'One emoji max'],
        preview: { type: 'post', network: a.network, slot: a.slot, text: [a.text] },
      })
  }
}

/**
 * The brand as the agents read it: Sam's, or on Day 1 the onboarding brief (Archie's recap) until Sam edits it.
 * Contract for Atlas (CTA URLs) and Admin (Finish your Playbook).
 */
export function brandOf(s: State): Brand {
  const b = s.setup.pb.brief
  if (s.phase !== 'day1' || !b || s.playbook.brand?.set) return s.playbook.brand ?? BRAND
  return {
    summary: b.summary, audiences: b.audiences, primary: b.primary ?? b.audiences[0] ?? '',
    objective: b.objectives.find(o => o.on)?.label ?? '', action: b.actions.find(o => o.on)?.label ?? '',
    ctaUrls: b.ctaUrls.filter(u => u.trim()), language: 'English',
  }
}
/** Links Atlas may put in a post that asks readers to act. */
export const ctaUrls = (s: State) => brandOf(s).ctaUrls.filter(validUrl)

/** What still makes the Playbook thin, each with the field that fixes it. Empty = finished (Admin's Day 1 task). */
export function playbookGaps(s: State): { label: string; to: string }[] {
  const b = brandOf(s)
  const to = '/agents/rules?section=brand'
  return [
    !b.summary.trim() && { label: 'no business summary', to },
    !b.primary && { label: 'no primary audience', to },
    !b.objective && { label: 'no objective', to },
    !ctaUrls(s).length && { label: 'no link for readers yet', to },
    !s.listening.watch.some(w => w.tracking) && { label: 'no competitors for Echo', to: '/listening/competitors' },
  ].filter((x): x is { label: string; to: string } => !!x)
}

/** Rule proposals are applied by core (h.proposal). Nothing extra here. */
