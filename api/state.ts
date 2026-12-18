import { getState, postState } from '../src/server/desk'

export function GET(): Response {
  return getState()
}

export function POST(request: Request): Promise<Response> {
  return postState(request)
}
