import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Em produção, `/api/proxy` é uma Vercel Function. No `npm run dev` este plugin roda o MESMO
 * código (api/proxy.ts) dentro do servidor do Vite, para o ambiente local se comportar igual.
 */
function apiDevServer(): Plugin {
  return {
    name: 'api-dev-server',
    configureServer(server) {
      server.middlewares.use('/api/proxy', async (req, res) => {
        try {
          const { GET } = (await server.ssrLoadModule('/api/proxy.ts')) as {
            GET: (request: Request) => Promise<Response>
          }

          const headers = new Headers()
          for (const [name, value] of Object.entries(req.headers)) {
            if (typeof value === 'string') headers.set(name, value)
          }
          const url = `http://${req.headers.host ?? 'localhost'}${req.originalUrl ?? req.url ?? ''}`

          if (req.method !== 'GET') {
            res.statusCode = 405
            res.end()
            return
          }

          const response = await GET(new Request(url, { headers }))
          res.statusCode = response.status
          response.headers.forEach((value, name) => res.setHeader(name, value))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (error) {
          server.config.logger.error(`[api] ${error instanceof Error ? error.message : String(error)}`)
          res.statusCode = 500
          res.end()
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Chaves de servidor (sem prefixo VITE_) vindas do .env, disponíveis só para o proxy local.
  const env = loadEnv(mode, process.cwd(), '')
  for (const name of ['OPENWEATHERMAP_API_KEY', 'UNSPLASH_API_KEY']) {
    if (env[name]) process.env[name] = env[name]
  }
  if (mode === 'development' && !process.env.OPENWEATHERMAP_API_KEY) {
    console.warn('\n[api] OPENWEATHERMAP_API_KEY não definida no .env: o clima não vai carregar (rode "npm run check:env").\n')
  }

  return { plugins: [react(), apiDevServer()] }
})
