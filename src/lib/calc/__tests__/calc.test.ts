// Regras de negócio (Tarefa 02). Funções puras sobre o modelo de src/lib/modelo.ts.
// Os valores esperados vêm da tabela "Valores de conferência do seed" de docs/test-plan.md, calculada à mão.
import { describe, expect, it } from 'vitest'
import { ids, seed } from '../../../../e2e/fixtures/seed.ts'
import type { Dados, Item } from '../../modelo.ts'
import {
  adicionarCarta, alterarQuantidade, compararPacote, contarFiltros, criarListaDoDeck, definirReferencia,
  diferenca, dividirPacote, falta, filtrar, marcarObtidas, origemPadrao, origensDoDeck, registrarOferta, resumo,
} from '../index.ts'

const copia = (): Dados => structuredClone(seed)
const itensDe = (d: Dados, listaId: string) => d.itens.filter((i) => i.lista_id === listaId)
const item = (quantidade: number, obtidas: number): Item => ({ lista_id: 'x', carta_id: 'c', quantidade, obtidas })
const vendedor = (d: Dados, pacoteId: string, vendedorId: string) => {
  const linha = compararPacote(d, pacoteId).vendedores.find((v) => v.vendedor_id === vendedorId)
  if (!linha) throw new Error(`vendedor ${vendedorId} ausente da comparação`)
  return linha
}

// UT-01
describe('UT-01 Falta de uma carta', () => {
  it('é a quantidade menos as obtidas', () => {
    expect(falta(item(4, 1))).toBe(3)
  })
  it('nunca é negativa quando há mais obtidas que a quantidade', () => {
    expect(falta(item(2, 5))).toBe(0)
  })
})

// UT-02
describe('UT-02 Resumo do deck', () => {
  it('soma as linhas do deck do seed: 24 cartas, 13 obtidas, 11 faltam', () => {
    const r = resumo(seed, 'rubi')
    expect([r.total, r.obtidas, r.faltam]).toEqual([24, 13, 11])
  })
  it('conta obtidas acima da quantidade só até a quantidade', () => {
    const d = copia()
    d.itens = d.itens.map((i) => (i.lista_id === 'rubi' && i.carta_id === ids.mickey ? { ...i, obtidas: 5 } : i))
    expect(resumo(d, 'rubi').obtidas).toBe(13)
  })
  it('deck vazio dá zeros, sem divisão por zero no progresso', () => {
    const d = copia()
    d.itens = d.itens.filter((i) => i.lista_id !== 'rubi')
    const r = resumo(d, 'rubi')
    expect([r.total, r.obtidas, r.faltam, r.progresso]).toEqual([0, 0, 0, 0])
  })
})

// UT-03
describe('UT-03 Resumo da lista', () => {
  it('traz o total de cartas e quantas estão sem oferta', () => {
    const d = copia()
    d.ofertas = d.ofertas.filter((o) => o.carta_id !== ids.elsa)
    const r = resumo(d, 'lendarias')
    expect([r.total, r.semOferta]).toEqual([4, 1])
  })
  it('um tipo desconhecido se comporta como lista', () => {
    const d = copia()
    d.listas = d.listas.map((l) => (l.lista_id === 'lendarias' ? { ...l, tipo: 'troca' } : l))
    expect(resumo(d, 'lendarias')).toEqual(resumo(seed, 'lendarias'))
  })
})

// UT-04
describe('UT-04 Custo pela referência', () => {
  it('conta só o que falta no deck: R$ 1.202,00 no seed', () => {
    expect(resumo(seed, 'rubi').custoPelaReferencia).toBe(120200)
  })
  it('deixa de fora cartas sem referência e informa quantas', () => {
    const d = copia()
    d.referencias = d.referencias.filter((r) => r.carta_id !== ids.elsa)
    const r = resumo(d, 'rubi')
    expect([r.custoPelaReferencia, r.semReferencia]).toEqual([92200, 1])
  })
})

// UT-05
describe('UT-05 Filtros do deck', () => {
  const rubi = itensDe(seed, 'rubi')
  it('conta todas, faltam e completas', () => {
    expect(contarFiltros(rubi)).toEqual({ todas: 9, faltam: 7, completas: 2 })
  })
  it('"faltam" devolve só as incompletas', () => {
    expect(filtrar(rubi, 'faltam').every((i) => i.obtidas < i.quantidade)).toBe(true)
  })
  it('"completas" devolve Mickey Mouse e Fan the Flames', () => {
    expect(filtrar(rubi, 'completas').map((i) => i.carta_id).sort()).toEqual([ids.fan, ids.mickey].sort())
  })
  it('"todas" devolve as 9 linhas', () => {
    expect(filtrar(rubi, 'todas')).toHaveLength(9)
  })
})

