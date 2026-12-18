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
    const load = new Function('spec', 'return import(spec)') as (spec: string) => Promise<{
      postAgentRun: (request: Request) => Promise<Response>
    }>
    const specs = ['./engine.js']
    try {
      const { pathToFileURL } = await import('node:url')
      specs.push(pathToFileURL(`${process.cwd()}/api/engine.js`).href)
    } catch {
      // The relative path is still tried when node:url is unavailable.
    }
    let last: unknown
    let engine: { postAgentRun: (request: Request) => Promise<Response> } | undefined
    for (const spec of specs) {
      try {
        engine = await load(spec)
        break
      } catch (error) {
        last = error
      }
    }
    if (!engine) throw last instanceof Error ? last : new Error('missing-module')
    return await engine.postAgentRun(request)
  } catch (error) {
    return failed(error)
  }
}
