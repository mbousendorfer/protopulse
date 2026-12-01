import { createContext, useContext, useEffect, useReducer, useRef, useState, type Dispatch, type ReactNode } from 'react'
import { initialState, STATE_VERSION, type State } from './state'
import { reducer, type Action } from './reducer'
import { appNow, DEMO_START } from './time'
import { hasDueFollowUps } from '../features/chats/slice'
import { registry } from './agents-registry'
import { hasDue } from '../features/onboarding/day1'

const KEY = 'protopulse:state'

const SLICES = ['inbox', 'publishing', 'insights', 'listening', 'strategy', 'playbook', 'chats', 'video', 'setup', 'admin', 'ads'] as const

/** Saved state merged over a fresh one, slice by slice, so fields added since the save get their defaults. */
export function mergeSaved(raw: string | null, fresh: State): State {
  try {
    if (raw) {
      const s = JSON.parse(raw) as State
      if (s.v === STATE_VERSION) {
        const merged = { ...fresh, ...s, notice: undefined } as State
        for (const k of SLICES) (merged as Record<string, unknown>)[k] = { ...fresh[k], ...(s[k] ?? {}) }
        // An agent added since the save joins the team; paid boosts moved from Iris to Vega.
        merged.agents = [
          ...s.agents.map(a => (a.id !== 'iris' ? a : { ...a, actions: a.actions.filter(x => x.id !== 'iris-boost'), guardrails: a.guardrails.filter(g => g.id !== 'g2') })),
          ...fresh.agents.filter(f => !s.agents.some(a => a.id === f.id)),
        ]
        return merged
      }
    }
  } catch { /* corrupted: start fresh */ }
  return fresh
}

function load(): State {
  let raw: string | null = null
  try { raw = localStorage.getItem(KEY) } catch { /* private mode: start fresh */ }
  return mergeSaved(raw, initialState())
}

export const clearSaved = () => { try { localStorage.removeItem(KEY) } catch { /* ignore */ } }

const Ctx = createContext<{ s: State; d: Dispatch<Action> } | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, d] = useReducer(reducer, undefined, load)
  const ref = useRef(s)
  ref.current = s

  // Persist, debounced.
  useEffect(() => {
    const t = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* quota: ignore */ } }, 400)
    return () => clearTimeout(t)
  }, [s])

  // Heartbeat: only dispatches when something is due, so the tree doesn't re-render every second.
  useEffect(() => {
    const id = setInterval(() => {
      const st = ref.current
      const t = appNow(st.clock)
      const due =
        (st.engine.live && t >= st.engine.nextAt) ||
        st.handoffs.some(h => (h.lane === 'claire' && h.claire && !h.claire.reply && h.claire.dueAt <= t) || (h.lane === 'snoozed' && (h.snoozedUntil ?? Infinity) <= t)) ||
        st.agents.some(a => a.actions.some(x => x.trialUntil && x.trialUntil <= t)) ||
        hasDueFollowUps(st, t) ||
        hasDue(st, t) ||
        registry().some(m => m.due?.(st, t))
      if (due) d({ type: 'core/heartbeat' })
    }, 1000)
    return () => clearInterval(id)
  }, [])

  return <Ctx.Provider value={{ s, d }}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore must be used inside StoreProvider')
  return v
}

/** Current app time, refreshed every `every` ms. */
export function useNow(every = 15000) {
  const { s } = useStore()
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick(x => x + 1), every)
    return () => clearInterval(id)
  }, [every])
  return s.clock ? appNow(s.clock) : DEMO_START
}