// UT-06
describe('UT-06 Marcar obtidas', () => {
  it('escolher um valor maior marca até ele', () => {
    expect(marcarObtidas(item(4, 2), 3)).toBe(3)
  })
  it('escolher o valor atual reduz em um', () => {
    expect(marcarObtidas(item(4, 2), 2)).toBe(1)
  })
  it('valor acima da quantidade é limitado à quantidade', () => {
    expect(marcarObtidas(item(4, 2), 9)).toBe(4)
  })
  it('valor negativo é limitado a zero', () => {
    expect(marcarObtidas(item(4, 2), -1)).toBe(0)
  })
})

// UT-07
describe('UT-07 Alterar quantidade', () => {
  it('reduzir abaixo das obtidas reduz também as obtidas', () => {
    expect(alterarQuantidade(item(4, 3), 2)).toEqual({ quantidade: 2, obtidas: 2 })
  })
  it('a quantidade mínima é 1', () => {
    expect(alterarQuantidade(item(4, 3), 0)).toEqual({ quantidade: 1, obtidas: 1 })
  })
})

// UT-08
describe('UT-08 Adicionar carta já presente', () => {
  it('soma à quantidade sem criar outra linha', () => {
    const depois = adicionarCarta(itensDe(seed, 'rubi'), 'rubi', ids.maui, 1)
    expect([depois.length, depois.find((i) => i.carta_id === ids.maui)?.quantidade]).toEqual([9, 4])
  })
  it('carta nova entra com obtidas 0', () => {
    const depois = adicionarCarta(itensDe(seed, 'rubi'), 'rubi', ids.robin, 2)
    expect(depois.find((i) => i.carta_id === ids.robin)).toEqual({ lista_id: 'rubi', carta_id: ids.robin, quantidade: 2, obtidas: 0 })
  })
  it('não altera a lista recebida', () => {
    const antes = itensDe(seed, 'rubi')
    const copiaAntes = structuredClone(antes)
    adicionarCarta(antes, 'rubi', ids.maui, 1)
    expect(antes).toEqual(copiaAntes)
  })
})

// UT-09
describe('UT-09 Origem "só as que faltam"', () => {
  it('traz as 7 cartas incompletas com a quantidade que falta, 11 no total', () => {
    const o = origensDoDeck(itensDe(seed, 'rubi')).faltam
    expect([o.itens.length, o.total]).toEqual([7, 11])
  })
  it('Maui entra com 2, que é o que falta', () => {
    const o = origensDoDeck(itensDe(seed, 'rubi')).faltam
    expect(o.itens.find((i) => i.carta_id === ids.maui)?.quantidade).toBe(2)
  })
})

// UT-10
describe('UT-10 Origem "todas"', () => {
  it('traz a quantidade do deck: 24 cartas', () => {
    expect(origensDoDeck(itensDe(seed, 'rubi')).todas.total).toBe(24)
  })
  it('com algo faltando, a origem padrão é "faltam"', () => {
    expect(origemPadrao(origensDoDeck(itensDe(seed, 'rubi')))).toBe('faltam')
  })
  it('sem nada faltando, "faltam" fica vazia e a origem padrão é "todas"', () => {
    const o = origensDoDeck(itensDe(seed, 'sabado'))
    expect([o.faltam.total, origemPadrao(o)]).toEqual([0, 'todas'])
  })
})

// UT-11
describe('UT-11 Origem "selecionadas"', () => {
  const o = origensDoDeck(itensDe(seed, 'rubi'), new Set([ids.maui, ids.mickey]))
  it('carta incompleta entra com a quantidade que falta', () => {
    expect(o.selecionadas?.itens.find((i) => i.carta_id === ids.maui)?.quantidade).toBe(2)
  })
  it('carta completa entra com a quantidade do deck', () => {
    expect(o.selecionadas?.itens.find((i) => i.carta_id === ids.mickey)?.quantidade).toBe(2)
  })
  it('com seleção, a origem padrão é "selecionadas"', () => {
    expect(origemPadrao(o)).toBe('selecionadas')
  })
})

