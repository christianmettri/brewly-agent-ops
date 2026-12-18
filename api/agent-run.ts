export const runtime = 'nodejs'

function failed(error: unknown): Response {
  const message = error instanceof Error ? error.message : String(error ?? '')
  return Response.json(
    { ok: false, status: 'idle' },
    {
      status: 200,
      headers: {
        'cache-control': 'no-store',
        'x-brewly-rev': '8',
        'x-brewly-desk': message.replace(/\s+/g, ' ').slice(0, 180) || 'idle',
      },
    },
  )
}

export async function POST(request: Request): Promise<Response> {
  try {
    let engine: { postAgentRun: (request: Request) => Promise<Response> }
    try {
      engine = await import('./engine.js')
    } catch (first) {
      try {
        const { pathToFileURL } = await import('node:url')
        engine = await import(pathToFileURL(`${process.cwd()}/api/engine.js`).href)
      } catch {
        throw first
      }
    }
    return await engine.postAgentRun(request)
  } catch (error) {
    return failed(error)
  }
}
