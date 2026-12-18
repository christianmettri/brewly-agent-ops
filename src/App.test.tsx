import { fireEvent, render, screen, within, act } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from './App'
import { WALK_MS } from './model'
import { DemoProvider } from './store'

beforeEach(() => {
  sessionStorage.clear()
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

it('opens a companion report as mail and does not start a local case', () => {
  renderApp()
  fireEvent.click(primary().getByRole('button', { name: 'Companion' }))
  fireEvent.click(screen.getByTestId('phone-tab-report'))
  const link = screen.getByTestId('report-problem')
  expect(link.getAttribute('href')).toContain('mailto:christianmettri@mail.grokbot.com')
  expect(link.getAttribute('href')).toContain('subject=Brewly%20brews%20an%20hour%20late')
  fireEvent.click(link)
  expect(screen.queryByRole('heading', { name: 'Company OS' })).toBeNull()
})

it('publishes the changelog after release approval and resolves the ticket after the reply', async () => {
  vi.useFakeTimers()
  renderApp()
  fireEvent.click(primary().getByRole('button', { name: 'Agent Ops' }))
  fireEvent.click(screen.getByTestId('simulate-email'))
  await advanceUntil(() =>
    screen.getAllByTestId('approve-merge').some((button) => !(button as HTMLButtonElement).disabled),
  )
  expect(screen.getByTestId('mini-changelog').textContent).not.toContain('1.2.1')
  fireEvent.click(screen.getAllByTestId('approve-merge').find((button) => !(button as HTMLButtonElement).disabled)!)
  await advanceUntil(() =>
    screen.getAllByTestId('approve-reply').some((button) => !(button as HTMLButtonElement).disabled),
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