// UT-12
describe('UT-12 Lista criada a partir do deck', () => {
  it('guarda o deck de origem e é do tipo lista', () => {
    const { lista } = criarListaDoDeck({ deckId: 'rubi', listaId: 'nova', nome: 'Faltam: Rubi e Ametista', itens: origensDoDeck(itensDe(seed, 'rubi')).faltam.itens })
    expect(lista).toEqual({ lista_id: 'nova', nome: 'Faltam: Rubi e Ametista', tipo: 'want', origem_lista_id: 'rubi' })
  })
  it('os itens são cópias: mudar a origem depois não altera a lista', () => {
    const origem = origensDoDeck(itensDe(seed, 'rubi')).faltam.itens
    const { itens } = criarListaDoDeck({ deckId: 'rubi', listaId: 'nova', nome: 'x', itens: origem })
    const antes = structuredClone(itens)
    origem.forEach((i) => { i.quantidade = 99 })
    expect(itens).toEqual(antes)
  })
  it('os itens da lista começam com obtidas 0', () => {
    const { itens } = criarListaDoDeck({ deckId: 'rubi', listaId: 'nova', nome: 'x', itens: origensDoDeck(itensDe(seed, 'rubi')).todas.itens })
    expect(itens.every((i) => i.lista_id === 'nova' && i.obtidas === 0)).toBe(true)
  })
})

// UT-13
describe('UT-13 Ofertas', () => {
  it('a mesma carta aceita ofertas de vários vendedores', () => {
    expect(seed.ofertas.filter((o) => o.carta_id === ids.maui)).toHaveLength(3)
  })
  it('nova oferta do mesmo vendedor para a mesma carta substitui a anterior', () => {
    const depois = registrarOferta(seed.ofertas, { vendedor_id: 'bazar', carta_id: ids.maui, valor_centavos: 2900, quantidade: 1 })
    const doBazar = depois.filter((o) => o.vendedor_id === 'bazar' && o.carta_id === ids.maui)
    expect([depois.length, doBazar]).toEqual([seed.ofertas.length, [{ vendedor_id: 'bazar', carta_id: ids.maui, valor_centavos: 2900, quantidade: 1 }]])
  })
  it('oferta de outro vendedor é acrescentada', () => {
    const depois = registrarOferta(seed.ofertas, { vendedor_id: 'grupo', carta_id: ids.elsa, valor_centavos: 25000, quantidade: 1 })
    expect(depois).toHaveLength(seed.ofertas.length + 1)
  })
})

// UT-14
describe('UT-14 Valor de referência e data', () => {
  const agora = new Date('2026-11-05T15:30:00-03:00')
  const daMaui = (refs: Dados['referencias']) => refs.find((r) => r.carta_id === ids.maui)
  it('valor novo grava o valor e a data atual', () => {
    expect(daMaui(definirReferencia(seed.referencias, ids.maui, '40,00', agora))).toEqual({ carta_id: ids.maui, valor_centavos: 4000, alterado_em: agora.toISOString() })
  })
  it('valor igual mantém a data anterior', () => {
    expect(daMaui(definirReferencia(seed.referencias, ids.maui, '35,00', agora))?.alterado_em).toBe('2026-10-28T19:14-03:00')
  })
  it('campo vazio remove a referência', () => {
    expect(daMaui(definirReferencia(seed.referencias, ids.maui, '  ', agora))).toBeUndefined()
  })
  it('valor inválido não altera nada', () => {
    expect(definirReferencia(seed.referencias, ids.maui, 'abc', agora)).toEqual(seed.referencias)
  })
})

// UT-15
describe('UT-15 Diferença contra a referência', () => {
  it('Maui no Bazar: -400 e -11,4%', () => {
    expect(diferenca(3100, 3500)).toEqual({ valor: -400, percentual: -11.4 })
  })
  it('sem referência, valor e percentual são nulos', () => {
    expect(diferenca(3100, null)).toEqual({ valor: null, percentual: null })
  })
  it('com referência 0, o percentual é nulo, sem divisão por zero', () => {
    expect(diferenca(3100, 0)).toEqual({ valor: 3100, percentual: null })
  })
})

// UT-16
describe('UT-16 Total do vendedor no pacote', () => {
  it('Bazar: subtotal 112050 + frete 1850 = 113900', () => {
    const v = vendedor(seed, 'p1', 'bazar')
    expect([v.subtotal, v.frete, v.total]).toEqual([112050, 1850, 113900])
  })
  it('Empório: subtotal 128500 + frete 2200 = 130700', () => {
    const v = vendedor(seed, 'p1', 'emporio')
    expect([v.subtotal, v.frete, v.total]).toEqual([128500, 2200, 130700])
  })
  it('o frete do pacote tem precedência sobre o padrão, mesmo quando é 0', () => {
    const d = copia()
    d.pacote_fretes = [{ pacote_id: 'p1', vendedor_id: 'bazar', frete_centavos: 0 }]
    expect(vendedor(d, 'p1', 'bazar').total).toBe(112050)
  })
  it('frete padrão vazio soma 0', () => {
    const d = copia()
    d.vendedores = d.vendedores.map((v) => (v.vendedor_id === 'bazar' ? { ...v, frete_padrao_centavos: null } : v))
    expect(vendedor(d, 'p1', 'bazar').frete).toBe(0)
  })
})

