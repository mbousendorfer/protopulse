import type { State } from '../../app/state'
import type { AgentId, Network, PlaybookRule, RuleKind } from '../../app/types'
import { addRule, logAndNotify, now, pushHandoff, pushLog } from '../../app/core'
import { BANNED, BRAND, ESCALATIONS, FACTS, PREFERRED, RULES, SITE_READ, VOICE, validUrl, type Brand, type Escalation, type Voice } from '../../data/playbook'

export type PlaybookState = {
  rules: PlaybookRule[]
  voice: Voice
  banned: string[]
  preferred: { use: string; instead: string }[]
  escalate: Escalation[]
  /** Audience, goals, links and language. `undefined` until Sam edits it on Day 1: read it with `brandOf`. */
  brand?: Brand
  /** Sage's last read of the website: what it found that the Playbook didn't have, and what Sam did with it. */
  read?: { at: number; found: { kind: RuleKind; text: string; page: string; status: 'proposed' | 'added' | 'declined' }[] }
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
  | { type: 'playbook/reread' }
  | { type: 'playbook/found'; text: string; add: boolean }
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
    case 'playbook/reread': {
      // Sage reads the site again; only what the Playbook doesn't say yet comes back, as proposals. Nothing changes alone.
      const known = new Set(pb.rules.map(r => r.text.toLowerCase()))
      const found = SITE_READ.filter(x => !known.has(x.text.toLowerCase()) && !pb.read?.found.some(f => f.text === x.text && f.status === 'declined')).map(x => ({ ...x, status: 'proposed' as const }))
      const next = set(s, { read: { at: now(s), found } })
      return pushLog(next, { agent: 'sage', text: found.length ? `Re-read fernway.co: ${found.length} thing${found.length > 1 ? 's' : ''} your Playbook doesn’t say yet` : 'Re-read fernway.co: nothing new for the Playbook', status: 'done', reason: 'You asked for it', link: '/agents/rules?section=voice' })
    }
    case 'playbook/found': {
      const f = pb.read?.found.find(x => x.text === a.text && x.status === 'proposed')
      if (!f || !pb.read) return s
      const marked = set(s, { read: { ...pb.read, found: pb.read.found.map(x => (x === f ? { ...x, status: a.add ? 'added' : 'declined' } : x)) } })
      if (!a.add) return marked
      const next = addRule(marked, { kind: f.kind, text: f.text, agents: ['nova', 'atlas'], origin: `Re-read from ${f.page} · Sage` })
      return logAndNotify(next, { agent: 'sage', text: `Added to the Playbook: ${f.text}`, status: 'done', reason: `Found on ${f.page}`, link: '/agents/rules', undoWith: [{ type: 'playbook/deleteRule', id: next.playbook.rules[0].id }] })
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
  // Fields added since a save get their default.
  if (s.phase !== 'day1' || !b || s.playbook.brand?.set) return { ...BRAND, ...s.playbook.brand }
  return {
    summary: b.summary, audiences: b.audiences, primary: b.primary ?? b.audiences[0] ?? '',
    objective: b.objectives.find(o => o.on)?.label ?? '', action: b.actions.find(o => o.on)?.label ?? '',
    ctaUrls: b.ctaUrls.filter(u => u.trim()), language: 'English', voice: b.voice, voiceFrom: b.voiceFrom,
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
