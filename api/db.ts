const cache = globalThis as unknown as { dbPool?: DbPool; dbLocal?: Promise<LocalDb>; dbUrl?: string }

function databaseUrl(): string {
  const env = process.env as Record<string, string | undefined>
  return (env.DATABASE_URL_UNPOOLED || env.DATABASE_URL || '').trim()
}

interface DbPool {
  query(text: string, params?: unknown[]): Promise<{ rows: unknown[] }>
  on(event: 'error', listener: (error: unknown) => void): void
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

async function loadPool(connectionString: string): Promise<DbPool> {
  if (cache.dbPool && cache.dbUrl === connectionString) return cache.dbPool
  const Pool = await loadPoolConstructor()
  const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 8000 })
  pool.on('error', () => {
    cache.dbPool = undefined
  })
  cache.dbPool = pool
  cache.dbUrl = connectionString
  return pool
}

async function loadPoolConstructor(): Promise<new (config: object) => DbPool> {
  try {
    const loaded = (await import('pg')) as { Pool?: new (config: object) => DbPool; default?: { Pool?: new (config: object) => DbPool } }
    const imported = loaded.Pool ?? loaded.default?.Pool
    if (imported) return imported
  } catch {
    // The function bundle may omit the package. Fall through to a runtime require.
  }
  const { createRequire } = await import('node:module')
  const { pathToFileURL } = await import('node:url')
  const require = createRequire(pathToFileURL(`${process.cwd()}/package.json`))
  const required = require('pg') as { Pool?: new (config: object) => DbPool; default?: { Pool?: new (config: object) => DbPool } }
  const Pool = required.Pool ?? required.default?.Pool
  if (!Pool) throw new Error('missing-module')
  return Pool
}

async function queryPostgres<T>(connectionString: string, text: string, params: unknown[]): Promise<T[]> {
  const pool = await loadPool(connectionString)
  return (await pool.query(text, params)).rows as T[]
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
