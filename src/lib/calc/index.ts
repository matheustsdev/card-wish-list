// Regras de negócio puras (Tarefa 02). Sem rede, React ou banco. Valores em centavos inteiros (RNF-05).
import { lerValor } from '../formato.ts'
import type { Dados, Item, Lista, Oferta, Referencia } from '../modelo.ts'

export type Filtro = 'todas' | 'faltam' | 'completas'
export type Origem = 'faltam' | 'todas' | 'selecionadas'
export type Trecho = { itens: Item[]; total: number }
export type Origens = { faltam: Trecho; todas: Trecho; selecionadas?: Trecho }

const soma = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

/** A oferta mais barata da carta, de qualquer vendedor, ou null sem oferta. */
export const melhorOferta = (dados: Dados, cartaId: string): Oferta | null => {
  const ofertas = dados.ofertas.filter((o) => o.carta_id === cartaId)
  return ofertas.length ? ofertas.reduce((m, o) => (o.valor_centavos < m.valor_centavos ? o : m)) : null
}

/** Quantas faltam. Nunca negativa. */
export const falta = (i: Item) => Math.max(0, i.quantidade - i.obtidas)

export const filtrar = (itens: Item[], filtro: Filtro) =>
  itens.filter((i) => filtro === 'todas' || (filtro === 'faltam' ? falta(i) > 0 : falta(i) === 0))

export const contarFiltros = (itens: Item[]) => ({
  todas: itens.length,
  faltam: filtrar(itens, 'faltam').length,
  completas: filtrar(itens, 'completas').length,
})

/** Clicar no valor atual desfaz uma marca; o resultado fica entre 0 e a quantidade. */
export const marcarObtidas = (i: Item, valor: number) => {
  const alvo = valor === i.obtidas ? valor - 1 : valor
  return Math.min(i.quantidade, Math.max(0, alvo))
}

/** Reduzir abaixo das obtidas reduz as obtidas junto. Mínimo 1. */
export const alterarQuantidade = (i: Item, quantidade: number) => {
  const q = Math.max(1, quantidade)
  return { quantidade: q, obtidas: Math.min(i.obtidas, q) }
}

/** Carta repetida soma à quantidade. Não altera o array recebido. */
export const adicionarCarta = (itens: Item[], listaId: string, cartaId: string, quantidade: number): Item[] =>
  itens.some((i) => i.carta_id === cartaId)
    ? itens.map((i) => (i.carta_id === cartaId ? { ...i, quantidade: i.quantidade + quantidade } : i))
    : [...itens, { lista_id: listaId, carta_id: cartaId, quantidade, obtidas: 0 }]

const trecho = (itens: Item[]): Trecho => ({ itens, total: soma(itens.map((i) => i.quantidade)) })

/** As três origens de um deck. "selecionadas" só existe quando há seleção. */
export const origensDoDeck = (itens: Item[], sel?: Set<string>): Origens => ({
  faltam: trecho(itens.filter((i) => falta(i) > 0).map((i) => ({ ...i, quantidade: falta(i), obtidas: 0 }))),
  todas: trecho(itens.map((i) => ({ ...i, obtidas: 0 }))),
  ...(sel && {
    selecionadas: trecho(
      itens.filter((i) => sel.has(i.carta_id)).map((i) => ({ ...i, quantidade: falta(i) || i.quantidade, obtidas: 0 })),
    ),
  }),
})

/** Com seleção, a origem padrão é a seleção. Com algo faltando, é "faltam". Senão, "todas". */
export const origemPadrao = (o: Origens): Origem => (o.selecionadas ? 'selecionadas' : o.faltam.total > 0 ? 'faltam' : 'todas')

/** Lista nova a partir de um deck: guarda a origem e copia os itens com obtidas zeradas. */
export const criarListaDoDeck = (p: { deckId: string; listaId: string; nome: string; itens: Item[] }): { lista: Lista; itens: Item[] } => ({
  lista: { lista_id: p.listaId, nome: p.nome, tipo: 'want', origem_lista_id: p.deckId },
  itens: p.itens.map((i) => ({ lista_id: p.listaId, carta_id: i.carta_id, quantidade: i.quantidade, obtidas: 0 })),
})

const mesmaOferta = (a: Oferta, b: Oferta) => a.vendedor_id === b.vendedor_id && a.carta_id === b.carta_id

/** Mesmo vendedor e mesma carta substitui a oferta anterior. */
export const registrarOferta = (ofertas: Oferta[], nova: Oferta): Oferta[] =>
  ofertas.some((o) => mesmaOferta(o, nova)) ? ofertas.map((o) => (mesmaOferta(o, nova) ? nova : o)) : [...ofertas, nova]

/**
 * Grava a referência. Campo vazio remove. Texto inválido não muda nada.
 * A data só muda quando o valor muda (RF-15).
 */
export const definirReferencia = (refs: Referencia[], cartaId: string, texto: string, agora: Date): Referencia[] => {
  if (texto.trim() === '') return refs.filter((r) => r.carta_id !== cartaId)
  const valor = lerValor(texto)
  if (valor === null) return refs
  const atual = refs.find((r) => r.carta_id === cartaId)
  if (atual?.valor_centavos === valor) return refs
  const nova = { carta_id: cartaId, valor_centavos: valor, alterado_em: agora.toISOString() }
  return atual ? refs.map((r) => (r.carta_id === cartaId ? nova : r)) : [...refs, nova]
}

/** Diferença contra a referência. Sem referência ou com referência 0, o percentual é nulo. */
export const diferenca = (valor: number, referencia: number | null) => {
  if (referencia === null) return { valor: null, percentual: null }
  const dif = valor - referencia
  return { valor: dif, percentual: referencia === 0 ? null : Math.round((dif / referencia) * 1000) / 10 }
}

