import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { STORAGE_KEY } from './model'
import { DemoProvider } from './store'
import '@fontsource/instrument-sans/400.css'
import '@fontsource/instrument-sans/500.css'
import '@fontsource/instrument-sans/600.css'
import '@fontsource/fraunces/500.css'
import '@fontsource/fraunces/500-italic.css'
import '@fontsource/fraunces/600.css'
import '@fontsource/ibm-plex-mono/400.css'
import './styles.css'

class Boundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null }

  static getDerivedStateFromError(error: Error) {
    return { error: error.message }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="wrap section">
          <h1>The demo view hit a snag.</h1>
          <p>Reset the saved demo data and reload this page.</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              sessionStorage.removeItem(STORAGE_KEY)
              window.location.reload()
            }}
          >
            Reset and reload
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

const root = document.getElementById('root')
if (root) {
  createRoot(root).render(
    <StrictMode>
      <DemoProvider>
        <Boundary>
          <App />
        </Boundary>
      </DemoProvider>
    </StrictMode>,
  )
}
