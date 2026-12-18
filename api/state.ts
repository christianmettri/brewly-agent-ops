import { getState, postState } from './desk'

export async function GET(): Promise<Response> {
  try {
    return await getState()
  } catch {
    return Response.json({ ok: false, error: 'desk' }, { status: 500, headers: { 'cache-control': 'no-store' } })
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    return await postState(request)
  } catch {
    return Response.json({ ok: false, error: 'desk' }, { status: 500, headers: { 'cache-control': 'no-store' } })
  }
}
