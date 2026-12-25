import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { api } from './server/api.ts'

export default defineConfig({
  // Vite must not read or watch .env.local: the keys are for server/keys.ts only, and a new key should not restart a running crew.
  envDir: false,
  plugins: [react(), { name: 'crew-api', configureServer(server) { server.middlewares.use((req, res, next) => { void api(req, res, next) }) } }],
  server: { host: '127.0.0.1', port: 4321, strictPort: true },
})
