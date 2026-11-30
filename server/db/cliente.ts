// Conexão com o Postgres do Supabase. Só o servidor usa (RNF-09), nunca o navegador.
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema.ts'

/**
 * prepare: false é exigido pelo pooler de transação do Supabase (porta 6543).
 * max: 1 porque cada instância serverless abre uma conexão só.
 */
export function criarDb(url: string) {
  return drizzle(postgres(url, { prepare: false, max: 1 }), { schema })
}

export type Banco = ReturnType<typeof criarDb>
