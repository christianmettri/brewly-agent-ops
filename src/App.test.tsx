import { fireEvent, render, screen, within, act } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from './App'
import { WALK_MS } from './model'
import { DemoProvider } from './store'

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

function renderApp() {
  return render(
    <DemoProvider>
      <App />
    </DemoProvider>,
  )
}

function primary() {
  return within(screen.getByRole('navigation', { name: 'Primary' }))
}

async function advanceUntil(ready: () => boolean) {
  for (let i = 0; i < 24; i += 1) {
    if (ready()) return
    await act(async () => {
      await vi.advanceTimersByTimeAsync(WALK_MS)
    })
  }
  throw new Error('The demo did not reach the expected step')
}

it('completes a mock pre-order without taking payment', () => {
  renderApp()
  fireEvent.click(screen.getByTestId('preorder-hero'))
  expect(screen.getByRole('heading', { name: 'Demo checkout' })).toBeTruthy()
  expect((screen.getByTestId('checkout-complete') as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(screen.getByTestId('checkout-agree'))
  fireEvent.click(screen.getByTestId('checkout-complete'))
  expect(screen.getByTestId('checkout-result').textContent).toMatch(/No payment was taken/)
  expect(screen.getByTestId('checkout-result').textContent).not.toMatch(/card number/i)
})

it('opens the impressum from the storefront footer', () => {
  renderApp()
  fireEvent.click(screen.getByRole('button', { name: 'Impressum' }))
  expect(screen.getByRole('heading', { name: 'Impressum' })).toBeTruthy()
  expect(screen.getByText(/fictional, not registered/i)).toBeTruthy()
})

it('starts the daylight-saving case from the companion report', () => {
  renderApp()
  fireEvent.click(primary().getByRole('button', { name: 'Companion' }))
  fireEvent.click(screen.getByTestId('phone-tab-report'))
  fireEvent.click(screen.getByTestId('report-problem'))
  expect(screen.getByRole('heading', { name: 'A company run by AI agents: one founder, 5 agents, 2 approval gates' })).toBeTruthy()
  expect(screen.getByText(/Morning brew is an hour late/)).toBeTruthy()
})

it('publishes the changelog after release approval and resolves the ticket after the reply', async () => {
  vi.useFakeTimers()
  renderApp()
  fireEvent.click(primary().getByRole('button', { name: 'Agent Ops' }))
  fireEvent.click(screen.getByTestId('run-demo'))
  await advanceUntil(() =>
    screen.queryAllByTestId('approve-merge').some((button) => !(button as HTMLButtonElement).disabled),
  )
  expect(screen.getByTestId('mini-changelog').textContent).not.toContain('1.2.1')
  fireEvent.click(screen.getAllByTestId('approve-merge').find((button) => !(button as HTMLButtonElement).disabled)!)
  await advanceUntil(() =>
    screen.queryAllByTestId('approve-reply').some((button) => !(button as HTMLButtonElement).disabled),
  )
  expect(screen.getByTestId('mini-changelog').textContent).toContain('1.2.1')
  expect(screen.getByTestId('field-firmware').textContent).toBe('1.2.1')
  expect(screen.getByTestId('ticket-status').textContent).toContain('Reply awaiting approval')
  fireEvent.click(screen.getAllByTestId('approve-reply').find((button) => !(button as HTMLButtonElement).disabled)!)
  expect(screen.getByTestId('ticket-status').textContent).toContain('Resolved')

  fireEvent.click(primary().getByRole('button', { name: /Store/ }))
  expect(screen.getByTestId('changelog').textContent).toContain('1.2.1')
  expect(screen.getByTestId('changelog').textContent).toMatch(/daylight-saving/)
  expect(screen.getByTestId('release-banner').textContent).toContain('1.2.1')

  fireEvent.click(primary().getByRole('button', { name: 'Agent Ops' }))
  fireEvent.click(screen.getByTestId('reset-demo'))
  fireEvent.click(primary().getByRole('button', { name: 'Store' }))
  expect(screen.getByTestId('changelog').textContent).not.toContain('1.2.1')
  expect(screen.getByTestId('store-firmware').textContent).toBe('1.2.0')
})

it('sends a contact note into Agent Ops without a server write', async () => {
  vi.useFakeTimers()
  const fetchSpy = vi.spyOn(globalThis, 'fetch')
  renderApp()
  fireEvent.click(primary().getByRole('button', { name: 'Contact' }))
  expect(screen.getByRole('heading', { name: 'Contact' })).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Mara Leitner' } })
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'mara.leitner@gmail.com' } })
  fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'The checkout says €194' } })
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'The product page says €149.' } })
  fireEvent.click(screen.getByTestId('contact-send'))
  expect(screen.getByRole('heading', { name: /2 approval gates/ })).toBeTruthy()
  expect(screen.getByText('The checkout says €194')).toBeTruthy()
  expect(screen.getAllByText(/m\*\*\*@example\.com/).length).toBeGreaterThan(0)
  expect(screen.queryByText(/gmail.com/)).toBeNull()
  const saved = localStorage.getItem('brewly-contact') ?? ''
  expect(saved).toContain('€194')
  expect(saved).not.toContain('gmail.com')
  await advanceUntil(() => screen.getByTestId('ticket-status').textContent !== 'Open')
  expect(screen.getByTestId('ticket-status').textContent).toContain('Triaged')
  const posts = fetchSpy.mock.calls.filter((call) => (call[1] as RequestInit | undefined)?.method === 'POST')
  expect(posts).toHaveLength(0)
})
