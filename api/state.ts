import 'pg'
import { getState, postState } from './desk'

export const runtime = 'nodejs'

function failure(error: unknown): Response {
  const message = error instanceof Error ? error.message : ''
  const pgCode = error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code) : ''
  let code = 'query'
  if (message.includes('DATABASE_URL')) code = 'no-database'
  else if (/certificate|ECONN|ENOTFOUND|timeout|connect/i.test(message)) code = 'connect'
  else if (/Cannot find module|MODULE_NOT_FOUND|ERR_MODULE/.test(message)) code = 'missing-module'
  else if (pgCode.startsWith('28')) code = 'auth'
  else if (pgCode) code = `pg-${pgCode.slice(0, 8)}`
  return Response.json({ ok: false, error: code }, { status: 500, headers: { 'cache-control': 'no-store' } })
}

export async function GET(): Promise<Response> {
  try {
    return await getState()
  } catch (error) {
    return failure(error)
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    return await postState(request)
  } catch (error) {
    return failure(error)
  }
}