/**
 * Resumo de uma lista. Em deck, só o que falta conta como pendente (custo, sem oferta, sem referência).
 * Qualquer tipo que não seja "deck" se comporta como lista.
 */
export const resumo = (dados: Dados, listaId: string) => {
  const deck = dados.listas.find((l) => l.lista_id === listaId)?.tipo === 'deck'
  const itens = dados.itens.filter((i) => i.lista_id === listaId)
  const total = soma(itens.map((i) => i.quantidade))
  const obtidas = soma(itens.map((i) => Math.min(i.obtidas, i.quantidade)))
  const pendentes = deck ? itens.filter((i) => falta(i) > 0) : itens
  const qtdPendente = (i: Item) => (deck ? falta(i) : i.quantidade)
  const refDe = (cartaId: string) => dados.referencias.find((r) => r.carta_id === cartaId)?.valor_centavos
  const temOferta = (cartaId: string) => dados.ofertas.some((o) => o.carta_id === cartaId)
  return {
    total,
    obtidas,
    faltam: total - obtidas,
    progresso: total ? obtidas / total : 0,
    semOferta: pendentes.filter((i) => !temOferta(i.carta_id)).length,
    custoPelaReferencia: soma(pendentes.map((i) => qtdPendente(i) * (refDe(i.carta_id) ?? 0))),
    semReferencia: pendentes.filter((i) => refDe(i.carta_id) === undefined).length,
  }
}

/**
 * Compara vendedores para um pacote.
 * "contraReferencia" compara só as cartas que o vendedor tem e inclui o frete dos dois lados (D7).
 * Carta sem referência sai dos dois lados da conta.
 */
export const compararPacote = (dados: Dados, pacoteId: string) => {
  const itens = dados.pacote_itens.filter((i) => i.pacote_id === pacoteId)
  const pacote = dados.pacotes.find((p) => p.pacote_id === pacoteId)
  const necessario = soma(itens.map((i) => i.quantidade))
  const refDe = (cartaId: string) => dados.referencias.find((r) => r.carta_id === cartaId)?.valor_centavos
  const refSubtotal = soma(itens.map((i) => i.quantidade * (refDe(i.carta_id) ?? 0)))
  const refFrete = pacote?.frete_referencia_centavos ?? 0
  const referencia = {
    subtotal: refSubtotal,
    frete: refFrete,
    total: refSubtotal + refFrete,
    semReferencia: itens.filter((i) => refDe(i.carta_id) === undefined).length,
  }

  const vendedores = dados.vendedores.map((v) => {
    // O frete do pacote tem precedência sobre o padrão, mesmo quando é 0.
    const frete = dados.pacote_fretes.find((f) => f.pacote_id === pacoteId && f.vendedor_id === v.vendedor_id)?.frete_centavos
      ?? v.frete_padrao_centavos ?? 0
    let subtotal = 0
    let cobertas = 0
    let subComRef = 0
    let refComOferta = 0
    for (const i of itens) {
      const oferta = dados.ofertas.find((o) => o.vendedor_id === v.vendedor_id && o.carta_id === i.carta_id)
      if (!oferta) continue
      const pegas = Math.min(oferta.quantidade, i.quantidade)
      subtotal += pegas * oferta.valor_centavos
      cobertas += pegas
      const ref = refDe(i.carta_id)
      if (ref !== undefined) {
        subComRef += pegas * oferta.valor_centavos
        refComOferta += pegas * ref
      }
    }
    return {
      vendedor_id: v.vendedor_id,
      subtotal,
      frete,
      total: subtotal + frete,
      cobertas,
      completo: necessario > 0 && cobertas === necessario,
      contraReferencia: subComRef + frete - (refComOferta + refFrete),
    }
  })

  const completos = vendedores.filter((v) => v.completo)
  const maisBarato = completos.length ? completos.reduce((m, v) => (v.total < m.total ? v : m)).vendedor_id : null
  return { necessario, referencia, vendedores, maisBarato }
}

/**
 * O que falta comprar, por carta: em deck, o que falta; em lista, a quantidade toda.
 * Cada carta sai com a menor oferta (ou null, sem oferta). Ordenado pelo nome.
 */
export const ondeComprar = (dados: Dados) => {
  const faltam = new Map<string, number>()
  for (const i of dados.itens) {
    const deck = dados.listas.find((l) => l.lista_id === i.lista_id)?.tipo === 'deck'
    const qtd = deck ? falta(i) : i.quantidade
    if (qtd > 0) faltam.set(i.carta_id, (faltam.get(i.carta_id) ?? 0) + qtd)
  }
  return [...faltam]
    .flatMap(([cartaId, qtd]) => {
      const carta = dados.cartas.find((c) => c.carta_id === cartaId)
      return carta ? [{ carta, faltam: qtd, melhor: melhorOferta(dados, cartaId) }] : []
    })
    .sort((a, b) => a.carta.nome.localeCompare(b.carta.nome, 'pt-BR'))
}

/** Carta do catálogo pelo id. Um item sem carta não deveria existir (chave estrangeira), mas a tela não quebra se faltar. */
export const cartaDe = (dados: Dados, cartaId: string) => dados.cartas.find((c) => c.carta_id === cartaId)

/** Estado visual da carta: nenhuma obtida, parcial, completa. Lista (não deck) não tem estado. */
export const estadoDaCarta = (i: Item, deck: boolean) => {
  if (!deck) return 'want'
  if (i.obtidas === 0) return 'nenhuma'
  return i.obtidas < i.quantidade ? 'parcial' : 'completa'
}
