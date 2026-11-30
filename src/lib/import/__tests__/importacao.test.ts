// Importação de texto e busca (Tarefa 06).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buscarNoCatalogo, extras } from '../../../../e2e/fixtures/catalogo.ts'
import { ids, seed } from '../../../../e2e/fixtures/seed.ts'
import type { Carta } from '../../modelo.ts'
import { buscarEmSequencia, classificar, lerLinhas, podeSalvar, type LinhaRevisao } from '../index.ts'

const carta = (id: string): Carta => {
  const c = [...seed.cartas, ...extras].find((x) => x.carta_id === id)
  if (!c) throw new Error(`carta ${id} ausente`)
  return c
}

// UT-24
describe('UT-24 Leitura das linhas coladas', () => {
  it('lê quantidade, nome e versão', () => {
    expect(lerLinhas('4 Mickey Mouse - Brave Little Tailor')).toEqual([{ quantidade: 4, nome: 'Mickey Mouse - Brave Little Tailor', valida: true }])
  })
  it('aceita o formato "4x Maui"', () => {
    expect(lerLinhas('4x Maui')).toEqual([{ quantidade: 4, nome: 'Maui', valida: true }])
  })
  it('linha sem número vale 1', () => {
    expect(lerLinhas('Maui - Hero to All')).toEqual([{ quantidade: 1, nome: 'Maui - Hero to All', valida: true }])
  })
  it('linhas em branco somem', () => {
    expect(lerLinhas('\n2 Maui\n   \n\n1 Elsa\n')).toHaveLength(2)
  })
  it('"0 Maui" vira linha a corrigir, nunca é ignorada', () => {
    expect(lerLinhas('0 Maui')).toEqual([{ quantidade: 0, nome: 'Maui', valida: false }])
  })
})

// UT-25
describe('UT-25 Classificação da linha', () => {
  it('uma correspondência exata de nome e versão é encontrada', () => {
    const r = classificar('Elsa - Spirit of Winter', buscarNoCatalogo('Elsa'))
    expect([r.status, r.carta?.carta_id]).toEqual(['encontrada', ids.elsa])
  })
  it('vários resultados sem correspondência exata são ambíguos, sem versão pré-escolhida', () => {
    const r = classificar('Elsa', buscarNoCatalogo('Elsa'))
    expect([r.status, r.opcoes.length, r.carta]).toEqual(['ambigua', 2, null])
  })
  it('várias correspondências exatas são ambíguas', () => {
    const duplicada = { ...carta(ids.maui), carta_id: 'crd_teste_maui_foil' }
    const r = classificar('Maui - Hero to All', [carta(ids.maui), duplicada])
    expect(r.status).toBe('ambigua')
  })
  it('resultado único é encontrado', () => {
    const r = classificar('Moana', buscarNoCatalogo('Moana'))
    expect([r.status, r.carta?.carta_id]).toEqual(['encontrada', 'crd_teste_moana'])
  })
  it('nenhum resultado é não encontrada', () => {
    expect(classificar('Carta Inexistente', []).status).toBe('nao_encontrada')
  })
  it('falha na busca é um estado próprio', () => {
    expect(classificar('Maui', new Error('502')).status).toBe('erro')
  })
})

// UT-26
describe('UT-26 Só salva com todas as linhas resolvidas', () => {
  const encontrada: LinhaRevisao = { quantidade: 2, nome: 'Maui', status: 'encontrada', opcoes: [carta(ids.maui)], carta: carta(ids.maui), descartada: false }
  const ambigua: LinhaRevisao = { quantidade: 1, nome: 'Elsa', status: 'ambigua', opcoes: buscarNoCatalogo('Elsa'), carta: null, descartada: false }
  const naoEncontrada: LinhaRevisao = { quantidade: 1, nome: 'Xyz', status: 'nao_encontrada', opcoes: [], carta: null, descartada: false }

  it('com todas encontradas, pode salvar', () => {
    expect(podeSalvar([encontrada])).toBe(true)
  })
  it('ambígua sem escolha bloqueia', () => {
    expect(podeSalvar([encontrada, ambigua])).toBe(false)
  })
  it('ambígua com a versão escolhida libera', () => {
    expect(podeSalvar([encontrada, { ...ambigua, carta: carta(ids.elsa) }])).toBe(true)
  })
  it('não encontrada sem correção nem descarte bloqueia', () => {
    expect(podeSalvar([encontrada, naoEncontrada])).toBe(false)
  })
  it('não encontrada descartada libera', () => {
    expect(podeSalvar([encontrada, { ...naoEncontrada, descartada: true }])).toBe(true)
  })
  it('linha com erro de busca bloqueia', () => {
    expect(podeSalvar([encontrada, { ...naoEncontrada, status: 'erro' }])).toBe(false)
  })
  it('sem nenhuma linha para importar, não salva', () => {
    expect(podeSalvar([{ ...encontrada, descartada: true }])).toBe(false)
  })
})

// UT-27
describe('UT-27 Buscas em sequência, com intervalo e cache', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('faz uma busca por vez, com pelo menos 50 ms entre o fim de uma e o início da outra', async () => {
    const janelas: { inicio: number; fim: number }[] = []
    let emAndamento = 0
    let maximoAoMesmoTempo = 0
    const buscar = async (q: string) => {
      const inicio = Date.now()
      emAndamento += 1
      maximoAoMesmoTempo = Math.max(maximoAoMesmoTempo, emAndamento)
      await new Promise((r) => setTimeout(r, 30))
      emAndamento -= 1
      janelas.push({ inicio, fim: Date.now() })
      return buscarNoCatalogo(q)
    }
    const pronto = buscarEmSequencia(['Maui', 'Elsa', 'Merlin'], buscar)
    await vi.runAllTimersAsync()
    await pronto
    const intervalos = janelas.slice(1).map((j, n) => j.inicio - janelas[n].fim)
    expect([maximoAoMesmoTempo, janelas.length, intervalos.every((i) => i >= 50)]).toEqual([1, 3, true])
  })

  it('consulta repetida não gera nova requisição', async () => {
    const buscar = vi.fn(async (q: string) => buscarNoCatalogo(q))
    const pronto = buscarEmSequencia(['Maui', 'Elsa', 'Maui'], buscar)
    await vi.runAllTimersAsync()
    const resultados = await pronto
    expect([buscar.mock.calls.length, resultados.get('Maui')?.length]).toEqual([2, 1])
  })

  it('uma busca que falha vira erro só daquela consulta', async () => {
    const buscar = async (q: string) => { if (q === 'Elsa') throw new Error('502'); return buscarNoCatalogo(q) }
    const pronto = buscarEmSequencia(['Maui', 'Elsa'], buscar)
    await vi.runAllTimersAsync()
    const resultados = await pronto
    expect([resultados.get('Elsa') instanceof Error, Array.isArray(resultados.get('Maui'))]).toEqual([true, true])
  })
})
