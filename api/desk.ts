import { sql, storeKind } from './db.js'

type AgentId = 'support' | 'engineering' | 'qa' | 'gdpr' | 'docs'

interface RemoteStep {
  agent: AgentId
  status: string
  summary: string
  evidence: string
  output: string
}

interface RemoteTicket {
  id: string
  from: string
  subject: string
  body: string
  steps: RemoteStep[]
  pr_url: string | null
  reply_draft: string | null
  changelog: string | null
  mergeApproved: boolean
  replyApproved: boolean
  status: string
}

interface RemoteState {
  ticket: RemoteTicket | null
  gates: { merge: 'locked' | 'pending' | 'approved'; reply: 'locked' | 'pending' | 'approved' }
  status: string
}

const AGENTS: AgentId[] = ['support', 'engineering', 'qa', 'gdpr', 'docs']

interface Slot {
  seq: number
  ticket: RemoteTicket | null
}

async function readRow(): Promise<Slot> {
  const rows = await sql<{ seq: number | string; ticket: string | null }>(
    `select seq, ticket from brewly_desk where id = 1`,
  )
  const row = rows[0]
  let ticket: RemoteTicket | null = null
  if (row?.ticket) {
    ticket = typeof row.ticket === 'string' ? (JSON.parse(row.ticket) as RemoteTicket) : row.ticket
  }
  return { seq: Number(row?.seq ?? 2001), ticket }
}

async function ensureTable(): Promise<void> {
  await sql(
    `create table if not exists brewly_desk (
      id integer primary key,
      seq integer not null,
      ticket text
    )`,
  )
  await sql(`insert into brewly_desk (id, seq, ticket) values (1, 2001, null) on conflict (id) do nothing`)
}

function missingTable(error: unknown): boolean {
  const code = error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code) : ''
  const message = error instanceof Error ? error.message : ''
  return code === '42P01' || /does not exist|undefined_table/i.test(message)
}

async function load(): Promise<Slot> {
  try {
    return await readRow()
  } catch (error) {
    if (!missingTable(error)) throw error
    await ensureTable()
    return readRow()
  }
}

async function save(slot: Slot): Promise<void> {
  await sql(`update brewly_desk set seq = $1, ticket = $2 where id = 1`, [
    slot.seq,
    slot.ticket ? JSON.stringify(slot.ticket) : null,
  ])
}

const postClock = globalThis as unknown as { brewlyPostHits?: number[] }

function allowPost(): boolean {
  const now = Date.now()
  const recent = (postClock.brewlyPostHits ?? []).filter((at) => now - at < 60_000)
  if (recent.length >= 10) {
    postClock.brewlyPostHits = recent
    return false
  }
  recent.push(now)
  postClock.brewlyPostHits = recent
  return true
}

export async function resetDesk(): Promise<void> {
  postClock.brewlyPostHits = []
  await load()
  await save({ seq: 2001, ticket: null })
}

function normalizeSecret(value: string | null | undefined): string {
  let text = (value ?? '').replace(/^\uFEFF/, '').trim()
  if (text.length >= 2 && ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'")))) {
    text = text.slice(1, -1).trim()
  }
  return text
}

function envSecret(): string | undefined {
  return normalizeSecret(process.env.INBOUND_SECRET) || undefined
}

function secretOk(header: string | null): boolean {
  const expected = envSecret() ?? ''
  const given = normalizeSecret(header)
  if (!expected || !given || given.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < expected.length; i += 1) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i)
  return diff === 0
}

