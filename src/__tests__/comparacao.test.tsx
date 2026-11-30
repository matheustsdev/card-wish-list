// Exibição: comparação de preços (Tarefa 08). Valores da tabela de conferência de docs/test-plan.md.
import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { abrir, linha, reais } from '../test/abrir.tsx'

const abrirComparar = async () => {
  const r = await abrir('/comparar')
  await screen.findByRole('heading', { level: 1, name: 'Comparar preços' })
  return r
}

// CT-19
describe('CT-19 Tela Comparar', () => {
  it('uma aba por pacote, com o primeiro selecionado', async () => {
    await abrirComparar()
    const abas = screen.getAllByRole('tab')
    expect([abas.map((a) => a.textContent?.trim()), abas[0].getAttribute('aria-selected')]).toEqual([['Tudo que falta no Rubi e Ametista', 'Só as lendárias'], 'true'])
  })
  it('responde o mais barato com frete: Bazar do Capitão, R$ 1.139,00', async () => {
    await abrirComparar()
    const resposta = within(screen.getByText('Mais barato, frete incluso').parentElement ?? document.body)
    expect([resposta.getAllByText(reais('1.139,00')).length > 0, resposta.getByText('Bazar do Capitão')]).toEqual([true, expect.anything()])
  })
  it('diz quanto fica abaixo da referência: R$ 88,00', async () => {
    await abrirComparar()
    expect(screen.getByText(/R\$\s88,00 abaixo da referência/)).toBeInTheDocument()
  })
  it('a matriz tem uma coluna por vendedor, depois da referência', async () => {
    await abrirComparar()
    const colunas = screen.getAllByRole('columnheader').map((c) => c.textContent?.trim())
    expect(colunas).toEqual(['Carta', 'Referência', 'Bazar do Capitão', 'Empório Arcano', 'Grupo de trocas do bairro'])
  })
  it('cada oferta mostra a diferença em valor e em percentual (D3)', async () => {
    await abrirComparar()
    const maui = linha(/^Maui/)
    expect([maui.getAllByText(/−R\$\s4,00|-R\$\s4,00/).length > 0, maui.getAllByText(/-11,4%|−11,4%/).length > 0]).toEqual([true, true])
  })
  it('oferta com quantidade menor que a pedida avisa "só 1 de 2"', async () => {
    await abrirComparar()
    expect(linha(/^Friends on the Other Side/).getByText('só 1 de 2')).toBeInTheDocument()
  })
  it.each(['Subtotal', 'Frete', 'Total', 'Contra a referência', 'Cobertura'])('o rodapé tem a linha "%s"', async (nome) => {
    await abrirComparar()
    expect(screen.getAllByRole('row').some((r) => r.textContent?.trim().startsWith(nome))).toBe(true)
  })
  it('os fretes são campos editáveis com o valor atual', async () => {
    await abrirComparar()
    const valores = [screen.getByRole('textbox', { name: 'Frete da referência' }), screen.getByRole('textbox', { name: 'Frete de Bazar do Capitão' })].map((c) => (c as HTMLInputElement).value)
    expect(valores).toEqual(['25,00', '18,50'])
  })
  it('a cobertura do Grupo aparece como "4 de 11"', async () => {
    await abrirComparar()
    expect(linha(/^Cobertura/).getByText('4 de 11')).toBeInTheDocument()
  })
  it.each(['Novo pacote', 'Adicionar carta', 'Apagar pacote'])('tem o botão "%s"', async (nome) => {
    await abrirComparar()
    expect(screen.getByRole('button', { name: nome })).toBeInTheDocument()
  })
})
