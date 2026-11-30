// Lê as 9 tabelas e devolve o modelo de src/lib/modelo.ts (UT-31).
import type { Dados } from '../../src/lib/modelo.ts'
import type { Banco } from './cliente.ts'
import * as t from './schema.ts'

export async function lerDados(db: Banco): Promise<Dados> {
  const [cartas, listas, itens, vendedores, ofertas, referencias, pacotes, pacote_itens, pacote_fretes] = await Promise.all([
    db.select().from(t.cartas),
    db.select().from(t.listas),
    db.select().from(t.itens),
    db.select().from(t.vendedores),
    db.select().from(t.ofertas),
    db.select().from(t.referencias),
    // A primeira aba do Comparar é o primeiro pacote: sem ordem, um UPDATE move a linha e troca a aba padrão.
    // ponytail: ordem pela chave, não pela criação; coluna criado_em se a ordem das abas importar.
    db.select().from(t.pacotes).orderBy(t.pacotes.pacote_id),
    db.select().from(t.pacote_itens),
    db.select().from(t.pacote_fretes),
  ])
  return {
    cartas,
    listas,
    itens,
    vendedores,
    ofertas,
    // O banco guarda instantes em UTC; o modelo guarda ISO 8601 com fuso.
    referencias: referencias.map((r) => ({ ...r, alterado_em: r.alterado_em.toISOString() })),
    pacotes,
    pacote_itens,
    pacote_fretes,
  }
}
