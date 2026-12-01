// Lê as 9 tabelas e devolve o modelo de src/lib/modelo.ts (UT-31).
import type { Dados } from '../../src/lib/modelo.ts'
import type { Banco } from './cliente.ts'
import * as t from './schema.ts'

// A tela mostra as linhas na ordem de criação; sem ORDER BY, um UPDATE pode mudar essa ordem depois de recarregar.
// `seq` serve só para ordenar e não vai para o navegador.
const semSeq = <T extends { seq: number }>(linhas: T[]): Omit<T, 'seq'>[] => linhas.map(({ seq, ...r }) => r)

export async function lerDados(db: Banco): Promise<Dados> {
  const [cartas, listas, itens, vendedores, ofertas, referencias, pacotes, pacote_itens, pacote_fretes] = await Promise.all([
    db.select().from(t.cartas),
    db.select().from(t.listas).orderBy(t.listas.seq),
    db.select().from(t.itens).orderBy(t.itens.seq),
    db.select().from(t.vendedores).orderBy(t.vendedores.seq),
    db.select().from(t.ofertas).orderBy(t.ofertas.seq),
    db.select().from(t.referencias),
    db.select().from(t.pacotes).orderBy(t.pacotes.seq),
    db.select().from(t.pacote_itens).orderBy(t.pacote_itens.seq),
    db.select().from(t.pacote_fretes),
  ])
  return {
    cartas,
    listas: semSeq(listas),
    itens: semSeq(itens),
    vendedores: semSeq(vendedores),
    ofertas: semSeq(ofertas),
    // O banco guarda instantes em UTC; o modelo guarda ISO 8601 com fuso.
    referencias: referencias.map((r) => ({ ...r, alterado_em: r.alterado_em.toISOString() })),
    pacotes: semSeq(pacotes),
    pacote_itens: semSeq(pacote_itens),
    pacote_fretes,
  }
}
