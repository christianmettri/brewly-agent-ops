export const runtime = 'nodejs'

const EMPTY = { ticket: null, gates: { merge: 'locked', reply: 'locked' }, status: 'idle' }

function emptyState(): Response {
  return Response.json(EMPTY, {
    status: 200,
    headers: { 'cache-control': 'no-store', 'x-brewly-desk': 'empty' },
  })
}

export async function GET(): Promise<Response> {
  try {
    const { getState } = await import('./desk')
    return await getState()
  } catch {
    return emptyState()
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const { postState } = await import('./desk')
    return await postState(request)
  } catch {
    return Response.json({ ok: false, error: 'query' }, { status: 500, headers: { 'cache-control': 'no-store' } })
  }
}
