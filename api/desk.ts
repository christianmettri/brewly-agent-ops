import { sql } from './db'
import type { AgentId, RemoteState, RemoteStep, RemoteTicket } from '../src/types'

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

async function load(): Promise<Slot> {
  await ensureTable()
  return readRow()
}

async function save(slot: Slot): Promise<void> {
  await sql(`update brewly_desk set seq = $1, ticket = $2 where id = 1`, [
    slot.seq,
    slot.ticket ? JSON.stringify(slot.ticket) : null,
  ])
}

export async function resetDesk(): Promise<void> {
  await load()
  await save({ seq: 2001, ticket: null })
}

function envSecret(): string | undefined {
  return process.env.INBOUND_SECRET
}

function secretOk(header: string | null): boolean {
  const expected = envSecret()
  if (!expected || !header || header.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < header.length; i += 1) diff |= header.charCodeAt(i) ^ expected.charCodeAt(i)
  return diff === 0
}

function clean(value: unknown, max: number): string {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

function json(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { 'cache-control': 'no-store', 'x-brewly-desk': 'postgres' },
  })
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

function emailPattern(): RegExp {
  return /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g
}

function maskEmail(email: string): string {
  const at = email.indexOf('@')
  if (at <= 0) return '***'
  return `${email.slice(0, 1)}***${email.slice(at)}`
}

function maskEmails(value: string): string {
  return value.replace(emailPattern(), (email) => maskEmail(email))
}

function publicFrom(from: string): string {
  const email = from.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/)
  const maskedEmail = email ? maskEmail(email[0]) : ''
  const first = from
    .replace(emailPattern(), ' ')
    .replace(/[<>()"']/g, ' ')
    .split(/\s+/)
    .find((word) => /^[A-Za-z][A-Za-z'-]*$/.test(word))
  if (first && maskedEmail) return `${first} · ${maskedEmail}`
  return maskedEmail || first || 'Customer'
}

function publicSnapshot(slot: Slot): RemoteState {
  const full = snapshot(slot)
  const ticket = full.ticket
  if (!ticket) return { ticket: null, gates: full.gates, status: full.status }
  return {
    status: maskEmails(full.status),
    gates: full.gates,
    ticket: {
      id: ticket.id,
      from: publicFrom(ticket.from),
      subject: maskEmails(ticket.subject),
      body: maskEmails(ticket.body),
      steps: ticket.steps.map((step) => ({
        agent: step.agent,
        status: maskEmails(step.status),
        summary: maskEmails(step.summary),
        evidence: maskEmails(step.evidence),
        output: maskEmails(step.output),
      })),
      pr_url: ticket.pr_url,
      reply_draft: ticket.reply_draft ? maskEmails(ticket.reply_draft) : null,
      changelog: ticket.changelog ? maskEmails(ticket.changelog) : null,
      mergeApproved: ticket.mergeApproved,
      replyApproved: ticket.replyApproved,
      status: maskEmails(ticket.status),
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
  if (!envSecret()) return json({ ok: false, error: 'secret-not-configured' }, 503)
  if (!secretOk(request.headers.get('x-brewly-secret'))) return json({ ok: false, error: 'unauthorized' }, 401)
  let body: unknown
  try {
    body = await request.json()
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
  if (typeof record?.changelog === 'string') ticket.changelog = clean(record.changelog, 400) || null
  ticket.status = derive(ticket)
  current.ticket = ticket
  await save(current)
  return json({ ok: true, ...snapshot(current) })
}

export async function getState(): Promise<Response> {
  return json(publicSnapshot(await load()))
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