// UT-17
describe('UT-17 Total de referência do pacote', () => {
  it('inclui o frete de referência: 120200 + 2500 = 122700', () => {
    const r = compararPacote(seed, 'p1').referencia
    expect([r.subtotal, r.frete, r.total, r.semReferencia]).toEqual([120200, 2500, 122700, 0])
  })
  it('conta as cartas sem referência que ficaram de fora', () => {
    const d = copia()
    d.referencias = d.referencias.filter((r) => r.carta_id !== ids.elsa)
    const r = compararPacote(d, 'p1').referencia
    expect([r.subtotal, r.semReferencia]).toEqual([92200, 1])
  })
})

// UT-18
describe('UT-18 Cobertura pela quantidade disponível', () => {
  it('o Grupo cobre 4 das 11 cartas', () => {
    const c = compararPacote(seed, 'p1')
    const g = vendedor(seed, 'p1', 'grupo')
    expect([g.cobertas, c.necessario, g.completo]).toEqual([4, 11, false])
  })
  it('Bazar e Empório cobrem as 11', () => {
    expect([vendedor(seed, 'p1', 'bazar').completo, vendedor(seed, 'p1', 'emporio').completo]).toEqual([true, true])
  })
})

// UT-19
describe('UT-19 O mais barato', () => {
  it('é o Bazar, mesmo com o Grupo tendo total menor', () => {
    expect(compararPacote(seed, 'p1').maisBarato).toBe('bazar')
  })
  it('sem vendedor completo, não há mais barato', () => {
    const d = copia()
    d.ofertas = d.ofertas.filter((o) => o.carta_id !== ids.elsa)
    expect(compararPacote(d, 'p1').maisBarato).toBeNull()
  })
  it('pacote vazio não tem mais barato', () => {
    const d = copia()
    d.pacote_itens = d.pacote_itens.filter((i) => i.pacote_id !== 'p1')
    expect(compararPacote(d, 'p1').maisBarato).toBeNull()
  })
})

// UT-20
describe('UT-20 Contra a referência, mesmas cartas', () => {
  it('Bazar: -8800', () => {
    expect(vendedor(seed, 'p1', 'bazar').contraReferencia).toBe(-8800)
  })
  it('Grupo compara só as cartas que tem: -4400', () => {
    expect(vendedor(seed, 'p1', 'grupo').contraReferencia).toBe(-4400)
  })
  it('carta sem referência sai dos dois lados da conta', () => {
    // Sem a referência da Maui, o Grupo compara Merlin e Friends: (600 + 900) - (800 + 1200 + 2500) = -3000.
    const d = copia()
    d.referencias = d.referencias.filter((r) => r.carta_id !== ids.maui)
    expect(vendedor(d, 'p1', 'grupo').contraReferencia).toBe(-3000)
  })
})

// UT-21
describe('UT-21 Resultados sempre inteiros', () => {
  it('nenhum valor do pacote tem casas decimais, com preços como 1999 x 3', () => {
    const d = copia()
    d.ofertas = d.ofertas.map((o) => ({ ...o, valor_centavos: 1999, quantidade: 3 }))
    d.vendedores = d.vendedores.map((v) => ({ ...v, frete_padrao_centavos: 1333 }))
    const c = compararPacote(d, 'p1')
    const numeros = [
      c.necessario, c.referencia.subtotal, c.referencia.frete, c.referencia.total,
      ...c.vendedores.flatMap((v) => [v.subtotal, v.frete, v.total, v.cobertas, v.contraReferencia]),
    ]
    expect(numeros.every(Number.isInteger)).toBe(true)
  })
  it('o custo do deck pela referência é inteiro', () => {
    const d = copia()
    d.referencias = d.referencias.map((r) => ({ ...r, valor_centavos: 1999 }))
    expect(Number.isInteger(resumo(d, 'rubi').custoPelaReferencia)).toBe(true)
  })
})

