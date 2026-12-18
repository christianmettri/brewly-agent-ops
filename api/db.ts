export async function GET(): Promise<Response> {
  return Response.json({ status: 'idle' }, { status: 200, headers: { 'cache-control': 'no-store' } })
}
