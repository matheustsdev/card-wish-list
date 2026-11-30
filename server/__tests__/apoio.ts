// Banco de teste para os UT de servidor: PGlite em memória com as migrações de drizzle/ (as mesmas do Supabase).
// O seed entra por SQL puro, sem passar pelo código testado.
import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { seed } from '../../e2e/fixtures/seed.ts'
import { TABELAS, type Dados } from '../../src/lib/modelo.ts'
import * as schema from '../db/schema.ts'

export const URL_SECRETA = 'postgres://postgres.projeto:senha-muito-secreta@aws-0-sa-east-1.pooler.supabase.com:6543/postgres'

export async function criarBanco(dados: Dados = seed) {
  const cliente = new PGlite()
  const db = drizzle(cliente, { schema })
  await migrate(db, { migrationsFolder: 'drizzle' })
  await inserir(cliente, dados)
  return { db, cliente, fechar: () => cliente.close() }
}

export async function inserir(cliente: PGlite, dados: Partial<Dados>) {
  for (const tabela of TABELAS) {
    for (const linha of dados[tabela] ?? []) {
      const colunas = Object.keys(linha)
      const valores = Object.values(linha)
      const marcadores = colunas.map((_, n) => `$${n + 1}`).join(', ')
      await cliente.query(`insert into ${tabela} (${colunas.join(', ')}) values (${marcadores})`, valores)
    }
  }
}

export async function linhas(cliente: PGlite, sql: string, parametros: (string | number | null)[] = []) {
  return (await cliente.query<Record<string, string | number | null>>(sql, parametros)).rows
}

/** Um banco em que toda chamada falha com uma mensagem que cita a URL secreta (UT-44, UT-56). */
export function bancoQuebrado<T extends object>(db: T): T {
  return new Proxy(db, {
    get(alvo, prop) {
      const valor = Reflect.get(alvo, prop)
      if (typeof valor !== 'function') return valor
      return () => { throw new Error(`connection to ${URL_SECRETA} failed`) }
    },
  })
}
