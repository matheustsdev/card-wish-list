// Contrato de dados compartilhado por navegador, servidor e testes.
// Nomes de tabelas e colunas iguais aos de docs/modelo-planilha.xlsx. Valores em centavos inteiros (RNF-05).

export type Carta = {
  carta_id: string
  nome: string
  versao: string
  colecao: string
  numero: string
  custo: number | null
  tinta: string
  imagem_url: string
}

/** `tipo === 'deck'` é deck; qualquer outro valor (`want`, `troca`...) se comporta como lista. */
export type Lista = { lista_id: string; nome: string; tipo: string; origem_lista_id: string | null }
export type Item = { lista_id: string; carta_id: string; quantidade: number; obtidas: number }
export type Vendedor = { vendedor_id: string; nome: string; frete_padrao_centavos: number | null }
/** `quantidade` é a quantidade disponível no vendedor (D2). */
export type Oferta = { vendedor_id: string; carta_id: string; valor_centavos: number; quantidade: number }
/** `alterado_em` em ISO 8601 com fuso. */
export type Referencia = { carta_id: string; valor_centavos: number; alterado_em: string }
export type Pacote = { pacote_id: string; nome: string; frete_referencia_centavos: number | null }
export type PacoteItem = { pacote_id: string; carta_id: string; quantidade: number }
export type PacoteFrete = { pacote_id: string; vendedor_id: string; frete_centavos: number }

export type Dados = {
  cartas: Carta[]
  listas: Lista[]
  itens: Item[]
  vendedores: Vendedor[]
  ofertas: Oferta[]
  referencias: Referencia[]
  pacotes: Pacote[]
  pacote_itens: PacoteItem[]
  pacote_fretes: PacoteFrete[]
}

export type Tabela = keyof Dados
export type Linha<T extends Tabela> = Dados[T][number]

export const TABELAS = [
  'cartas', 'listas', 'itens', 'vendedores', 'ofertas', 'referencias', 'pacotes', 'pacote_itens', 'pacote_fretes',
] as const satisfies readonly Tabela[]

/** Colunas que formam a chave de cada tabela. */
export const CHAVES = {
  cartas: ['carta_id'],
  listas: ['lista_id'],
  itens: ['lista_id', 'carta_id'],
  vendedores: ['vendedor_id'],
  ofertas: ['vendedor_id', 'carta_id'],
  referencias: ['carta_id'],
  pacotes: ['pacote_id'],
  pacote_itens: ['pacote_id', 'carta_id'],
  pacote_fretes: ['pacote_id', 'vendedor_id'],
} as const satisfies { [T in Tabela]: readonly (keyof Linha<T>)[] }

/** Operação de gravação. Um lote (`Operacao[]`) é aplicado em uma única transação. */
export type Operacao =
  | { [T in Tabela]: { tipo: 'upsert'; tabela: T; linha: Linha<T> } }[Tabela]
  | { [T in Tabela]: { tipo: 'excluir'; tabela: T; filtro: Partial<Linha<T>> } }[Tabela]
