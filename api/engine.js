const AGENTS = ['support', 'engineering', 'qa', 'gdpr', 'docs']

function cache() {
  return globalThis
}

function databaseUrl() {
  const env = process.env
  return (env.DATABASE_URL_UNPOOLED || env.DATABASE_URL || '').trim()
}

async function loadPg() {
  try {
    const mod = await import('pg')
    return mod.default ?? mod
  } catch (first) {
    const { createRequire } = await import('node:module')
    const require = createRequire(`${process.cwd()}/package.json`)
    try {
      return require('pg')
    } catch {
      throw first
    }
  }
}

async function sql(text, params = []) {
  const url = databaseUrl()
  if (url !== '') {
    const store = cache()
    if (!store.brewlyPool) {
      const pg = await loadPg()
      const pool = new pg.Pool({
        connectionString: url,
        max: 1,
        connectionTimeoutMillis: 8000,
        idleTimeoutMillis: 20000,
      })
      pool.on('error', () => {})
      store.brewlyPool = pool
    }
    const result = await store.brewlyPool.query(text, params)
    return result.rows
  }
  if (process.env.NODE_ENV === 'production' && process.env.VITEST !== 'true') {
    throw new Error('DATABASE_URL is not set')
  }
  const store = cache()
  if (!store.brewlyLocal) {
    store.brewlyLocal = startLocal().catch((error) => {
      store.brewlyLocal = undefined
      throw error
    })
  }
  const db = await store.brewlyLocal
  return (await db.query(text, params)).rows
}

async function startLocal() {
  const { readdir, readFile } = await import('node:fs/promises')
  const { PGlite } = await import('@electric-sql/pglite')
  const memory = process.env.VITEST === 'true' || process.env.NODE_ENV === 'production'
  const db = new PGlite(memory ? undefined : '.pglite')
  try {
    await db.exec('create table if not exists schema_migrations (name text primary key)')
    const done = new Set((await db.query('select name from schema_migrations')).rows.map((row) => row.name))
    const files = (await readdir('migrations').catch(() => [])).filter((file) => file.endsWith('.sql')).sort()
    for (const file of files.filter((name) => !done.has(name))) {
      const migration = await readFile(`migrations/${file}`, 'utf8')
      await db.transaction(async (tx) => {
        await tx.exec(migration)
        await tx.query('insert into schema_migrations (name) values ($1)', [file])
      })
    }
    return db
  } catch (error) {
    await db.close().catch(() => undefined)
    throw error
  }
}

async function readRow() {
  const rows = await sql('select seq, ticket from brewly_desk where id = 1')
  const row = rows[0]
  let ticket = null
  if (row?.ticket) ticket = typeof row.ticket === 'string' ? JSON.parse(row.ticket) : row.ticket
  return { seq: Number(row?.seq ?? 2001), ticket }
}

async function ensureTable() {
  await sql(
    `create table if not exists brewly_desk (
      id integer primary key,
      seq integer not null,
      ticket text
    )`,
  )
  await sql('insert into brewly_desk (id, seq, ticket) values (1, 2001, null) on conflict (id) do nothing')
}

function missingTable(error) {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : ''
  const message = error instanceof Error ? error.message : ''
  return code === '42P01' || /does not exist|undefined_table/i.test(message)
}

async function load() {
  try {
    return await readRow()
  } catch (error) {
    if (!missingTable(error)) throw error
    await ensureTable()
    return readRow()
  }
}

async function save(slot) {
  await sql('update brewly_desk set seq = $1, ticket = $2 where id = 1', [
    slot.seq,
    slot.ticket ? JSON.stringify(slot.ticket) : null,
  ])
}

function allowPost() {
  const now = Date.now()
  const store = cache()
  const recent = (store.brewlyPostHits ?? []).filter((at) => now - at < 60_000)
  if (recent.length >= 10) {
    store.brewlyPostHits = recent
    return false
  }
  recent.push(now)
  store.brewlyPostHits = recent
  return true
}

export async function resetDesk() {
  cache().brewlyPostHits = []
  await load()
  await save({ seq: 2001, ticket: null })
}