// UT-57
describe('UT-57 Divisão do pacote entre vendedores', () => {
  const resumir = (d: Dados, permitidos: string[]) => {
    const r = dividirPacote(d, 'p1', permitidos)
    return { compras: r.compras.map((c) => [c.vendedor_id, c.quantidade, c.total]), total: r.total, faltam: r.faltam }
  }
  /** Pacote p1 trocado por cartas e ofertas mínimas: [vendedor, carta, valor, disponível]. */
  const montar = (fretes: Record<string, number>, pedido: Record<string, number>, ofertas: [string, string, number, number][]): Dados => ({
    ...copia(),
    vendedores: Object.entries(fretes).map(([id, f]) => ({ vendedor_id: id, nome: id, frete_padrao_centavos: f })),
    pacote_itens: Object.entries(pedido).map(([carta_id, quantidade]) => ({ pacote_id: 'p1', carta_id, quantidade })),
    ofertas: ofertas.map(([vendedor_id, carta_id, valor_centavos, quantidade]) => ({ vendedor_id, carta_id, valor_centavos, quantidade })),
  })

  it('seed: 7 cartas no Bazar e 4 no Grupo, 112950', () => {
    expect(resumir(seed, ['bazar', 'emporio', 'grupo'])).toEqual({ compras: [['bazar', 7, 105850], ['grupo', 4, 7100]], total: 112950, faltam: 0 })
  })
  it('só usa os vendedores permitidos', () => {
    expect(resumir(seed, ['emporio'])).toEqual({ compras: [['emporio', 11, 130700]], total: 130700, faltam: 0 })
    expect(resumir(seed, ['grupo'])).toEqual({ compras: [['grupo', 4, 7100]], total: 7100, faltam: 7 })
    expect(resumir(seed, [])).toEqual({ compras: [], total: 0, faltam: 11 })
  })
  it('10 cartas em três vendedores: 2, 5 e 3', () => {
    const d = montar({ x: 100, y: 100, z: 100 }, { a: 2, b: 5, c: 3 }, [
      ['x', 'a', 1000, 2], ['y', 'b', 1000, 5], ['z', 'c', 1000, 3], ['x', 'b', 2000, 5], ['y', 'c', 2000, 3],
    ])
    expect(resumir(d, ['x', 'y', 'z'])).toEqual({ compras: [['x', 2, 2100], ['y', 5, 5100], ['z', 3, 3100]], total: 10300, faltam: 0 })
  })
  it('não abre outro frete quando ele custa mais que a economia', () => {
    const d = montar({ x: 1000, y: 1000 }, { a: 1, b: 1 }, [['x', 'a', 500, 1], ['x', 'b', 500, 1], ['y', 'b', 100, 1]])
    expect(resumir(d, ['x', 'y']).compras).toEqual([['x', 2, 2000]])
  })
  it('no empate, usa menos vendedores', () => {
    const d = montar({ y: 0, x: 0 }, { a: 1, b: 1 }, [['y', 'a', 500, 1], ['x', 'a', 500, 1], ['x', 'b', 500, 1]])
    expect(resumir(d, ['x', 'y']).compras).toEqual([['x', 2, 1000]])
  })
  it('acha o mesmo mínimo que testar todas as combinações', () => {
    let semente = 7
    const sorteio = (n: number) => {
      semente = (semente * 48271) % 2147483647
      return semente % n
    }
    const vs = ['a', 'b', 'c', 'd', 'e']
    const cartas = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6']
    for (let rodada = 0; rodada < 40; rodada++) {
      const d = montar(
        Object.fromEntries(vs.map((v) => [v, sorteio(1500)])),
        Object.fromEntries(cartas.map((c) => [c, 1 + sorteio(4)])),
        vs.flatMap((v) => cartas.filter(() => sorteio(3) > 0).map((c): [string, string, number, number] => [v, c, 100 + sorteio(1000), 1 + sorteio(4)])),
      )
      const r = dividirPacote(d, 'p1', vs)
      // Força bruta: cada subconjunto paga o frete de todos e pega as unidades mais baratas.
      let minimo = Infinity
      for (let m = 0; m < 2 ** vs.length; m++) {
        const usados = d.vendedores.filter((_, n) => m & (1 << n))
        let custo = usados.reduce((s, v) => s + (v.frete_padrao_centavos ?? 0), 0)
        let pegas = 0
        for (const i of d.pacote_itens) {
          const unidades = d.ofertas
            .filter((o) => o.carta_id === i.carta_id && usados.some((v) => v.vendedor_id === o.vendedor_id))
            .flatMap((o) => Array<number>(o.quantidade).fill(o.valor_centavos))
            .sort((x, y) => x - y)
            .slice(0, i.quantidade)
          pegas += unidades.length
          custo += unidades.reduce((s, u) => s + u, 0)
        }
        if (pegas === r.cobertas) minimo = Math.min(minimo, custo)
      }
      expect(r.total).toBe(minimo)
    }
  })
})
