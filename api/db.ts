import postgresDriver from './driver'

const cache = globalThis as unknown as { dbSql?: Sql; dbLocal?: Promise<LocalDb>; dbUrl?: string }

interface Sql {
  unsafe<T>(text: string, params?: unknown[]): Promise<T[]>
  end(options?: { timeout?: number }): Promise<void>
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

async function clientFor(connectionString: string): Promise<Sql> {
  if (cache.dbSql && cache.dbUrl === connectionString) return cache.dbSql
  const loaded = (await import('./driver')) as unknown as { default?: (url: string, options: object) => Sql }
  const fallback = postgresDriver as unknown as (url: string, options: object) => Sql
  const postgres = typeof loaded.default === 'function' ? loaded.default : fallback
  if (typeof postgres !== 'function') throw new Error('missing-module')
  const sql = postgres(connectionString, { max: 1, connect_timeout: 8, idle_timeout: 20 })
  cache.dbSql = sql
  cache.dbUrl = connectionString
  return sql
}

async function queryPostgres<T>(connectionString: string, text: string, params: unknown[]): Promise<T[]> {
  const sql = await clientFor(connectionString)
  return sql.unsafe<T>(text, params)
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
