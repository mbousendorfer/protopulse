// Saved state version. Bump it only when an existing shape changes (a field renamed, retyped or removed): that wipes
// every tester's saved session. A new field doesn't need a bump: mergeSaved gives it its default, slice by slice.
import type { Agent, DoneItem, Handoff, LogEntry, TesterEvent, Notice } from './types'
import { startClock, type Clock, DEMO_START, MIN } from './time'
import { AGENTS } from '../data/agents'
import { HANDOFFS } from '../data/desk'
import { LOG } from '../data/activity'
import { initialInbox, type InboxState } from '../features/inbox/slice'
import { initialPublishing, type PublishingState } from '../features/publishing/slice'
import { initialInsights, type InsightsState } from '../features/insights/slice'
import { initialListening, type ListeningState } from '../features/listening/slice'
import { initialStrategy, type StrategyState } from '../features/strategy/slice'
import { initialPlaybook, type PlaybookState } from '../features/playbook/slice'
import { initialChats, type ChatsState } from '../features/chats/slice'
import { initialVideo, type VideoState } from '../features/video/slice'
import { initialLibrary, type LibraryState } from '../features/library/slice'
import { initialSetup, type Setup } from '../features/onboarding/model'
import { initialAdmin, type AdminState } from '../features/settings/slice'
import { initialAds, type AdsState } from '../features/ads/slice'

export type Engine = { live: boolean; cadence: number; nextAt: number; cursor: number }

export type State = {
  v: number
  clock: Clock
  agents: Agent[]
  handoffs: Handoff[]
  log: LogEntry[]
  notice?: Notice
  engine: Engine
  brief: { read: boolean; since: number }
  desk: { done: DoneItem[] }
  tester: TesterEvent[]
  onboarded: boolean
  /** Day 30 is the seeded test workspace; Day 1 is the one a new sign-up lands in. */
  phase: 'day1' | 'day30'
  /** Sign-up answers and the getting-started checklist. */
  setup: Setup
  inbox: InboxState
  publishing: PublishingState
  insights: InsightsState
  listening: ListeningState
  strategy: StrategyState
  playbook: PlaybookState
  chats: ChatsState
  video: VideoState
  /** Workspace settings: you, the bell, connected profiles (Admin). */
  admin: AdminState
  /** The media library (Juno). */
  library: LibraryState
  /** Paid boosts and ads (Vega). */
  ads: AdsState
}

// 4: the first run is rebuilt on Agorapulse's and Archie's real screens; old setups can't resume.
// 5: one list of published posts (Insights' duplicate list moved into Publishing); old saves lack those posts.
export const STATE_VERSION = 6

export type Preset = 'calm' | 'busy' | 'competitor' | 'trust'

export function initialState(): State {
  const clock = startClock()
  return {
    v: STATE_VERSION,
    clock,
    agents: structuredClone(AGENTS),
    handoffs: structuredClone(HANDOFFS),
    log: structuredClone(LOG),
    engine: { live: true, cadence: 30, nextAt: DEMO_START + MIN / 2, cursor: 0 },
    brief: { read: false, since: DEMO_START - 13 * 60 * MIN - 32 * MIN },
    desk: { done: [] },
    tester: [],
    onboarded: true,
    phase: 'day30',
    setup: initialSetup(),
    inbox: initialInbox(),
    publishing: initialPublishing(),
    insights: initialInsights(),
    listening: initialListening(),
    strategy: initialStrategy(),
    playbook: initialPlaybook(),
    chats: initialChats(),
    video: initialVideo(),
    admin: initialAdmin(),
    library: initialLibrary(),
    ads: initialAds(),
  }
}
