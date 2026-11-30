// Aplica um lote de operações em uma única transação (UT-40, UT-45). Qualquer falha desfaz o lote inteiro.
import { sql, type SQL } from 'drizzle-orm'
import { CHAVES, type Operacao } from '../../src/lib/modelo.ts'
import type { Banco } from './cliente.ts'

// Tabelas e colunas já foram validadas contra o modelo (server/db/validar.ts). Os valores vão como parâmetros.
const id = (nome: string): SQL => sql`${sql.identifier(nome)}`
const lista = (partes: SQL[]) => sql.join(partes, sql`, `)

export async function aplicarLote(db: Banco, ops: Operacao[]) {
  await db.transaction(async (tx) => {
    for (const op of ops) {
      if (op.tipo === 'upsert') {
        const linha: Record<string, unknown> = op.linha
        const colunas = Object.keys(linha)
        const chaves: readonly string[] = CHAVES[op.tabela]
        const demais = colunas.filter((c) => !chaves.includes(c))
        const conflito = demais.length
          ? sql`do update set ${lista(demais.map((c) => sql`${id(c)} = excluded.${id(c)}`))}`
          : sql`do nothing`
        await tx.execute(sql`insert into ${id(op.tabela)} (${lista(colunas.map(id))}) values (${lista(colunas.map((c) => sql`${linha[c]}`))}) on conflict (${lista(chaves.map(id))}) ${conflito}`)
      } else {
        // Exclusão sem filtro apagaria a tabela inteira. Quem chama já recusa; aqui é a última barreira.
        const filtro: Record<string, unknown> = op.filtro
        const condicoes = Object.entries(filtro).map(([c, v]) => sql`${id(c)} = ${v}`)
        if (!condicoes.length) throw new Error('exclusão sem filtro')
        await tx.execute(sql`delete from ${id(op.tabela)} where ${sql.join(condicoes, sql` and `)}`)
      }
    }
  })
}
