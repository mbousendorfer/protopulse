// Visuals: which posts wait for one. The library and the photo Atlas would pick live in features/library.
import type { State } from '../../app/state'
import type { Handoff } from '../../app/types'
import type { Post } from '../../data/publishing'

/** The Desk card asking for this post's visual, if one is open. */
export const visualCardOf = (s: State, p: Post): Handoff | undefined =>
  s.handoffs.find(h => h.agent === 'atlas' && h.topic === 'Missing visual' && (h.id === p.handoff || h.ref === p.id))

/** Posts held for a visual: an open "Missing visual" card, or you said you'd upload one. */
export const waitingForVisual = (s: State): Post[] =>
  s.publishing.posts.filter(p => p.status === 'needs' && !p.media && (p.waiting === 'visual' || !!visualCardOf(s, p)))
