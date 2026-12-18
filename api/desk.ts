import { createHash, timingSafeEqual } from 'node:crypto'
import { sql, storeKind } from './db.js'

const DESK_KEY_SHA256 = '97a2d454a118dd909d89d24980b9b354cf54f5392f86a446970a033657839e35'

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
  updatedAt?: number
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

const postClock = globalThis as unknown as { brewlyFailAll?: number[]; brewlyFailByKey?: Record<string, number[]> }
const CASE_MS = 30 * 60 * 1000

function keyOk(header: string | null): boolean {
  const given = (header ?? '').trim()
  if (!given) return false
  const hash = createHash('sha256').update(given).digest('hex')
  const left = new TextEncoder().encode(hash)
  const right = new TextEncoder().encode(DESK_KEY_SHA256)
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

function rejectKey(header: string | null): Response {
  const now = Date.now()
  const all = (postClock.brewlyFailAll ?? []).filter((at) => now - at < 60_000)
  const id = createHash('sha256').update((header ?? '').trim()).digest('hex')
  const byKey = postClock.brewlyFailByKey ?? {}
  const mine = (byKey[id] ?? []).filter((at) => now - at < 60_000)
  all.push(now)
  mine.push(now)
  postClock.brewlyFailAll = all
  byKey[id] = mine
  postClock.brewlyFailByKey = byKey
  if (all.length > 10 || mine.length > 10) return json({ ok: false, error: 'rate' }, 429)
  return json({ ok: false, error: 'unauthorized' }, 401)
}

export async function resetDesk(): Promise<void> {
  postClock.brewlyFailAll = []
  postClock.brewlyFailByKey = {}
  await load()
  await save({ seq: 2001, ticket: null })
}

function clip(value: unknown, max: number): string {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

function clean(value: unknown, max: number): string {
  return clip(
    String(value ?? '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/[<>]/g, ' ')
      .replace(/https?:\/\/\S+/gi, ' ')
      .replace(/\bwww\.\S+/gi, ' '),
    max,
  )
}

async function live(): Promise<Slot> {
  const slot = await load()
  const ticket = slot.ticket
  if (!ticket) return slot
  const at = typeof ticket.updatedAt === 'number' ? ticket.updatedAt : 0
  if (Date.now() - at <= CASE_MS) return slot
  const cleared = { seq: slot.seq, ticket: null }
  await save(cleared)
  return cleared
}

function json(body: unknown, status = 200, desk: string = storeKind()): Response {
  return Response.json(body, {
    status,
    headers: { 'cache-control': 'no-store', 'x-brewly-desk': desk, 'x-brewly-rev': '16' },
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

function maskEmails(value: string): string {
  return value.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, (email) => {
    const at = email.indexOf('@')
    return at > 0 ? `${email[0]}***${email.slice(at)}` : 'a***@example.com'
  })
}

function maskSender(value: string): string {
  const found = value.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/)
  const email = found?.[0] ?? value.trim()
  return maskEmails(email.includes('@') ? email : 'a***@example.com')
}

function issueLabel(ticket: RemoteTicket): string {
  const hay = `${ticket.subject} ${ticket.body}`.toLowerCase()
  if (/daylight|dst|hour late|07:30|08:30/.test(hay)) return 'Brew an hour late after DST'
  if (/194|checkout|price|€/.test(hay)) return 'Checkout total did not match the page'
  if (/withdrawal|7-day|14 day/.test(hay)) return 'Withdrawal period looked too short'
  return 'Support case'
}

function founderSnapshot(slot: Slot): RemoteState {
  const full = snapshot(slot)
  const ticket = full.ticket
  if (!ticket) return full
  const shown = { ...ticket }
  delete shown.updatedAt
  return {
    ...full,
    ticket: {
      ...shown,
      from: maskSender(ticket.from),
      subject: maskEmails(ticket.subject),
      body: maskEmails(ticket.body),
      reply_draft: ticket.reply_draft ? maskEmails(ticket.reply_draft) : null,
      changelog: ticket.changelog ? maskEmails(ticket.changelog) : null,
      steps: ticket.steps.map((step) => ({
        ...step,
        summary: maskEmails(step.summary),
        evidence: maskEmails(step.evidence),
        output: maskEmails(step.output),
      })),
    },
  }
}

function publicSnapshot(slot: Slot) {
  const full = snapshot(slot)
  const ticket = full.ticket
  if (!ticket) return { ticket: null, gates: full.gates, status: full.status }
  return {
    status: full.status,
    gates: full.gates,
    ticket: {
      id: ticket.id,
      status: ticket.status,
      label: issueLabel(ticket),
      steps: ticket.steps.map((step) => ({ agent: step.agent, status: step.status })),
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
  const text = clip(value, 300)
  if (!text) return null
  if (!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/pull\/\d+\/?$/.test(text)) return null
  return text
}

export async function postAgentRun(request: Request): Promise<Response> {
  const header = request.headers.get('x-brewly-secret')
  if (!keyOk(header)) return rejectKey(header)
  return storeAgentRun(request)
}

export async function storeAgentRun(request: Request): Promise<Response> {
  const raw = await request.text()
  if (new TextEncoder().encode(raw).byteLength > 20 * 1024) return json({ ok: false, error: 'too-large' }, 413)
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
  const current = await live()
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
  if (typeof record?.changelog === 'string') ticket.changelog = clean(record.changelog, 200) || null
  ticket.status = derive(ticket)
  ticket.updatedAt = Date.now()
  current.ticket = ticket
  await save(current)
  return json({ ok: true, ...founderSnapshot(current) })
}

export async function getState(request?: Request): Promise<Response> {
  try {
    const slot = await live()
    const header = request?.headers.get('x-brewly-secret') ?? null
    return json(keyOk(header) ? founderSnapshot(slot) : publicSnapshot(slot))
  } catch (error) {
    return json({ ticket: null, gates: { merge: 'locked', reply: 'locked' }, status: 'idle' }, 200, shortError(error))
  }
}

export async function postState(request: Request): Promise<Response> {
  const header = request.headers.get('x-brewly-secret')
  if (!keyOk(header)) return rejectKey(header)
  return storeState(request)
}

export async function storeState(request: Request): Promise<Response> {
  const raw = await request.text()
  if (new TextEncoder().encode(raw).byteLength > 20 * 1024) return json({ ok: false, error: 'too-large' }, 413)
  let body: unknown
  try {
    body = JSON.parse(raw) as unknown
  } catch {
    return json({ ok: false, error: 'json' }, 400)
  }
  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : {}
  if (record.reset === true) {
    await resetDesk()
    return json(founderSnapshot(await load()))
  }
  const current = await live()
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
  ticket.updatedAt = Date.now()
  await save(current)
  return json({ ok: true, ...founderSnapshot(current) })
}
