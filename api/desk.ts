type Engine = {
  getState: () => Promise<Response>
  postState: (request: Request) => Promise<Response>
  postAgentRun: (request: Request) => Promise<Response>
  resetDesk: () => Promise<void>
}

async function engine(): Promise<Engine> {
  return import('./engine.js')
}

export async function getState(): Promise<Response> {
  return (await engine()).getState()
}

export async function postState(request: Request): Promise<Response> {
  return (await engine()).postState(request)
}

export async function postAgentRun(request: Request): Promise<Response> {
  return (await engine()).postAgentRun(request)
}

export async function resetDesk(): Promise<void> {
  await (await engine()).resetDesk()
}
