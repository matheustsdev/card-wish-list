// Exibição: vendedores, diálogo da carta e referências (Tarefa 07).
import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { abrir, dialogo, linha, reais } from '../test/abrir.tsx'

// CT-16
describe('CT-16 Tela Vendedores', () => {
  it('resume: "3 vendedores, 17 ofertas registradas"', async () => {
    await abrir('/vendedores')
    expect(await screen.findByText('3 vendedores, 17 ofertas registradas')).toBeInTheDocument()
  })
  it('tem as seções "Onde comprar o que falta" e "Locais de compra"', async () => {
    await abrir('/vendedores')
    const secoes = [await screen.findByRole('heading', { name: 'Onde comprar o que falta' }), screen.getByRole('heading', { name: 'Locais de compra' })]
    expect(secoes).toHaveLength(2)
  })
  it('o vendedor mostra o frete padrão e quantas ofertas tem', async () => {
    await abrir('/vendedores')
    await screen.findByRole('heading', { level: 1, name: 'Vendedores' })
    const bazar = linha(/^Bazar do Capitão/)
    expect([bazar.getAllByText(reais('18,50')).length > 0, bazar.getAllByText(/7/).length > 0]).toEqual([true, true])
  })
  it('a carta que falta mostra a menor oferta e quem vende', async () => {
    await abrir('/vendedores')
    await screen.findByRole('heading', { name: 'Onde comprar o que falta' })
    const maui = linha(/^Maui/)
    expect([maui.getAllByText(reais('28,00')).length > 0, maui.getByText('Grupo de trocas do bairro')]).toEqual([true, expect.anything()])
  })
  it('tem o botão "Novo vendedor"', async () => {
    await abrir('/vendedores')
    expect(await screen.findByRole('button', { name: 'Novo vendedor' })).toBeInTheDocument()
  })
})

// CT-17
describe('CT-17 Diálogo da carta', () => {
  const abrirMaui = async () => {
    const r = await abrir('/lista/rubi')
    await r.user.click(await screen.findByRole('button', { name: 'Ver Maui - Hero to All' }))
    return { ...r, dlg: within(await dialogo('Maui - Hero to All')) }
  }
  it('mostra coleção e número', async () => {
    const { dlg } = await abrirMaui()
    expect(dlg.getByText('The First Chapter · nº 114')).toBeInTheDocument()
  })
  it('lista as ofertas com valor e quantidade disponível', async () => {
    const { dlg } = await abrirMaui()
    const textos = [/Bazar do Capitão/, reais('31,00'), /disponível 2/]
    expect(textos.every((t) => dlg.queryAllByText(t).length > 0)).toBe(true)
  })
  it('o formulário de oferta tem Local, Valor e "Disponível", e não "Quero"', async () => {
    const { dlg } = await abrirMaui()
    const campos = [dlg.getByRole('combobox', { name: 'Local' }), dlg.getByRole('textbox', { name: 'Valor (R$)' }), dlg.getByRole('spinbutton', { name: 'Disponível' })]
    expect([campos.length, dlg.queryByLabelText('Quero')]).toEqual([3, null])
  })
  it('mostra a referência no campo: 35,00', async () => {
    const { dlg } = await abrirMaui()
    expect(dlg.getByRole('textbox', { name: 'Valor de referência' })).toHaveValue('35,00')
  })
  it('oferece remover a carta do deck', async () => {
    const { dlg } = await abrirMaui()
    expect(dlg.getByRole('button', { name: 'Remover de Rubi e Ametista' })).toBeInTheDocument()
  })
  it('cada oferta pode ser removida', async () => {
    const { dlg } = await abrirMaui()
    expect(dlg.getAllByRole('button', { name: /^Remover oferta de / })).toHaveLength(3)
  })
})

// CT-18
describe('CT-18 Tela Referências', () => {
  it('resume: "11 cartas com valor, 1 sem valor"', async () => {
    await abrir('/referencias')
    expect(await screen.findByText('11 cartas com valor, 1 sem valor')).toBeInTheDocument()
  })
  it('mostra o valor no campo e a data da alteração', async () => {
    await abrir('/referencias')
    const campo = await screen.findByRole('textbox', { name: 'Valor de referência de Mickey Mouse - Brave Little Tailor' })
    expect([(campo as HTMLInputElement).value, screen.getAllByText(/28\/10\/2026 às 19:12/).length > 0]).toEqual(['150,00', true])
  })
  it('carta sem referência tem o campo vazio', async () => {
    await abrir('/referencias')
    expect(await screen.findByRole('textbox', { name: 'Valor de referência de Robin Hood - Unrivaled Archer' })).toHaveValue('')
  })
  it('o filtro por nome reduz a lista', async () => {
    const { user } = await abrir('/referencias')
    await user.type(await screen.findByRole('searchbox', { name: 'Filtrar por nome' }), 'elsa')
    expect(screen.getAllByRole('textbox', { name: /^Valor de referência de / })).toHaveLength(1)
  })
})
