export const runtime = 'nodejs'

function normalizeSecret(value: string | null | undefined): string {
  let text = (value ?? '').replace(/^\uFEFF/, '').trim()
  if (text.length >= 2 && ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'")))) {
    text = text.slice(1, -1).trim()
  }
  return text
}

function unauthorized(request: Request): Response | null {
  const expected = normalizeSecret(process.env.INBOUND_SECRET)
  const header = normalizeSecret(request.headers.get('x-brewly-secret'))
  if (!header) return Response.json({ ok: false, error: 'unauthorized' }, { status: 401, headers: { 'cache-control': 'no-store' } })
  if (!expected) return Response.json({ ok: false, error: 'secret-not-configured' }, { status: 503, headers: { 'cache-control': 'no-store' } })
  if (header.length !== expected.length) {
    return Response.json({ ok: false, error: 'unauthorized' }, { status: 401, headers: { 'cache-control': 'no-store' } })
  }
  let diff = 0
  for (let i = 0; i < expected.length; i += 1) diff |= header.charCodeAt(i) ^ expected.charCodeAt(i)
  if (diff !== 0) return Response.json({ ok: false, error: 'unauthorized' }, { status: 401, headers: { 'cache-control': 'no-store' } })
  return null
}

export async function POST(request: Request): Promise<Response> {
  const denied = unauthorized(request)
  if (denied) return denied
  try {
    await import('pg').catch(() => undefined)
    const { postAgentRun } = await import('./desk')
    return await postAgentRun(request)
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    const code = message.includes('DATABASE_URL') ? 'no-database' : /Cannot find module/.test(message) ? 'missing-module' : 'query'
    return Response.json({ ok: false, error: code }, { status: 500, headers: { 'cache-control': 'no-store' } })
  }
}
