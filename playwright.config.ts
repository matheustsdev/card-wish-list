import { defineConfig, devices } from '@playwright/test'

const dbPort = 54329
const appPort = 5174
const databaseUrl = process.env.E2E_DATABASE_URL ?? `postgres://postgres@127.0.0.1:${dbPort}/postgres`

// Os E2E apagam e recriam os dados: nunca podem apontar para o Supabase.
const host = new URL(databaseUrl).hostname
if (host !== '127.0.0.1' && host !== 'localhost') {
  throw new Error(`E2E recusado: o banco precisa ser local, mas é ${host}`)
}

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  use: { baseURL: `http://127.0.0.1:${appPort}` },
  projects: [
    { name: 'mobile', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: [
    { command: 'node e2e/db-server.mjs', port: dbPort, env: { DB_TEST_PORT: String(dbPort) }, reuseExistingServer: false },
    { command: `yarn dev --port ${appPort} --strictPort --host 127.0.0.1`, url: `http://127.0.0.1:${appPort}/api/saude`, env: { DATABASE_URL: databaseUrl }, reuseExistingServer: false },
  ],
})
