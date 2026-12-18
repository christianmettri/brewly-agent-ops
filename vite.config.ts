import react from '@vitejs/plugin-react'
import type { Connect, Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

function apiPlugin(): Plugin {
  const attach: Connect.NextHandleFunction = async (req, res, next) => {
    const path = req.url?.split('?')[0]
    if (path !== '/api/agent-run' && path !== '/api/state') return next()
    const chunks: Buffer[] = []
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
    const { getState, postAgentRun, postState } = await import('./src/server/desk')
    const request = new Request(`http://127.0.0.1${req.url}`, {
      method: req.method,
      headers: {
        'content-type': String(req.headers['content-type'] || ''),
        'x-brewly-secret': String(req.headers['x-brewly-secret'] || ''),
      },
      body: req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks),
    })
    const response =
      path === '/api/agent-run' ? await postAgentRun(request) : req.method === 'POST' ? await postState(request) : getState()
    res.statusCode = response.status
    res.setHeader('content-type', 'application/json; charset=utf-8')
    res.setHeader('cache-control', 'no-store')
    res.end(Buffer.from(await response.arrayBuffer()))
  }
  return {
    name: 'brewly-api',
    configureServer(server) {
      server.middlewares.use(attach)
    },
    configurePreviewServer(server) {
      server.middlewares.use(attach)
    },
  }
}

export default defineConfig({
  plugins: [react(), apiPlugin()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
  },
})
