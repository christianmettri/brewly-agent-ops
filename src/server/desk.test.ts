import { afterEach, expect, it } from 'vitest'
import { getState, postAgentRun, postState, resetDesk, storeAgentRun, storeState } from './desk'

afterEach(async () => {
  await resetDesk()
})

function run(steps: unknown[], extra: Record<string, unknown> = {}) {
  return storeAgentRun(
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
  await storeAgentRun(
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
  const raw = await (await getState(new Request('http://local/api/state'))).text()
  expect(raw).not.toContain('Late brew')
  expect(raw).not.toContain('lena')
  expect(raw).not.toContain('Hello Lena')
  expect(raw).not.toContain('Clock is an hour off')
  expect(raw).toContain('Brew an hour late after DST')
  const posted = await (
    await storeAgentRun(
      new Request('http://local/api/agent-run', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ticket: { from: 'Lena Hofer <lena@gmail.com>', subject: 'Late brew', body: 'The 07:30 cup poured at 08:30. lena@gmail.com' },
          steps: [{ agent: 'support', status: 'done', summary: 'Clock is an hour off', evidence: '07:30 vs 08:30', output: 'firmware' }],
          reply_draft: 'Hello Lena, the 07:30 pour is fixed in 1.2.1.',
          changelog: '1.2.1: fix',
        }),
      }),
    )
  ).text()
  expect(posted).toContain('Late brew')
  expect(posted).toContain('l***@gmail.com')
  expect(posted).toContain('The 07:30 cup poured at 08:30. l***@gmail.com')
  expect(posted).not.toContain('lena@gmail.com')
  expect(posted).toContain('Clock is an hour off')
  expect(posted).toContain('Hello Lena')
  expect(posted).toContain('1.2.1: fix')
  expect(raw).not.toContain('body')
})

it('rejects a missing or wrong desk key', async () => {
  const { POST } = await import('../../api/agent-run')
  const missing = await POST(
    new Request('http://local/api/agent-run', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ticket: { from: 'a', subject: 'b', body: 'c' } }),
    }),
  )
  expect(missing.status).toBe(401)
  const wrong = await postAgentRun(
    new Request('http://local/api/agent-run', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': ' nope ' },
      body: JSON.stringify({ ticket: { from: 'a', subject: 'b', body: 'c' } }),
    }),
  )
  expect(wrong.status).toBe(401)
  const gate = await postState(
    new Request('http://local/api/state', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ gate: 'merge' }),
    }),
  )
  expect(gate.status).toBe(401)
})

it('limits unauthenticated failures and keeps a single case', async () => {
  await resetDesk()
  const body = JSON.stringify({ ticket: { from: 'a', subject: 'b', body: 'c' }, changelog: 'visitor text <script>' })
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
  const blocked = await postAgentRun(
    new Request('http://local/api/agent-run', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': 'other', 'x-forwarded-for': '198.51.100.4' },
      body,
    }),
  )
  expect(blocked.status).toBe(429)
  await storeAgentRun(
    new Request('http://local/api/agent-run', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    }),
  )
  const state = (await (await getState()).json()) as { ticket: { id: string; label: string } | null }
  expect(state.ticket?.id).toBe('BRL-2001')
  expect(state.ticket?.label).toBe('Support case')
})

it('stores plain text and drops the case after 30 minutes', async () => {
  await storeAgentRun(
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
  const raw = await (await storeAgentRun(
    new Request('http://local/api/agent-run', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        ticket: { from: 'a@example.com', subject: 'See https://evil.example/x', body: 'Hello <b>there</b> www.evil.example/y' },
        steps: [{ agent: 'support', status: 'done', summary: '<script>alert(1)</script>', evidence: 'ok', output: 'note' }],
        changelog: '1.2.1 <img src=x>',
      }),
    }),
  )).text()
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

it('rejects a wrong key and ignores a forged approval', async () => {
  const denied = await postAgentRun(
    new Request('http://local/api/agent-run', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': 'nope' },
      body: JSON.stringify({ ticket: { from: 'a', subject: 'b', body: 'c' }, steps: [] }),
    }),
  )
  expect(denied.status).toBe(401)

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
  const early = await storeState(
    new Request('http://local/api/state', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': 'test-secret' },
      body: JSON.stringify({ gate: 'reply' }),
    }),
  )
  expect(((await early.json()) as { gates: { reply: string } }).gates.reply).toBe('locked')

  await storeState(
    new Request('http://local/api/state', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': 'test-secret' },
      body: JSON.stringify({ gate: 'merge' }),
    }),
  )
  await storeState(
    new Request('http://local/api/state', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-brewly-secret': 'test-secret' },
      body: JSON.stringify({ gate: 'reply' }),
    }),
  )
  const raw = await (await getState()).text()
  expect(raw).not.toContain('lena@example.com')
  expect(raw).not.toContain('07:30 poured at 08:30')
  expect(raw).toContain('Brew an hour late after DST')
  expect(raw).not.toContain('reply_draft')
  const state = JSON.parse(raw) as { status: string; gates: { merge: string; reply: string } }
  expect(state.gates).toEqual({ merge: 'approved', reply: 'approved' })
  expect(state.status).toBe('resolved')
})
