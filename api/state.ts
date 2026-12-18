export const runtime = 'nodejs'

const EMPTY = { ticket: null, gates: { merge: 'locked', reply: 'locked' }, status: 'idle' }
const IDLE_HEADERS = { 'cache-control': 'no-store', 'x-brewly-rev': '16' }

function failureCode(error: unknown): string {
  const message = error instanceof Error ? error.message : ''
  const pgCode = error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code) : ''
  if (message.includes('DATABASE_URL')) return 'no-database'
  if (/certificate/i.test(message)) return 'certificate'
  if (/ECONN|ENOTFOUND|timeout|connect/i.test(message)) return 'connect'
  if (/Cannot find module|MODULE_NOT_FOUND|ERR_MODULE|missing-module/.test(message)) return 'missing-module'
  if (pgCode.startsWith('28')) return 'auth'
  if (/^[0-9A-Z]{5}$/.test(pgCode)) return `pg-${pgCode}`
  return 'query'
}

export async function GET(request: Request): Promise<Response> {
  try {
    const { getState } = await import('./desk.js')
    return await getState(request)
  } catch (error) {
    return Response.json(EMPTY, {
      status: 200,
      headers: { ...IDLE_HEADERS, 'x-brewly-desk': failureCode(error) },
    })
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const { postState } = await import('./desk.js')
    return await postState(request)
  } catch {
    return Response.json({ ok: false, error: 'query' }, { status: 500, headers: IDLE_HEADERS })
  }
}
