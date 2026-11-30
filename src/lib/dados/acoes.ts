// Ações de deck e lista: cada uma muda a tela na hora e manda o lote para a fila (RNF-08).
// `aplicar` e `reverter` são funções puras sobre o modelo, para o desfazer e o "Tentar de novo" funcionarem.
import { alterarQuantidade, criarListaDoDeck, definirReferencia as gravarReferencia, marcarObtidas, registrarOferta } from '../calc/index.ts'
import type { Carta, Item, Lista, Oferta, Operacao, Pacote, PacoteFrete, PacoteItem, Referencia, Vendedor } from '../modelo.ts'
import { useDados } from './contextoValor.ts'
import { opsImportacao } from './operacoes.ts'

/** Troca a linha que bate com `igual` (ou remove, se `nova` é null; ou acrescenta, se não existe). */
const trocar = <T>(linhas: T[], igual: (x: T) => boolean, nova: T | null): T[] => {
  if (nova === null) return linhas.filter((x) => !igual(x))
  return linhas.some(igual) ? linhas.map((x) => (igual(x) ? nova : x)) : [...linhas, nova]
}

export function useAcoes() {
  const { estado, alterar } = useDados()
  const dados = estado.status === 'pronto' ? estado.dados : null

  /** Grava (ou apaga, com `depois` null) uma linha de itens. */
  const mudarItem = (listaId: string, cartaId: string, depois: Item | null) => {
    if (!dados) return
    const mesma = (i: Item) => i.lista_id === listaId && i.carta_id === cartaId
    const antes = dados.itens.find(mesma) ?? null
    const ops: Operacao[] = depois
      ? [{ tipo: 'upsert', tabela: 'itens', linha: depois }]
      : [{ tipo: 'excluir', tabela: 'itens', filtro: { lista_id: listaId, carta_id: cartaId } }]
    alterar((d) => ({ ...d, itens: trocar(d.itens, mesma, depois) }), ops, (d) => ({ ...d, itens: trocar(d.itens, mesma, antes) }))
  }

  const itemDe = (listaId: string, cartaId: string) => dados?.itens.find((i) => i.lista_id === listaId && i.carta_id === cartaId)

  return {
    marcarObtidas(listaId: string, cartaId: string, valor: number) {
      const atual = itemDe(listaId, cartaId)
      if (atual) mudarItem(listaId, cartaId, { ...atual, obtidas: marcarObtidas(atual, valor) })
    },
    alterarQuantidade(listaId: string, cartaId: string, quantidade: number) {
      const atual = itemDe(listaId, cartaId)
      if (atual) mudarItem(listaId, cartaId, { ...atual, ...alterarQuantidade(atual, quantidade) })
    },
    removerCarta(listaId: string, cartaId: string) {
      mudarItem(listaId, cartaId, null)
    },
    /** Soma 1 à carta na lista ou no pacote (RF-06). A carta entra no catálogo antes, para a chave estrangeira existir. */
    adicionarCarta(destino: { tipo: 'lista' | 'pacote'; id: string }, carta: Carta) {
      if (!dados) return
      const mesmaCarta = (x: { carta_id: string }) => x.carta_id === carta.carta_id
      const cartas = (d: typeof dados) => trocar(d.cartas, mesmaCarta, carta)
      if (destino.tipo === 'lista') {
        const mesma = (i: Item) => i.lista_id === destino.id && mesmaCarta(i)
        const antes = dados.itens.find(mesma) ?? null
        const novo: Item = { lista_id: destino.id, carta_id: carta.carta_id, quantidade: (antes?.quantidade ?? 0) + 1, obtidas: antes?.obtidas ?? 0 }
        alterar(
          (d) => ({ ...d, cartas: cartas(d), itens: trocar(d.itens, mesma, novo) }),
          [{ tipo: 'upsert', tabela: 'cartas', linha: carta }, { tipo: 'upsert', tabela: 'itens', linha: novo }],
          (d) => ({ ...d, itens: trocar(d.itens, mesma, antes) }),
        )
        return
      }
      const mesmo = (i: PacoteItem) => i.pacote_id === destino.id && mesmaCarta(i)
      const antes = dados.pacote_itens.find(mesmo) ?? null
      const novo: PacoteItem = { pacote_id: destino.id, carta_id: carta.carta_id, quantidade: (antes?.quantidade ?? 0) + 1 }
      alterar(
        (d) => ({ ...d, cartas: cartas(d), pacote_itens: trocar(d.pacote_itens, mesmo, novo) }),
        [{ tipo: 'upsert', tabela: 'cartas', linha: carta }, { tipo: 'upsert', tabela: 'pacote_itens', linha: novo }],
        (d) => ({ ...d, pacote_itens: trocar(d.pacote_itens, mesmo, antes) }),
      )
    },
    /** Importação revisada: uma lista (nova ou existente) e um único lote (RF-07, RF-08, E2E-10). */
    importar(lista: Lista, nova: boolean, linhas: { carta: Carta; quantidade: number }[]) {
      if (!dados) return
      const ops = opsImportacao(dados, { nova: lista, existente: !nova }, linhas)
      const tocados = ops.flatMap((o): Item[] => (o.tipo === 'upsert' && o.tabela === 'itens' ? [o.linha] : []))
      const mesmoItem = (i: Item) => (x: Item) => x.lista_id === i.lista_id && x.carta_id === i.carta_id
      const cartas = [...new Map(linhas.map((l) => [l.carta.carta_id, l.carta])).values()]
      alterar(
        (d) => ({
          ...d,
          listas: nova ? [...d.listas, lista] : d.listas,
          cartas: cartas.reduce((acc, c) => trocar(acc, (x) => x.carta_id === c.carta_id, c), d.cartas),
          itens: tocados.reduce((acc, i) => trocar(acc, mesmoItem(i), i), d.itens),
        }),
        ops,
        (d) => ({
          ...d,
          listas: nova ? d.listas.filter((l) => l.lista_id !== lista.lista_id) : d.listas,
          itens: tocados.reduce((acc, i) => trocar(acc, mesmoItem(i), dados.itens.find(mesmoItem(i)) ?? null), d.itens),
        }),
      )
    },
    /** Devolve o id da lista criada. Lista nova nunca tem deck de origem. */
    criarLista(nome: string, tipo: string) {
      const lista: Lista = { lista_id: crypto.randomUUID(), nome: nome.trim(), tipo, origem_lista_id: null }
      alterar(
        (d) => ({ ...d, listas: [...d.listas, lista] }),
        [{ tipo: 'upsert', tabela: 'listas', linha: lista }],
        (d) => ({ ...d, listas: d.listas.filter((l) => l.lista_id !== lista.lista_id) }),
      )
      return lista.lista_id
    },
    /** Lista independente a partir de um deck (RF-20 a RF-22). Devolve o id da lista criada. */
    criarListaDoDeck(deckId: string, nome: string, itens: Item[]) {
      const { lista, itens: novos } = criarListaDoDeck({ deckId, listaId: crypto.randomUUID(), nome: nome.trim(), itens })
      const daLista = (x: { lista_id: string }) => x.lista_id === lista.lista_id
      alterar(
        (d) => ({ ...d, listas: [...d.listas, lista], itens: [...d.itens, ...novos] }),
        [{ tipo: 'upsert', tabela: 'listas', linha: lista }, ...novos.map((linha): Operacao => ({ tipo: 'upsert', tabela: 'itens', linha }))],
        (d) => ({ ...d, listas: d.listas.filter((l) => !daLista(l)), itens: d.itens.filter((i) => !daLista(i)) }),
      )
      return lista.lista_id
    },
    renomearLista(lista: Lista, nome: string) {
      const nova = { ...lista, nome: nome.trim() }
      const igual = (l: Lista) => l.lista_id === lista.lista_id
      alterar(
        (d) => ({ ...d, listas: trocar(d.listas, igual, nova) }),
        [{ tipo: 'upsert', tabela: 'listas', linha: nova }],
        (d) => ({ ...d, listas: trocar(d.listas, igual, lista) }),
      )
    },
    /** Cria (atual null) ou edita um vendedor (RF-12). Frete null quando o campo está vazio. */
    salvarVendedor(atual: Vendedor | null, nome: string, frete: number | null) {
      const nova: Vendedor = { vendedor_id: atual?.vendedor_id ?? crypto.randomUUID(), nome: nome.trim(), frete_padrao_centavos: frete }
      const igual = (v: Vendedor) => v.vendedor_id === nova.vendedor_id
      alterar(
        (d) => ({ ...d, vendedores: trocar(d.vendedores, igual, nova) }),
        [{ tipo: 'upsert', tabela: 'vendedores', linha: nova }],
        (d) => ({ ...d, vendedores: atual ? trocar(d.vendedores, igual, atual) : d.vendedores.filter((v) => !igual(v)) }),
      )
    },
    /** As ofertas e os fretes de pacote do vendedor somem junto: o banco faz a cascata, a tela faz o mesmo. */
    apagarVendedor(vendedor: Vendedor) {
      if (!dados) return
      const antes = { vendedores: dados.vendedores, ofertas: dados.ofertas, pacote_fretes: dados.pacote_fretes }
      const do_vendedor = (x: { vendedor_id: string }) => x.vendedor_id === vendedor.vendedor_id
      alterar(
        (d) => ({
          ...d,
          vendedores: d.vendedores.filter((v) => !do_vendedor(v)),
          ofertas: d.ofertas.filter((o) => !do_vendedor(o)),
          pacote_fretes: d.pacote_fretes.filter((f) => !do_vendedor(f)),
        }),
        [{ tipo: 'excluir', tabela: 'vendedores', filtro: { vendedor_id: vendedor.vendedor_id } }],
        (d) => ({ ...d, ...antes }),
      )
    },
    /** Mesmo vendedor e mesma carta substitui a oferta anterior (RF-13). */
    salvarOferta(cartaId: string, vendedorId: string, valor: number, disponivel: number) {
      if (!dados) return
      const nova: Oferta = { vendedor_id: vendedorId, carta_id: cartaId, valor_centavos: valor, quantidade: disponivel }
      const mesma = (o: Oferta) => o.vendedor_id === vendedorId && o.carta_id === cartaId
      const antes = dados.ofertas.find(mesma) ?? null
      alterar(
        (d) => ({ ...d, ofertas: registrarOferta(d.ofertas, nova) }),
        [{ tipo: 'upsert', tabela: 'ofertas', linha: nova }],
        (d) => ({ ...d, ofertas: antes ? registrarOferta(d.ofertas, antes) : d.ofertas.filter((o) => !mesma(o)) }),
      )
    },
    removerOferta(cartaId: string, vendedorId: string) {
      if (!dados) return
      const mesma = (o: Oferta) => o.vendedor_id === vendedorId && o.carta_id === cartaId
      const antes = dados.ofertas.find(mesma)
      if (!antes) return
      alterar(
        (d) => ({ ...d, ofertas: d.ofertas.filter((o) => !mesma(o)) }),
        [{ tipo: 'excluir', tabela: 'ofertas', filtro: { vendedor_id: vendedorId, carta_id: cartaId } }],
        (d) => ({ ...d, ofertas: [...d.ofertas, antes] }),
      )
    },
    /** Texto vazio apaga a referência; texto igual ao atual não grava nada; a data muda só com o valor (RF-15). */
    definirReferencia(cartaId: string, texto: string) {
      if (!dados) return
      const agora = new Date()
      const refs = gravarReferencia(dados.referencias, cartaId, texto, agora)
      if (refs === dados.referencias) return
      const igual = (r: Referencia) => r.carta_id === cartaId
      const antes = dados.referencias.find(igual) ?? null
      const nova = refs.find(igual) ?? null
      const ops: Operacao[] = nova
        ? [{ tipo: 'upsert', tabela: 'referencias', linha: nova }]
        : [{ tipo: 'excluir', tabela: 'referencias', filtro: { carta_id: cartaId } }]
      alterar(
        (d) => ({ ...d, referencias: gravarReferencia(d.referencias, cartaId, texto, agora) }),
        ops,
        (d) => ({ ...d, referencias: antes ? trocar(d.referencias, igual, antes) : d.referencias.filter((r) => !igual(r)) }),
      )
    },
    /** Devolve o id do pacote criado. Os itens já vêm prontos da origem escolhida (RF-17). */
    criarPacote(nome: string, itens: { carta_id: string; quantidade: number }[]) {
      const pacote: Pacote = { pacote_id: crypto.randomUUID(), nome: nome.trim(), frete_referencia_centavos: null }
      const novos: PacoteItem[] = itens.map((i) => ({ pacote_id: pacote.pacote_id, ...i }))
      const doPacote = (x: { pacote_id: string }) => x.pacote_id === pacote.pacote_id
      alterar(
        (d) => ({ ...d, pacotes: [...d.pacotes, pacote], pacote_itens: [...d.pacote_itens, ...novos] }),
        [{ tipo: 'upsert', tabela: 'pacotes', linha: pacote }, ...novos.map((linha): Operacao => ({ tipo: 'upsert', tabela: 'pacote_itens', linha }))],
        (d) => ({ ...d, pacotes: d.pacotes.filter((p) => !doPacote(p)), pacote_itens: d.pacote_itens.filter((i) => !doPacote(i)) }),
      )
      return pacote.pacote_id
    },
    /** Itens e fretes somem junto: o banco faz a cascata, a tela faz o mesmo. */
    apagarPacote(pacote: Pacote) {
      if (!dados) return
      const antes = { pacotes: dados.pacotes, pacote_itens: dados.pacote_itens, pacote_fretes: dados.pacote_fretes }
      const doPacote = (x: { pacote_id: string }) => x.pacote_id === pacote.pacote_id
      alterar(
        (d) => ({
          ...d,
          pacotes: d.pacotes.filter((p) => !doPacote(p)),
          pacote_itens: d.pacote_itens.filter((i) => !doPacote(i)),
          pacote_fretes: d.pacote_fretes.filter((f) => !doPacote(f)),
        }),
        [{ tipo: 'excluir', tabela: 'pacotes', filtro: { pacote_id: pacote.pacote_id } }],
        (d) => ({ ...d, ...antes }),
      )
    },
    /** Frete da referência (vendedorId null) ou de um vendedor no pacote (RF-18). Vazio: sem frete na referência, padrão no vendedor. */
    definirFrete(pacote: Pacote, vendedorId: string | null, centavos: number | null) {
      if (!dados) return
      if (vendedorId === null) {
        const nova = { ...pacote, frete_referencia_centavos: centavos }
        const igual = (p: Pacote) => p.pacote_id === pacote.pacote_id
        alterar(
          (d) => ({ ...d, pacotes: trocar(d.pacotes, igual, nova) }),
          [{ tipo: 'upsert', tabela: 'pacotes', linha: nova }],
          (d) => ({ ...d, pacotes: trocar(d.pacotes, igual, pacote) }),
        )
        return
      }
      const igual = (f: PacoteFrete) => f.pacote_id === pacote.pacote_id && f.vendedor_id === vendedorId
      const antes = dados.pacote_fretes.find(igual) ?? null
      const nova = centavos === null ? null : { pacote_id: pacote.pacote_id, vendedor_id: vendedorId, frete_centavos: centavos }
      alterar(
        (d) => ({ ...d, pacote_fretes: trocar(d.pacote_fretes, igual, nova) }),
        [nova
          ? { tipo: 'upsert', tabela: 'pacote_fretes', linha: nova }
          : { tipo: 'excluir', tabela: 'pacote_fretes', filtro: { pacote_id: pacote.pacote_id, vendedor_id: vendedorId } }],
        (d) => ({ ...d, pacote_fretes: trocar(d.pacote_fretes, igual, antes) }),
      )
    },
    /** A exclusão só manda a lista principal: o banco apaga os itens e zera as origens (cascatas). */
    apagarLista(lista: Lista) {
      if (!dados) return
      const antes = { listas: dados.listas, itens: dados.itens }
      alterar(
        (d) => ({
          ...d,
          listas: d.listas.filter((l) => l.lista_id !== lista.lista_id)
            .map((l) => (l.origem_lista_id === lista.lista_id ? { ...l, origem_lista_id: null } : l)),
          itens: d.itens.filter((i) => i.lista_id !== lista.lista_id),
        }),
        [{ tipo: 'excluir', tabela: 'listas', filtro: { lista_id: lista.lista_id } }],
        (d) => ({ ...d, listas: antes.listas, itens: antes.itens }),
      )
    },
  }
}
