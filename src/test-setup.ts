import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

afterEach(() => {
  cleanup()
  sessionStorage.clear()
})

if (typeof window !== 'undefined') {
  window.scrollTo = () => {}
  HTMLElement.prototype.scrollIntoView = function scrollIntoView() {}
}
