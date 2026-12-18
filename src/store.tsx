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

export function stageApp(): boolean {
  return typeof window !== 'undefined' && /^\/stage\/?$/.test(window.location.pathname)
}

export function contactApp(): boolean {
  return typeof window !== 'undefined' && /^\/contact\/?$/.test(window.location.pathname)
}

function routedView(): AppState['view'] | null {
  if (stageApp()) return 'stage'
  if (companionApp()) return 'companion'
  if (contactApp()) return 'contact'
  return null
}

function loadState(): AppState {
  const initial = createInitialState()
  const routed = routedView()
  const withRoute = (state: AppState) => (routed ? { ...state, view: routed } : state)
  if (typeof sessionStorage === 'undefined') return withRoute(initial)
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return withRoute(initial)
    const parsed = JSON.parse(raw) as { v?: number; state?: AppState }
    if (parsed.v !== 1 || !parsed.state?.changelog || !Array.isArray(parsed.state.faqs)) return withRoute(initial)
    return withRoute({ ...initial, ...parsed.state, toast: null })
  } catch {
    return withRoute(initial)
  }
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)

  useEffect(() => {
    if (import.meta.env.MODE === 'test') return
    let stop = false
    async function pull() {
      try {
        const key = window.localStorage.getItem('brewlyKey')?.trim()
        const res = await fetch('/api/state', { headers: key ? { 'x-brewly-secret': key } : {} })
        if (!res.ok || stop) return
        const body = (await res.json()) as { status?: unknown }
        if (!body || typeof body !== 'object' || typeof body.status !== 'string') return
        dispatch({ type: 'APPLY_REMOTE', remote: body as AppState['remote'] & object })
      } catch {
        // Scripted demo still runs if the desk is offline.
      }
    }
    void pull()
    const id = window.setInterval(() => void pull(), 3000)
    const onKey = () => void pull()
    window.addEventListener('brewly-key', onKey)
    return () => {
      stop = true
      window.clearInterval(id)
      window.removeEventListener('brewly-key', onKey)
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
