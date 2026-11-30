// Contract for Sage (requests/atlas-from-sage-advocacy-copies): the texts advocates share, written by Atlas.
import type { State } from '../../app/state'
import { checkPost } from './checks'
import { BANNED } from '../../data/playbook'

type Brief = { about: string; url: string; pillar?: string; locale?: 'en' | 'fr' | 'de' | 'es' }
export type AdvocacyCopy = { network: 'linkedin' | 'facebook' | 'x'; text: string }

const stop = (t: string) => (/[.!?]$/.test(t.trim()) ? t.trim() : `${t.trim()}.`)
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/**
 * One copy per sharing network, in the Playbook's voice (first person, as the advocate posting it), the link as given.
 * Pure. A copy that fails the Playbook check (banned word, length) is left out rather than sent.
 * ponytail: English only; `locale` is accepted for the contract, translations come when Atlas writes in other languages.
 */
export function advocacyCopies(s: State, brief: Brief): AdvocacyCopy[] {
  const about = stop(cap(brief.about))
  const drafts: AdvocacyCopy[] = [
    { network: 'linkedin', text: `${about} I’ve seen the work behind it at Fernway, and it’s worth two minutes of your time: ${brief.url}` },
    { network: 'facebook', text: `${about} Have a look: ${brief.url}` },
    { network: 'x', text: `${about} ${brief.url}` },
  ]
  const words = BANNED.map(w => w.replace(/\s*\(.*\)$/, '').toLowerCase())
  return drafts.filter(d => checkPost({ text: d.text, network: d.network, media: undefined, words, rules: s.playbook.rules }).every(c => c.ok))
}
