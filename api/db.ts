import { createRequire } from 'node:module'

const nodeRequire = createRequire(import.meta.url)

const cache = globalThis as unknown as { dbPool?: PgPool; dbLocal?: Promise<LocalDb>; dbUrl?: string }

interface PgPool {
  query<T>(text: string, params?: unknown[]): Promise<{ rows: T[] }>
  end(): Promise<void>
}

function databaseUrl(): string {
  const env = process.env as Record<string, string | undefined>
  return (env.DATABASE_URL_UNPOOLED || env.DATABASE_URL || '').trim()
}

interface LocalDb {
  query<T>(text: string, params?: unknown[]): Promise<{ rows: T[] }>
  exec(text: string): Promise<unknown>
  transaction<T>(fn: (tx: LocalDb) => Promise<T>): Promise<T>
  close(): Promise<void>
}

export async function sql<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const url = databaseUrl()
  if (url !== '') return queryPostgres<T>(url, text, params)
  if (process.env.NODE_ENV === 'production' && process.env.VITEST !== 'true') {
    throw new Error('DATABASE_URL is not set')
  }
  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined
    throw error
  })
  return (await (await cache.dbLocal).query<T>(text, params)).rows
}

function poolFor(connectionString: string): PgPool {
  if (cache.dbPool && cache.dbUrl === connectionString) return cache.dbPool
  const pg = nodeRequire('pg') as { Pool: new (config: object) => PgPool }
  const local = /localhost|127\.0\.0\.1/.test(connectionString)
  const pool = new pg.Pool({
    connectionString,
    max: 1,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 20000,
    ssl: local ? undefined : { rejectUnauthorized: false },
  })
  cache.dbPool = pool
  cache.dbUrl = connectionString
  return pool
}

async function queryPostgres<T>(connectionString: string, text: string, params: unknown[]): Promise<T[]> {
  const result = await poolFor(connectionString).query<T>(text, params)
  return result.rows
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
