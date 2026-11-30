// Postgres de teste sem Docker: PGlite em memória, exposto em localhost pelo protocolo do Postgres.
// Aplica as migrações de drizzle/ (as mesmas do Supabase) antes de aceitar conexões.
// Uso: yarn db:test-server  (porta em DB_TEST_PORT, padrão 54329)
import { existsSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'

const port = Number(process.env.DB_TEST_PORT ?? 54329)
const db = await PGlite.create()

if (existsSync('drizzle/meta/_journal.json')) {
  await migrate(drizzle(db), { migrationsFolder: 'drizzle' })
} else {
  console.warn('drizzle/ ainda não tem migrações (Tarefa 03): o banco de teste sobe sem tabelas.')
}

// ponytail: o PGlite executa uma consulta por vez; as conexões extras entram na fila dele.
const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1', maxConnections: 10 })
await server.start()
console.log(`banco de teste em postgres://postgres@127.0.0.1:${port}/postgres`)

const parar = async () => { await server.stop(); await db.close(); process.exit(0) }
process.on('SIGINT', parar)
process.on('SIGTERM', parar)
