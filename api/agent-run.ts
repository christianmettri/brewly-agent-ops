import { postAgentRun } from '../src/server/desk'

export function POST(request: Request): Promise<Response> {
  return postAgentRun(request)
}
