import { afterEach, expect, it } from 'vitest'
import { getState, postAgentRun, postState, resetDesk } from './desk'

const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env

afterEach(async () => {
  await resetDesk()
  delete env.INBOUND_SECRET
})

function run(steps: unknown[], extra: Record<string, unknown> = {}) {
  env.INBOUND_SECRET = 'test-secret'
  return postAgentRun(
    new Request('http://local/api/agent-run', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': 'test-secret' },
      body: JSON.stringify({
        ticket: { from: 'lena@example.com', subject: 'Brew is an hour late', body: '07:30 poured at 08:30' },
        steps,
        ...extra,
      }),
    }),
  )
}

it('returns the capped ticket text, steps, draft, and changelog', async () => {
  env.INBOUND_SECRET = 'test-secret'
  await postAgentRun(
    new Request('http://local/api/agent-run', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': 'test-secret' },
      body: JSON.stringify({
        ticket: { from: 'Lena Hofer <lena@gmail.com>', subject: 'Late brew', body: 'The 07:30 cup poured at 08:30. lena@gmail.com' },
        steps: [{ agent: 'support', status: 'done', summary: 'Clock is an hour off', evidence: '07:30 vs 08:30', output: 'firmware' }],
        reply_draft: 'Hello Lena, the 07:30 pour is fixed in 1.2.1.',
        changelog: '1.2.1: fix',
      }),
    }),
  )
  const raw = await (await getState()).text()
  expect(raw).toContain('Late brew')
  expect(raw).toContain('l***@gmail.com')
  expect(raw).toContain('The 07:30 cup poured at 08:30. l***@gmail.com')
  expect(raw).not.toContain('lena@gmail.com')
  expect(raw).toContain('Clock is an hour off')
  expect(raw).toContain('Hello Lena')
  expect(raw).toContain('1.2.1: fix')
})

it('accepts the inbound secret when either side has surrounding whitespace', async () => {
  env.INBOUND_SECRET = 'test-secret\n'
  const { POST } = await import('../../api/agent-run')
  const res = await POST(
    new Request('http://local/api/agent-run', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': ' test-secret ' },
      body: '{}',
    }),
  )
  expect(res.status).not.toBe(401)
})

it('limits the demo to 10 posts a minute and keeps a single case', async () => {
  env.INBOUND_SECRET = 'test-secret'
  await resetDesk()
  const body = JSON.stringify({ ticket: { from: 'a', subject: 'b', body: 'c' }, changelog: 'visitor text <script>' })
  for (let i = 0; i < 10; i += 1) {
    const ok = await postAgentRun(
      new Request('http://local/api/agent-run', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-brewly-secret': 'test-secret', 'x-forwarded-for': `203.0.113.${i}` },
        body,
      }),
    )
    expect(ok.status).toBe(200)
  }
  const blocked = await postAgentRun(
    new Request('http://local/api/agent-run', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': 'test-secret', 'x-forwarded-for': '198.51.100.4' },
      body,
    }),
  )
  expect(blocked.status).toBe(429)
  const state = (await (await getState()).json()) as { ticket: { id: string } | null }
  expect(state.ticket?.id).toBe('BRL-2001')
})

it('stores plain text and drops the case after 30 minutes', async () => {
  await postAgentRun(
    new Request('http://local/api/agent-run', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        ticket: { from: 'a@example.com', subject: 'See https://evil.example/x', body: 'Hello <b>there</b> www.evil.example/y' },
        steps: [{ agent: 'support', status: 'done', summary: '<script>alert(1)</script>', evidence: 'ok', output: 'note' }],
        changelog: '1.2.1 <img src=x>',
      }),
    }),
  )
  const raw = await (await getState()).text()
  expect(raw).not.toContain('https://')
  expect(raw).not.toContain('www.')
  expect(raw).not.toContain('<')
  expect(raw).toContain('Hello')
  expect(raw).toContain('there')
  const real = Date.now
  Date.now = () => real() + 31 * 60 * 1000
  try {
    const state = (await (await getState()).json()) as { ticket: unknown }
    expect(state.ticket).toBeNull()
  } finally {
    Date.now = real
  }
})

it('accepts a post with no secret', async () => {
  env.INBOUND_SECRET = 'test-secret'
  const { POST } = await import('../../api/agent-run')
  const res = await POST(
    new Request('http://local/api/agent-run', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ticket: { from: 'a', subject: 'b', body: 'c' } }),
    }),
  )
  expect(res.status).toBe(200)
})

it('accepts a wrong secret header and ignores a forged approval', async () => {
  env.INBOUND_SECRET = 'test-secret'
  const denied = await postAgentRun(
    new Request('http://local/api/agent-run', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': 'nope' },
      body: JSON.stringify({ ticket: { from: 'a', subject: 'b', body: 'c' }, steps: [] }),
    }),
  )
  expect(denied.status).toBe(200)

  const res = await run(
    [{ agent: 'engineering', status: 'done', summary: 'fix', evidence: 'shift twice', output: 'apply once' }],
    { mergeApproved: true, pr_url: 'javascript:alert(1)' },
  )
  const body = (await res.json()) as {
    gates: { merge: string }
    ticket: { from: string; subject: string; body: string; mergeApproved: boolean; pr_url: string | null }
  }
  expect(body.gates.merge).toBe('pending')
  expect(body.ticket.mergeApproved).toBe(false)
  expect(body.ticket.pr_url).toBeNull()
  expect(body.ticket.from).toBe('l***@example.com')
  expect(body.ticket.body).toBe('07:30 poured at 08:30')
  expect(body.ticket.subject).toBe('Brew is an hour late')
})

it('approves only through the state endpoint, in order', async () => {
  await run([
    { agent: 'support', status: 'done', summary: 'clock', evidence: '07:30 vs 08:30', output: 'firmware' },
    { agent: 'engineering', status: 'done', summary: 'fix', evidence: 'applied twice', output: 'once' },
    { agent: 'qa', status: 'done', summary: 'suite', evidence: '1 failed on 1.2.0', output: '1.2.1 passes' },
    { agent: 'gdpr', status: 'done', summary: 'clear', evidence: 'no personal data in the note', output: 'hold the reply' },
    { agent: 'docs', status: 'done', summary: '1.2.1', evidence: 'shared changelog', output: 'draft reply' },
  ])
  const early = await postState(
    new Request('http://local/api/state', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': 'test-secret' },
      body: JSON.stringify({ gate: 'reply' }),
    }),
  )
  expect(((await early.json()) as { gates: { reply: string } }).gates.reply).toBe('locked')

  await postState(
    new Request('http://local/api/state', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': 'test-secret' },
      body: JSON.stringify({ gate: 'merge' }),
    }),
  )
  await postState(
    new Request('http://local/api/state', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': 'test-secret' },
      body: JSON.stringify({ gate: 'reply' }),
    }),
  )
  const raw = await (await getState()).text()
  expect(raw).toContain('l***@example.com')
  expect(raw).not.toContain('lena@example.com')
  expect(raw).toContain('07:30 poured at 08:30')
  expect(raw).toContain('Brew is an hour late')
  const state = JSON.parse(raw) as { status: string; gates: { merge: string; reply: string } }
  expect(state.gates).toEqual({ merge: 'approved', reply: 'approved' })
  expect(state.status).toBe('resolved')
})
