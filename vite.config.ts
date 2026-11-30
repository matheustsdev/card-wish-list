import devServer from '@hono/vite-dev-server'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  // O servidor lê process.env. Valores já definidos (como os do Playwright) vencem o .env.local.
  const env = loadEnv(mode, process.cwd(), '')
  process.env.DATABASE_URL ??= env.DATABASE_URL

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Só /api/* vai para o Hono; o resto é a aplicação React servida pelo Vite.
      devServer({ entry: 'server/app.ts', exclude: [/^(?!\/api(\/|\?|$))/] }),
    ],
  }
})
