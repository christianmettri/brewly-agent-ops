import { useEffect, useRef } from 'react'
import { PodMark } from './components'
import { FOOTER } from './content'
import { companionApp, useDemo } from './store'
import type { ViewId } from './types'
import { Companion } from './views/Companion'
import { Contact } from './views/Contact'
import { Stage } from './views/Stage'
import { Legal } from './views/Legal'
import { Ops } from './views/Ops'
import { Checkout, Storefront } from './views/Storefront'

const TITLES: Record<ViewId, string> = {
  store: 'Brewly — loose leaf, on your clock',
  checkout: 'Demo checkout — Brewly',
  companion: 'Companion — Brewly',
  ops: 'Company OS — Brewly',
  stage: 'Stage — Brewly',
  impressum: 'Impressum — Brewly',
  privacy: 'Privacy policy — Brewly',
  withdrawal: 'Withdrawal right — Brewly',
  contact: 'Contact — Brewly',
}

export function App() {
  const { state, dispatch } = useDemo()
  const prevView = useRef(state.view)

  useEffect(() => {
    document.title = TITLES[state.view]
  }, [state.view])

  useEffect(() => {
    const path = window.location.pathname
    if (state.view === 'contact' && !/^\/contact\/?$/.test(path)) {
      window.history.pushState({}, '', '/contact')
    } else if (state.view !== 'contact' && /^\/contact\/?$/.test(path)) {
      window.history.pushState({}, '', '/')
    }
  }, [state.view])

  useEffect(() => {
    function onPop() {
      const path = window.location.pathname
      const view: ViewId = /^\/contact\/?$/.test(path)
        ? 'contact'
        : /^\/stage\/?$/.test(path)
          ? 'stage'
          : /^\/companion\/?$/.test(path)
            ? 'companion'
            : 'store'
      dispatch({ type: 'NAVIGATE', view })
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [dispatch])

  useEffect(() => {
    if (state.view === 'store' && state.scrollTo === 'changelog') {
      document.getElementById('changelog')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      dispatch({ type: 'SCROLLED' })
      prevView.current = state.view
      return
    }
    if (prevView.current !== state.view) {
      window.scrollTo(0, 0)
      prevView.current = state.view
    }
  }, [state.view, state.scrollTo, dispatch])

  function go(view: ViewId) {
    dispatch({ type: 'NAVIGATE', view })
  }

  const ops = state.view === 'ops' || state.view === 'stage'
  const stage = state.view === 'stage'
  const standalone = companionApp()
  const storeCurrent = state.view === 'store' || state.view === 'checkout'
  const waiting = Boolean(state.pipeline?.waitingFor)

  return (
    <div className={`shell${ops ? ' theme-ops' : ''}${stage ? ' shell-stage' : ''}${waiting ? ' has-gate' : ''}${standalone ? ' shell-app' : ''}`}>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <p className="banner">
        <strong>Fictional demo · 18 Dec 2026.</strong> Brewly is not a company. The checkout takes no payment and sends no
        email.
      </p>
      {!standalone && <header className="topbar">
        <div className="wrap topbar-inner">
          <button type="button" className="mark" onClick={() => go('store')}>
            <PodMark />
            <span>Brewly</span>
            <em className="demo-tag">Demo</em>
          </button>
          <nav className="nav-primary" aria-label="Primary">
            <NavButton
              current={storeCurrent}
              label={state.changelogUnseen ? 'Store, changelog updated' : 'Store'}
              unseen={state.changelogUnseen}
              onClick={() => go('store')}
            >
              Store
            </NavButton>
            <NavButton current={state.view === 'companion'} label="Companion" onClick={() => go('companion')}>
              Companion
            </NavButton>
            <NavButton current={state.view === 'ops'} label="Agent Ops" onClick={() => go('ops')}>
              Agent Ops
            </NavButton>
            <NavButton current={state.view === 'contact'} label="Contact" onClick={() => go('contact')}>
              Contact
            </NavButton>
            <NavButton current={stage} label="Stage" onClick={() => go('stage')}>
              Stage
            </NavButton>
          </nav>
          {state.view === 'store' && (
            <button type="button" className="btn header-cta" onClick={() => go('checkout')}>
              Pre-order
            </button>
          )}
        </div>
      </header>}
      <main id="content">
        {state.view === 'store' && <Storefront />}
        {state.view === 'checkout' && <Checkout />}
        {state.view === 'companion' && <Companion />}
        {state.view === 'ops' && <Ops />}
        {state.view === 'contact' && <Contact />}
        {stage && <Stage />}
        {(state.view === 'impressum' || state.view === 'privacy' || state.view === 'withdrawal') && (
          <Legal page={state.view} />
        )}
      </main>
      {state.view !== 'ops' && !standalone && !stage && <SiteFooter />}
      {!standalone && <nav className="tabbar" aria-label="Sections">
        <button type="button" aria-current={storeCurrent ? 'page' : undefined} onClick={() => go('store')}>
          Store
          {state.changelogUnseen && <span className="dot" aria-hidden="true" />}
        </button>
        <button type="button" aria-current={state.view === 'companion' ? 'page' : undefined} onClick={() => go('companion')}>
          Companion
        </button>
        <button type="button" aria-current={state.view === 'ops' ? 'page' : undefined} onClick={() => go('ops')}>
          Agent Ops
        </button>
        <button type="button" aria-current={state.view === 'contact' ? 'page' : undefined} onClick={() => go('contact')}>
          Contact
        </button>
      </nav>}
      {state.toast && (
        <div className="toast" role="status">
          {state.toast}
        </div>
      )}
    </div>
  )
}

function NavButton({
  current,
  label,
  unseen,
  onClick,
  children,
}: {
  current: boolean
  label: string
  unseen?: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button type="button" aria-current={current ? 'page' : undefined} aria-label={label} onClick={onClick}>
      {children}
      {unseen && <span className="dot" aria-hidden="true" />}
    </button>
  )
}

function SiteFooter() {
  const { state, dispatch } = useDemo()
  function go(view: ViewId) {
    dispatch({ type: 'NAVIGATE', view })
  }
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div>
          <p className="mark-text">Brewly</p>
          <p>{FOOTER.company}</p>
          <p>{FOOTER.language}</p>
        </div>
        <div>
          <p className="kicker">Legal placeholders</p>
          <button type="button" className="linkish" onClick={() => go('impressum')}>
            Impressum
          </button>
          <button type="button" className="linkish" onClick={() => go('privacy')}>
            Privacy policy
          </button>
          <button type="button" className="linkish" onClick={() => go('withdrawal')}>
            Withdrawal right
          </button>
        </div>
        <div>
          <p className="kicker">Demo</p>
          <button type="button" className="linkish" onClick={() => go('ops')}>
            Agent Ops
          </button>
          <button type="button" className="linkish" onClick={() => go('companion')}>
            Companion
          </button>
          <button type="button" className="linkish" onClick={() => go('contact')}>
            Contact
          </button>
          <p data-testid="footer-withdrawal">
            {state.withdrawalDays}-day withdrawal right: noted for a real EU distance contract. No contract is formed
            here.
          </p>
        </div>
      </div>
      <div className="wrap ce-line">
        <p>{FOOTER.ce}</p>
      </div>
    </footer>
  )
}
