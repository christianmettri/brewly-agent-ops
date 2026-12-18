export const runtime = 'nodejs'

function failure(error: unknown): Response {
  const message = error instanceof Error ? error.message : ''
  const code = message.includes('DATABASE_URL') ? 'no-database' : /connect|ECONN|ENOTFOUND|timeout|certificate/i.test(message) ? 'connect' : 'query'
  return Response.json({ ok: false, error: code }, { status: 500, headers: { 'cache-control': 'no-store' } })
}

export async function GET(): Promise<Response> {
  try {
    const { getState } = await import('./desk')
    return await getState()
  } catch (error) {
    return failure(error)
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const { postState } = await import('./desk')
    return await postState(request)
  } catch (error) {
    return failure(error)
  }
}
