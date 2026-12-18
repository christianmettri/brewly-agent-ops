import { postAgentRun } from './desk'

export async function POST(request: Request): Promise<Response> {
  try {
    return await postAgentRun(request)
  } catch {
    return Response.json({ ok: false, error: 'desk' }, { status: 500, headers: { 'cache-control': 'no-store' } })
  }
}
