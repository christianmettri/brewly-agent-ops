export const runtime = 'nodejs'

const IDLE = { ticket: null, gates: { merge: 'locked', reply: 'locked' }, status: 'idle' }

function idle(error: unknown): Response {
  const message = error instanceof Error ? error.message : String(error ?? '')
  return Response.json(IDLE, {
    status: 200,
    headers: {
      'cache-control': 'no-store',
      'x-brewly-rev': '8',
      'x-brewly-desk': message.replace(/\s+/g, ' ').slice(0, 180) || 'idle',
    },
  })
}

async function engine(): Promise<{
  getState: () => Promise<Response>
  postState: (request: Request) => Promise<Response>
}> {
  const load = new Function('spec', 'return import(spec)') as (spec: string) => Promise<{
    getState: () => Promise<Response>
    postState: (request: Request) => Promise<Response>
  }>
  const specs = ['./engine.js']
  try {
    const { pathToFileURL } = await import('node:url')
    specs.push(pathToFileURL(`${process.cwd()}/api/engine.js`).href)
  } catch {
    // The relative path is still tried when node:url is unavailable.
  }
  let last: unknown
  for (const spec of specs) {
    try {
      return await load(spec)
    } catch (error) {
      last = error
    }
  }
  throw last instanceof Error ? last : new Error('missing-module')
}

export async function GET(): Promise<Response> {
  try {
    return await (await engine()).getState()
  } catch (error) {
    return idle(error)
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    return await (await engine()).postState(request)
  } catch (error) {
    return idle(error)
  }
}
