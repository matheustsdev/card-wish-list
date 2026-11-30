// Layout da imagem exportada (Tarefa 10). O mesmo layout desenha a prévia e o PNG (RF-25).
import { describe, expect, it } from 'vitest'
import { ajustarColunas, calcularLayout, COLUNAS } from '../layout.ts'

// UT-28
describe('UT-28 Colunas da grade', () => {
  it('começa em 8', () => {
    expect(COLUNAS.inicial).toBe(8)
  })
  it('"-" para em 2', () => {
    expect(ajustarColunas(2, -1)).toBe(2)
  })
  it('"+" para em 12', () => {
    expect(ajustarColunas(12, 1)).toBe(12)
  })
  it('anda uma coluna por clique dentro da faixa', () => {
    expect([ajustarColunas(8, -1), ajustarColunas(8, 1)]).toEqual([7, 9])
  })
})

// UT-29
describe('UT-29 Layout da imagem', () => {
  const quantidades = [2, 3, 2, 4, 2, 4, 4, 1, 2] // deck Rubi e Ametista: 9 cartas diferentes
  const layout = calcularLayout({ colunas: 4, quantidades })

  it('tem uma posição por carta diferente', () => {
    expect(layout.cartas).toHaveLength(9)
  })
  it('organiza em linhas de acordo com as colunas: 9 cartas em 4 colunas dão 3 linhas', () => {
    expect(new Set(layout.cartas.map((c) => c.y)).size).toBe(3)
  })
  it('cada carta tem a proporção 5:7', () => {
    expect(layout.cartas.every((c) => Math.abs(c.altura / c.largura - 7 / 5) < 0.02)).toBe(true)
  })
  it('todas as cartas ficam dentro da imagem', () => {
    const dentro = layout.cartas.every((c) => c.x >= 0 && c.y >= 0 && c.x + c.largura <= layout.largura && c.y + c.altura <= layout.altura)
    expect(dentro).toBe(true)
  })
  it('a etiqueta mostra a quantidade, como "4x"', () => {
    expect(layout.cartas.map((c) => c.etiqueta.texto)).toEqual(quantidades.map((q) => `${q}x`))
  })
  it('a etiqueta fica no canto superior direito da carta', () => {
    const noCanto = layout.cartas.every((c) => {
      const e = c.etiqueta
      const direita = c.x + c.largura - (e.x + e.largura)
      const topo = e.y - c.y
      return e.x > c.x + c.largura / 2 && direita >= 0 && direita < c.largura * 0.15 && topo >= 0 && topo < c.altura * 0.15
    })
    expect(noCanto).toBe(true)
  })
  it('não tem título', () => {
    expect(layout.titulo).toBeNull()
  })
  it('mais colunas deixam a imagem mais larga e mais baixa', () => {
    const largo = calcularLayout({ colunas: 9, quantidades })
    expect([largo.largura > layout.largura, largo.altura < layout.altura]).toEqual([true, true])
  })
})