function clean(value: unknown, max: number): string {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

function json(body: unknown, status = 200, desk = storeKind()): Response {
  return Response.json(body, {
    status,
    headers: { 'cache-control': 'no-store', 'x-brewly-desk': desk, 'x-brewly-rev': '9' },
  })
}

function shortError(error: unknown): string {
  const message = error instanceof Error ? error.message : ''
  if (message.includes('kv-unconfigured')) return 'kv-unconfigured'
  if (message.includes('kv-read') || message.includes('kv-write')) return 'kv-error'
  if (/certificate|self-signed/i.test(message)) return 'certificate'
  if (/ECONN|ENOTFOUND|timeout|connect/i.test(message)) return 'connect'
  if (/password|authentication|28P01/i.test(message)) return 'auth'
  return 'query'
}

function snapshot(slot: Slot): RemoteState {
  const ticket = slot.ticket
  const has = (agent: AgentId) => Boolean(ticket?.steps.some((step) => step.agent === agent))
  let status = 'idle'
  let merge: RemoteState['gates']['merge'] = 'locked'
  let reply: RemoteState['gates']['reply'] = 'locked'
  if (ticket) {
    status = ticket.status
    merge = ticket.mergeApproved ? 'approved' : has('engineering') ? 'pending' : 'locked'
    reply = ticket.replyApproved
      ? 'approved'
      : ticket.mergeApproved && (ticket.reply_draft || has('docs'))
        ? 'pending'
        : 'locked'
  }
  return { ticket, gates: { merge, reply }, status }
}

function publicSnapshot(slot: Slot): RemoteState {
  const full = snapshot(slot)
  const ticket = full.ticket
  if (!ticket) return { ticket: null, gates: full.gates, status: full.status }
  return {
    status: full.status,
    gates: full.gates,
    ticket: {
      id: ticket.id,
      from: 'Demo',
      subject: 'Shared case',
      body: '',
      steps: ticket.steps.map((step) => ({
        agent: step.agent,
        status: 'posted',
        summary: '',
        evidence: '',
        output: '',
      })),
      pr_url: null,
      reply_draft: null,
      changelog: null,
      mergeApproved: ticket.mergeApproved,
      replyApproved: ticket.replyApproved,
      status: full.status,
    },
  }
}

function derive(ticket: RemoteTicket): string {
  const has = (agent: AgentId) => ticket.steps.some((step) => step.agent === agent)
  if (ticket.replyApproved) return 'resolved'
  if (ticket.mergeApproved && (ticket.reply_draft || has('docs'))) return 'reply awaiting approval'
  if (ticket.mergeApproved) return 'release approved'
  if (has('engineering')) return 'awaiting release approval'
  if (has('support')) return 'triaged'
  return 'open'
}

function prUrl(value: unknown): string | null {
  const text = clean(value, 300)
  if (!text) return null
  if (!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/pull\/\d+\/?$/.test(text)) return null
  return text
}

export async function postAgentRun(request: Request): Promise<Response> {
  const raw = await request.text()
  if (new TextEncoder().encode(raw).byteLength > 20 * 1024) return json({ ok: false, error: 'too-large' }, 413)
  if (!allowPost()) return json({ ok: false, error: 'rate' }, 429)
  let body: unknown
  try {
    body = JSON.parse(raw) as unknown
  } catch {
    return json({ ok: false, error: 'json' }, 400)
  }
  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : null
  const rawTicket = record?.ticket && typeof record.ticket === 'object' ? (record.ticket as Record<string, unknown>) : null
  if (!rawTicket) return json({ ok: false, error: 'ticket' }, 400)
  const from = clean(rawTicket.from, 120) || 'customer@example.com'
  const subject = clean(rawTicket.subject, 160) || 'Support mail'
  const text = clean(rawTicket.body, 2000) || subject
  const steps: RemoteStep[] = []
  if (Array.isArray(record?.steps)) {
    for (const item of record.steps) {
      if (!item || typeof item !== 'object') continue
      const step = item as Record<string, unknown>
      if (!AGENTS.includes(step.agent as AgentId)) continue
      steps.push({
        agent: step.agent as AgentId,
        status: clean(step.status, 40) || 'posted',
        summary: clean(step.summary, 280),
        evidence: clean(step.evidence, 400),
        output: clean(step.output, 900),
      })
    }
  }
  const current = await load()
  const same = current.ticket && current.ticket.from === from && current.ticket.subject === subject ? current.ticket : null
  const ticket: RemoteTicket = same ?? {
    id: `BRL-${current.seq}`,
    from,
    subject,
    body: text,
    steps: [],
    pr_url: null,
    reply_draft: null,
    changelog: null,
    mergeApproved: false,
    replyApproved: false,
    status: 'open',
  }
  if (!same) current.seq += 1
  ticket.body = text
  for (const step of steps) {
    ticket.steps = ticket.steps.filter((item) => item.agent !== step.agent).concat(step)
  }
  if (record && 'pr_url' in record) ticket.pr_url = prUrl(record.pr_url)
  if (typeof record?.reply_draft === 'string') ticket.reply_draft = clean(record.reply_draft, 1200) || null
  ticket.changelog = null
  ticket.status = derive(ticket)
  current.ticket = ticket
  await save(current)
  return json({ ok: true, ...publicSnapshot(current) })
}

export async function getState(): Promise<Response> {
  try {
    return json(publicSnapshot(await load()))
  } catch (error) {
    return json({ ticket: null, gates: { merge: 'locked', reply: 'locked' }, status: 'idle' }, 200, shortError(error))
  }
}

export async function postState(request: Request): Promise<Response> {
  if (!envSecret()) return json({ ok: false, error: 'secret-not-configured' }, 503)
  if (!secretOk(request.headers.get('x-brewly-secret'))) return json({ ok: false, error: 'unauthorized' }, 401)
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return json({ ok: false, error: 'json' }, 400)
  }
  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : {}
  if (record.reset === true) {
    await resetDesk()
    return json(publicSnapshot(await load()))
  }
  const current = await load()
  const ticket = current.ticket
  if (!ticket) return json({ ok: false, error: 'no-ticket' }, 404)
  if (record.gate === 'merge') {
    if (ticket.steps.some((step) => step.agent === 'engineering') && !ticket.mergeApproved) ticket.mergeApproved = true
  } else if (record.gate === 'reply') {
    const ready = Boolean(ticket.reply_draft) || ticket.steps.some((step) => step.agent === 'docs')
    if (ticket.mergeApproved && ready && !ticket.replyApproved) ticket.replyApproved = true
  } else {
    return json({ ok: false, error: 'gate' }, 400)
  }
  ticket.status = derive(ticket)
  await save(current)
  return json({ ok: true, ...publicSnapshot(current) })
}
