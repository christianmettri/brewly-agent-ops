import pg from 'pg'

const cache = globalThis as unknown as { dbPool?: pg.Pool; dbLocal?: Promise<LocalDb>; dbKind?: 'pg' | 'kv' }

const DOC_KEY = 'brewly-desk'

export function storeKind(): 'pg' | 'kv' {
  return cache.dbKind ?? 'pg'
}

function databaseUrl(): string {
  const env = process.env as Record<string, string | undefined>
  for (const name of ['DATABASE_URL_UNPOOLED', 'POSTGRES_URL_NON_POOLING', 'DATABASE_URL', 'POSTGRES_URL', 'POSTGRES_PRISMA_URL']) {
    const value = env[name]?.trim()
    if (value) return value
  }
  return ''
}

interface LocalDb {
  query<T>(text: string, params?: unknown[]): Promise<{ rows: T[] }>
  exec(text: string): Promise<unknown>
  transaction<T>(fn: (tx: LocalDb) => Promise<T>): Promise<T>
  close(): Promise<void>
}

export async function sql<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const url = databaseUrl()
  if (url !== '') {
    cache.dbKind = 'pg'
    return queryPostgres<T>(url, text, params)
  }
  if (process.env.NODE_ENV === 'production' && process.env.VITEST !== 'true') {
    cache.dbKind = 'kv'
    return kvQuery<T>(text, params)
  }
  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined
    throw error
  })
  return (await (await cache.dbLocal).query<T>(text, params)).rows
}

async function queryPostgres<T>(connectionString: string, text: string, params: unknown[]): Promise<T[]> {
  const local = /localhost|127\.0\.0\.1/.test(connectionString)
  cache.dbPool ??= new pg.Pool({
    connectionString,
    max: 1,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 20000,
    ssl: local ? undefined : { rejectUnauthorized: false },
  })
  const result = await cache.dbPool.query(text, params)
  return result.rows as T[]
}

interface DeskDoc {
  seq: number
  ticket: string | null
}

function kvTarget(): { url: string; token: string } | { token: string } | null {
  const env = process.env as Record<string, string | undefined>
  const url = (env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL || '').replace(/\/$/, '')
  const token = (env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN || '').trim()
  if (url && token) return { url, token }
  const blob = (env.BLOB_READ_WRITE_TOKEN || '').trim()
  if (blob) return { token: blob }
  return null
}

async function kvQuery<T>(text: string, params: unknown[]): Promise<T[]> {
  const target = kvTarget()
  if (!target) throw new Error('kv-unconfigured')
  if (/^select\s+seq,\s*ticket/i.test(text)) {
    const doc = await kvRead(target)
    if (!doc) {
      const missing = new Error('relation "brewly_desk" does not exist') as Error & { code: string }
      missing.code = '42P01'
      throw missing
    }
    return [{ seq: doc.seq, ticket: doc.ticket }] as T[]
  }
  if (/^create\s+table/i.test(text)) return []
  if (/^insert\s+into\s+brewly_desk/i.test(text)) {
    if (!(await kvRead(target))) await kvWrite(target, { seq: 2001, ticket: null })
    return []
  }
  if (/^update\s+brewly_desk/i.test(text)) {
    await kvWrite(target, { seq: Number(params[0] ?? 2001), ticket: (params[1] as string | null) ?? null })
    return []
  }
  throw new Error('query')
}

async function kvRead(target: { url?: string; token: string }): Promise<DeskDoc | null> {
  if (target.url) {
    const response = await fetch(target.url, {
      method: 'POST',
      headers: { authorization: `Bearer ${target.token}`, 'content-type': 'application/json' },
      body: JSON.stringify(['GET', DOC_KEY]),
    })
    if (!response.ok) throw new Error('kv-read')
    const body = (await response.json()) as { result?: string | null }
    if (!body.result) return null
    return JSON.parse(body.result) as DeskDoc
  }
  const response = await fetch(`https://vercel.com/api/blob/v1?pathname=${DOC_KEY}.json`, {
    headers: { authorization: `Bearer ${target.token}`, 'x-api-version': '7' },
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error('kv-read')
  const meta = (await response.json()) as { url?: string }
  if (!meta.url) return null
  const file = await fetch(meta.url, { headers: { authorization: `Bearer ${target.token}` } })
  if (file.status === 404) return null
  if (!file.ok) throw new Error('kv-read')
  return (await file.json()) as DeskDoc
}

async function kvWrite(target: { url?: string; token: string }, doc: DeskDoc): Promise<void> {
  if (target.url) {
    const response = await fetch(target.url, {
      method: 'POST',
      headers: { authorization: `Bearer ${target.token}`, 'content-type': 'application/json' },
      body: JSON.stringify(['SET', DOC_KEY, JSON.stringify(doc)]),
    })
    if (!response.ok) throw new Error('kv-write')
    return
  }
  const response = await fetch(`https://vercel.com/api/blob/v1?pathname=${DOC_KEY}.json`, {
    method: 'PUT',
    headers: {
      authorization: `Bearer ${target.token}`,
      'x-api-version': '7',
      'x-content-type': 'application/json',
      'x-add-random-suffix': '0',
      'x-allow-overwrite': '1',
    },
    body: JSON.stringify(doc),
  })
  if (!response.ok) throw new Error('kv-write')
}

async function startLocal(): Promise<LocalDb> {
  const { readdir, readFile } = await import('node:fs/promises')
  const { PGlite } = await import('@electric-sql/pglite')
  const memory = process.env.VITEST === 'true' || process.env.NODE_ENV === 'production'
  const db = new PGlite(memory ? undefined : '.pglite')
  try {
    await db.exec('create table if not exists schema_migrations (name text primary key)')
    const done = new Set(
      (await db.query<{ name: string }>('select name from schema_migrations')).rows.map((row) => row.name),
    )
    const files = (await readdir('migrations').catch(() => [])).filter((file) => file.endsWith('.sql')).sort()
    for (const file of files.filter((name) => !done.has(name))) {
      const migration = await readFile(`migrations/${file}`, 'utf8')
      await db.transaction(async (tx) => {
        await tx.exec(migration)
        await tx.query('insert into schema_migrations (name) values ($1)', [file])
      })
    }
    return db as unknown as LocalDb
  } catch (error) {
    await db.close().catch(() => undefined)
    throw error
  }
}
