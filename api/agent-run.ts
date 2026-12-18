export const runtime = 'nodejs'

export async function POST(request: Request): Promise<Response> {
  try {
    const { postAgentRun } = await import('./desk')
    return await postAgentRun(request)
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    const code = message.includes('DATABASE_URL') ? 'no-database' : /Cannot find module/.test(message) ? 'missing-module' : 'query'
    return Response.json({ ok: false, error: code }, { status: 500, headers: { 'cache-control': 'no-store' } })
  }
}
