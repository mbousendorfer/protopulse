import type { ScriptEvent } from '../../data/script'
import { rawVideoScript, shootScript } from '../library/slice'
import { captionsScript, moreMomentsScript, recutScript, trialScript, videoScript } from './slice'

/** Juno's scripted events. `order` places each one in the shared feed (see the registry). */
export const SCRIPT: ScriptEvent[] = [
  { id: 'ev-video-gr20', order: 30, label: 'Juno · new YouTube upload: Storm Jacket on the GR20', agent: 'juno', ...videoScript('gr20') },
  // Juno re-reads the captions of the clips waiting for review against the Playbook: fixes (Act), a card (Draft) or flags (Suggest).
  // More moments from the strap video: with the 2 already out this week, sending them all runs into the 5-a-week quota.
  { id: 'ev-video-more', order: 85, label: 'Juno · 4 more moments in the strap video', agent: 'juno', ...moreMomentsScript },
  // Moderator only (a no-op in the feed): a hook trial ends now; the third win of a hook with a number brings the rule card.
  { id: 'ev-video-trial', order: 87, label: 'Juno · hook trial results are in', agent: 'juno', ...trialScript },
  // Juno reads how her published clips did: “Fabric goes last” did worse than usual, so she recuts it (by her level).
  { id: 'ev-video-recut', order: 88, label: 'Juno · a clip did worse than usual', agent: 'juno', ...recutScript },
  // Claire's Trail Week photos land in Media: Juno writes a note and alt text on each, by her level.
  { id: 'ev-library-shoot', order: 82, label: 'Juno · 4 new photos from the Trail Week shoot', agent: 'juno', ...shootScript },
  // Claire drops a raw 1.4 GB MOV in Media: Juno converts it, compresses it and cuts it in Video.
  // Moderator only (a no-op in the feed): opens a published clip's Results, where viewers left.
  { id: 'ev-video-hold', order: 89, label: 'Juno · where viewers left a clip', agent: 'juno', tag: 'video', run: s => s },
  { id: 'ev-library-video', order: 83, label: 'Juno · Claire’s raw GR20 video lands in Media', agent: 'juno', ...rawVideoScript },
  { id: 'ev-video-captions', order: 80, label: 'Juno · product names misheard in captions', agent: 'juno', ...captionsScript },
]
