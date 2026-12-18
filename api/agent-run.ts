export const runtime = 'nodejs'

function normalizeSecret(value: string | null | undefined): string {
  let text = (value ?? '').replace(/^\uFEFF/, '').trim()
  if (text.length >= 2 && ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'")))) {
    text = text.slice(1, -1).trim()
  }
  return text
}

function unauthorized(request: Request): boolean {
  const expected = normalizeSecret(process.env.INBOUND_SECRET)
  const header = normalizeSecret(request.headers.get('x-brewly-secret'))
  if (!expected || !header || header.length !== expected.length) return true
  let diff = 0
  for (let i = 0; i < expected.length; i += 1) diff |= header.charCodeAt(i) ^ expected.charCodeAt(i)
  return diff !== 0
}

export async function POST(request: Request): Promise<Response> {
  if (unauthorized(request)) {
    return Response.json({ ok: false, error: 'unauthorized' }, { status: 401, headers: { 'cache-control': 'no-store' } })
  }
  try {
    const { postAgentRun } = await import('./desk')
    return await postAgentRun(request)
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    const code = message.includes('DATABASE_URL') ? 'no-database' : /Cannot find module/.test(message) ? 'missing-module' : 'query'
    return Response.json({ ok: false, error: code }, { status: 500, headers: { 'cache-control': 'no-store' } })
  }
}
