// Entrada e saída de valores em reais (Tarefa 02). Centavos inteiros sempre (RNF-05).
import { describe, expect, it } from 'vitest'
import { formatarReais, lerValor, valorDeCampo } from '../formato.ts'

// O Intl usa espaço não separável depois de "R$". O teste compara o texto que a pessoa vê.
const visivel = (s: string) => s.replace(/\s/g, ' ')

// UT-22
describe('UT-22 Leitura de valores digitados', () => {
  it.each([
    ['1.234,50', 123450],
    ['12,5', 1250],
    ['12.50', 1250],
    ['1.234', 123400],
    ['0', 0],
    [' 18,50 ', 1850],
  ])('"%s" vira %i centavos', (texto, centavos) => {
    expect(lerValor(texto)).toBe(centavos)
  })

  it.each(['', '   ', 'abc', '-1', '12,345'])('"%s" é inválido e vira nulo', (texto) => {
    expect(lerValor(texto)).toBeNull()
  })
})

// UT-23
describe('UT-23 Formatação em reais', () => {
  it.each([
    [0, 'R$ 0,00'],
    [1850, 'R$ 18,50'],
    [123450, 'R$ 1.234,50'],
  ])('%i centavos aparece como %s', (centavos, texto) => {
    expect(visivel(formatarReais(centavos))).toBe(texto)
  })

  it('valor de campo não leva "R$": 1850 vira "18,50"', () => {
    expect(valorDeCampo(1850)).toBe('18,50')
  })

  it('valor de campo nulo vira campo vazio', () => {
    expect(valorDeCampo(null)).toBe('')
  })
})
