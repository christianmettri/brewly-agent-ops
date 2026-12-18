import { createContext, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from 'react'
import {
  createInitialState,
  FAST_MS,
  reducer,
  STORAGE_KEY,
  WALK_MS,
  type Action,
  type AppState,
} from './model'

interface DemoValue {
  state: AppState
  dispatch: Dispatch<Action>
}

const DemoContext = createContext<DemoValue | null>(null)

export function companionApp(): boolean {
  return typeof window !== 'undefined' && /^\/companion\/?$/.test(window.location.pathname)
}

function loadState(): AppState {
  const initial = createInitialState()
  const forceCompanion = companionApp()
  if (typeof sessionStorage === 'undefined') {
    return forceCompanion ? { ...initial, view: 'companion' } : initial
  }
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return forceCompanion ? { ...initial, view: 'companion' } : initial
    const parsed = JSON.parse(raw) as { v?: number; state?: AppState }
    if (parsed.v !== 1 || !parsed.state?.changelog || !Array.isArray(parsed.state.faqs)) {
      return forceCompanion ? { ...initial, view: 'companion' } : initial
    }
    const restored = { ...initial, ...parsed.state, toast: null }
    return forceCompanion ? { ...restored, view: 'companion' } : restored
  } catch {
    return forceCompanion ? { ...initial, view: 'companion' } : initial
  }
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)

  useEffect(() => {
    if (import.meta.env.MODE === 'test') return
    let stop = false
    async function pull() {
      try {
        const res = await fetch('/api/state')
        if (!res.ok || stop) return
        dispatch({ type: 'APPLY_REMOTE', remote: await res.json() })
      } catch {
        // Scripted demo still runs if the desk is offline.
      }
    }
    void pull()
    const id = window.setInterval(() => void pull(), 3000)
    return () => {
      stop = true
      window.clearInterval(id)
    }
  }, [])

  useEffect(() => {
    const pipeline = state.pipeline
    if (!pipeline || !pipeline.pending || pipeline.waitingFor || pipeline.done) return
    const ms = state.speed === 'fast' ? FAST_MS : WALK_MS
    const id = window.setTimeout(() => {
      dispatch({ type: 'COMMIT', at: new Date().toISOString() })
    }, ms)
    return () => window.clearTimeout(id)
  }, [state.pipeline, state.speed])

  useEffect(() => {
    if (!state.toast) return
    const id = window.setTimeout(() => dispatch({ type: 'DISMISS_TOAST' }), 7000)
    return () => window.clearTimeout(id)
  }, [state.toast])

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, state: { ...state, toast: null } }))
    } catch {
      // The demo still runs if the browser refuses storage.
    }
  }, [state])

  return <DemoContext.Provider value={{ state, dispatch }}>{children}</DemoContext.Provider>
}

export function useDemo(): DemoValue {
  const value = useContext(DemoContext)
  if (!value) throw new Error('useDemo must be used within DemoProvider')
  return value
}
