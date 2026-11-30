import { defineConfig } from 'drizzle-kit'

try { process.loadEnvFile('.env.local') } catch { /* sem .env.local: usa o ambiente */ }

export default defineConfig({
  dialect: 'postgresql',
  schema: './server/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
})