function normalizeSecret(value) {
  let text = (value ?? '').replace(/^\uFEFF/, '').trim()
  if (text.length >= 2 && ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'")))) {
    text = text.slice(1, -1).trim()
  }
  return text
}

function envSecret() {
  return normalizeSecret(process.env.INBOUND_SECRET) || undefined
}

function secretOk(header) {
  const expected = envSecret() ?? ''
  const given = normalizeSecret(header)
  if (!expected || !given || given.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < expected.length; i += 1) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i)
  return diff === 0
}

function clean(value, max) {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

function json(body, status = 200, desk = 'pg') {
  return Response.json(body, {
    status,
    headers: { 'cache-control': 'no-store', 'x-brewly-desk': desk, 'x-brewly-rev': '8' },
  })
}

function snapshot(slot) {
  const ticket = slot.ticket
  const has = (agent) => Boolean(ticket?.steps.some((step) => step.agent === agent))
  let status = 'idle'
  let merge = 'locked'
  let reply = 'locked'
  if (ticket) {
    status = ticket.status
    merge = ticket.mergeApproved ? 'approved' : has('engineering') ? 'pending' : 'locked'
    reply = ticket.replyApproved ? 'approved' : ticket.mergeApproved && (ticket.reply_draft || has('docs')) ? 'pending' : 'locked'
  }
  return { ticket, gates: { merge, reply }, status }
}

function publicSnapshot(slot) {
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

function derive(ticket) {
  const has = (agent) => ticket.steps.some((step) => step.agent === agent)
  if (ticket.replyApproved) return 'resolved'
  if (ticket.mergeApproved && (ticket.reply_draft || has('docs'))) return 'reply awaiting approval'
  if (ticket.mergeApproved) return 'release approved'
  if (has('engineering')) return 'awaiting release approval'
  if (has('support')) return 'triaged'
  return 'open'
}

function prUrl(value) {
  const text = clean(value, 300)
  if (!text) return null
  if (!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/pull\/\d+\/?$/.test(text)) return null
  return text
}

export async function postAgentRun(request) {
  const raw = await request.text()
  if (new TextEncoder().encode(raw).byteLength > 20 * 1024) return json({ ok: false, error: 'too-large' }, 413)
  if (!allowPost()) return json({ ok: false, error: 'rate' }, 429)
  let body
  try {
    body = JSON.parse(raw)
  } catch {
    return json({ ok: false, error: 'json' }, 400)
  }
  const record = body && typeof body === 'object' ? body : null
  const rawTicket = record?.ticket && typeof record.ticket === 'object' ? record.ticket : null
  if (!rawTicket) return json({ ok: false, error: 'ticket' }, 400)
  const from = clean(rawTicket.from, 120) || 'customer@example.com'
  const subject = clean(rawTicket.subject, 160) || 'Support mail'
  const text = clean(rawTicket.body, 2000) || subject
  const steps = []
  if (Array.isArray(record?.steps)) {
    for (const item of record.steps) {
      if (!item || typeof item !== 'object') continue
      if (!AGENTS.includes(item.agent)) continue
      steps.push({
        agent: item.agent,
        status: clean(item.status, 40) || 'posted',
        summary: clean(item.summary, 280),
        evidence: clean(item.evidence, 400),
        output: clean(item.output, 900),
      })
    }
  }
  const current = await load()
  const same = current.ticket && current.ticket.from === from && current.ticket.subject === subject ? current.ticket : null
  const ticket = same ?? {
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

export async function getState() {
  try {
    return json(publicSnapshot(await load()))
  } catch (error) {
    const message = error instanceof Error ? error.message : 'query'
    return json({ ticket: null, gates: { merge: 'locked', reply: 'locked' }, status: 'idle' }, 200, message.slice(0, 180))
  }
}

export async function postState(request) {
  if (!envSecret()) return json({ ok: false, error: 'secret-not-configured' }, 503)
  if (!secretOk(request.headers.get('x-brewly-secret'))) return json({ ok: false, error: 'unauthorized' }, 401)
  let body
  try {
    body = await request.json()
  } catch {
    return json({ ok: false, error: 'json' }, 400)
  }
  const record = body && typeof body === 'object' ? body : {}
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
