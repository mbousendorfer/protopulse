// The workspace's own settings (Admin): who you are, what may reach the bell, the state of each connected profile.
// Pure: no React. Agents read it (time zone, profiles); they flag bell-worthy journal lines with `LogEntry.bell`.
import type { State } from '../../app/state'

/**
 * What a journal line can notify you about. A line without `bell` is journal only.
 * Any agent sets it on `pushLog({ …, bell: 'access' })`; Settings › Notifications decides which kinds reach the bell.
 */
export type BellKind = 'urgent' | 'auto' | 'claire' | 'promo' | 'competitor' | 'access' | 'team'

declare module '../../app/types' {
  interface LogEntry {
    /** Set when this line should reach the bell (see BellKind). */
    bell?: BellKind
  }
}

export type TimeZone = 'cet' | 'utc' | 'est'
export type AccountState = 'ok' | 'expiring' | 'error'

export type AdminState = {
  me: { name: string; role: string; tz: TimeZone }
  /** Settings › Notifications: which kinds reach the bell. */
  bell: Record<BellKind, boolean>
  /** Bell lines you have read (journal ids). "Mark all as read" sets `readUntil`. */
  read: string[]
  readUntil: number
  /** Per connected profile (onboarding page ids, plus 'tp' and 'shop'): what changed since the seed. */
  accounts: Record<string, { state?: AccountState; syncedAt?: number; removed?: boolean }>
}

export const initialAdmin = (): AdminState => ({
  me: { name: 'Sam Rivera', role: 'Social Media Lead', tz: 'cet' },
  bell: { urgent: true, auto: true, claire: true, promo: true, competitor: false, access: true, team: true },
  read: [],
  readUntil: 0,
  accounts: {},
})

export type AdminAction =
  | { type: 'admin/me'; patch: Partial<AdminState['me']> }
  | { type: 'admin/bell'; kind: BellKind; on: boolean }
  | { type: 'admin/read'; ids: string[] }
  | { type: 'admin/readAll'; at: number }
  | { type: 'admin/account'; id: string; patch: AdminState['accounts'][string] }
  /** Remove a connected profile (Settings), or put it back (`undo`, replayed by core/do). */
  | { type: 'admin/remove'; id: string; undo?: boolean }

export function reduceAdmin(s: State, a: AdminAction): State {
  const ad = s.admin
  const set = (p: Partial<AdminState>): State => ({ ...s, admin: { ...ad, ...p } })
  switch (a.type) {
    case 'admin/me': return set({ me: { ...ad.me, ...a.patch } })
    case 'admin/bell': return set({ bell: { ...ad.bell, [a.kind]: a.on } })
    case 'admin/read': return set({ read: [...new Set([...ad.read, ...a.ids])] })
    case 'admin/readAll': return set({ readUntil: a.at, read: [] })
    case 'admin/account': {
      const next = set({ accounts: { ...ad.accounts, [a.id]: { ...ad.accounts[a.id], ...a.patch } } })
      // Renewed from Settings: the Desk card that asked for it goes too.
      return a.patch.state === 'ok' ? { ...next, handoffs: next.handoffs.filter(h => h.ref !== `token:${a.id}`) } : next
    }
    case 'admin/remove': {
      const next = set({ accounts: { ...ad.accounts, [a.id]: { ...ad.accounts[a.id], removed: !a.undo } } })
      // Day 1 counts what is connected from the sign-up list: keep it in step.
      if (s.phase !== 'day1') return next
      const connected = a.undo ? [...new Set([...s.setup.connected, a.id])] : s.setup.connected.filter(x => x !== a.id)
      return { ...next, setup: { ...next.setup, connected } }
    }
  }
}
