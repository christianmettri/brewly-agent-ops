export const runtime = 'nodejs'

export async function POST(request: Request): Promise<Response> {
  try {
    const { postAgentRun } = await import('./desk.js')
    return await postAgentRun(request)
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    const code = message.includes('kv-unconfigured')
      ? 'kv-unconfigured'
      : message.includes('DATABASE_URL')
        ? 'no-database'
        : /Cannot find module|ERR_MODULE/.test(message)
          ? 'missing-module'
          : /certificate|self-signed/i.test(message)
            ? 'certificate'
            : 'query'
    return Response.json(
      { ok: false, error: code },
      { status: 500, headers: { 'cache-control': 'no-store', 'x-brewly-rev': '17', 'x-brewly-desk': code } },
    )
  }
}
