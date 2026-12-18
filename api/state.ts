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
  try {
    return await import('./engine.js')
  } catch (first) {
    try {
      const { pathToFileURL } = await import('node:url')
      return await import(pathToFileURL(`${process.cwd()}/api/engine.js`).href)
    } catch {
      throw first
    }
  }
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
