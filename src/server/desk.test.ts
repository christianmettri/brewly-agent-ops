import { afterEach, expect, it } from 'vitest'
import { getState, postAgentRun, postState, resetDesk } from './desk'

afterEach(async () => {
  await resetDesk()
})

it('rejects a missing or wrong desk key on every write', async () => {
  const { POST } = await import('../../api/agent-run')
  const missing = await POST(
    new Request('http://local/api/agent-run', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ticket: { from: 'lena@example.com', subject: 'Late brew', body: 'secret note' } }),
    }),
  )
  expect(missing.status).toBe(401)
  const wrong = await postAgentRun(
    new Request('http://local/api/agent-run', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': ' nope ' },
      body: JSON.stringify({ ticket: { from: 'a', subject: 'b', body: 'c' }, mergeApproved: true }),
    }),
  )
  expect(wrong.status).toBe(401)
  const gate = await postState(
    new Request('http://local/api/state', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ gate: 'merge', changelog: 'visitor text' }),
    }),
  )
  expect(gate.status).toBe(401)
  const reset = await postState(
    new Request('http://local/api/state', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': 'nope' },
      body: JSON.stringify({ reset: true }),
    }),
  )
  expect(reset.status).toBe(401)
  const raw = await (await getState()).text()
  expect(raw).not.toContain('lena')
  expect(raw).not.toContain('secret note')
  expect(raw).not.toContain('visitor text')
  expect(raw).not.toContain('body')
  const state = JSON.parse(raw) as { ticket: unknown }
  expect(state.ticket).toBeNull()
})

it('limits unauthenticated failures without trusting a forwarded address', async () => {
  const body = JSON.stringify({ ticket: { from: 'a', subject: 'b', body: 'c' } })
  for (let i = 0; i < 10; i += 1) {
    const denied = await postAgentRun(
      new Request('http://local/api/agent-run', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-brewly-secret': 'nope', 'x-forwarded-for': `203.0.113.${i}` },
        body,
      }),
    )
    expect(denied.status).toBe(401)
  }
  const blocked = await postState(
    new Request('http://local/api/state', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': 'other', 'x-forwarded-for': '198.51.100.4' },
      body: JSON.stringify({ gate: 'merge' }),
    }),
  )
  expect(blocked.status).toBe(429)
})
