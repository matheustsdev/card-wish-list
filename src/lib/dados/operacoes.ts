// Lotes de gravação montados no navegador (Tarefa 03). O servidor aplica cada lote em uma transação.
import { adicionarCarta } from '../calc/index.ts'
import type { Carta, Dados, Item, Lista, Operacao } from '../modelo.ts'

/** A carta vai antes do item, para a chave estrangeira existir. Cartas repetidas somam à quantidade. */
export const opsAdicionarCarta = (dados: Dados, listaId: string, carta: Carta, quantidade: number): Operacao[] => {
  const itens = adicionarCarta(dados.itens.filter((i) => i.lista_id === listaId), listaId, carta.carta_id, quantidade)
  const item = itens.find((i) => i.carta_id === carta.carta_id) as Item
  return [
    { tipo: 'upsert', tabela: 'cartas', linha: carta },
    { tipo: 'upsert', tabela: 'itens', linha: item },
  ]
}

// Só a linha principal. As cascatas (itens, ofertas, fretes) são do banco.
export const opsApagarLista = (listaId: string): Operacao[] => [{ tipo: 'excluir', tabela: 'listas', filtro: { lista_id: listaId } }]
export const opsApagarVendedor = (vendedorId: string): Operacao[] => [{ tipo: 'excluir', tabela: 'vendedores', filtro: { vendedor_id: vendedorId } }]
export const opsApagarPacote = (pacoteId: string): Operacao[] => [{ tipo: 'excluir', tabela: 'pacotes', filtro: { pacote_id: pacoteId } }]

/**
 * Um lote para importar linhas revisadas: a lista (só se for nova), as cartas e os itens tocados.
 * Soma à quantidade que a lista já tem, e só regrava os itens que a importação mexe.
 */
export const opsImportacao = (
  dados: Dados,
  { nova, existente = false }: { nova: Lista; existente?: boolean },
  linhas: { carta: Carta; quantidade: number }[],
): Operacao[] => {
  const base = dados.itens.filter((i) => i.lista_id === nova.lista_id)
  const itens = linhas.reduce<Item[]>((acc, l) => adicionarCarta(acc, nova.lista_id, l.carta.carta_id, l.quantidade), base)
  const tocados = itens.filter((i) => linhas.some((l) => l.carta.carta_id === i.carta_id))
  const cartas = [...new Map(linhas.map((l) => [l.carta.carta_id, l.carta])).values()]
  return [
    ...(existente ? [] : [{ tipo: 'upsert', tabela: 'listas', linha: nova } as Operacao]),
    ...cartas.map((linha): Operacao => ({ tipo: 'upsert', tabela: 'cartas', linha })),
    ...tocados.map((linha): Operacao => ({ tipo: 'upsert', tabela: 'itens', linha })),
  ]
}
