// Exibição: Decks, Listas e a tela de uma lista (Tarefa 05). Textos do protótipo design/index.html.
import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { seed } from '../../e2e/fixtures/seed.ts'
import type { Dados } from '../lib/modelo.ts'
import { abrir, linha, reais } from '../test/abrir.tsx'

const titulo = (nome: string) => screen.findByRole('heading', { level: 1, name: nome })
const cartasNaGrade = () => screen.queryAllByRole('button', { name: /^Ver / })

// CT-06
describe('CT-06 Tela Decks', () => {
  it('é a tela inicial', async () => {
    await abrir('/')
    expect(await titulo('Decks')).toBeInTheDocument()
  })
  it('resume os decks: "2 decks, 11 cartas faltam"', async () => {
    await abrir('/')
    expect(await screen.findByText('2 decks, 11 cartas faltam')).toBeInTheDocument()
  })
  it('tem as colunas do protótipo', async () => {
    await abrir('/')
    await titulo('Decks')
    const colunas = screen.getAllByRole('columnheader').map((c) => c.textContent?.trim())
    expect(colunas).toEqual(['Deck', 'Cartas', 'Progresso', 'Faltam', 'Falta, pela referência'])
  })
  it('a linha do deck mostra o progresso e o custo do que falta', async () => {
    await abrir('/')
    await titulo('Decks')
    const rubi = linha('Rubi e Ametista')
    expect([rubi.getAllByText(/13 de 24 obtidas/).length > 0, rubi.getAllByText(reais('1.202,00')).length > 0]).toEqual([true, true])
  })
  it('o nome do deck leva à tela dele', async () => {
    await abrir('/')
    await titulo('Decks')
    expect(screen.getByRole('link', { name: 'Rubi e Ametista' })).toHaveAttribute('href', '/lista/rubi')
  })
  it('tem os botões "Importar" e "Novo deck"', async () => {
    await abrir('/')
    await titulo('Decks')
    expect([screen.getByRole('button', { name: 'Importar' }), screen.getByRole('button', { name: 'Novo deck' })]).toHaveLength(2)
  })
})

// CT-07
describe('CT-07 Tela Listas', () => {
  it('resume as listas: "1 lista, 4 cartas"', async () => {
    await abrir('/listas')
    expect(await screen.findByText('1 lista, 4 cartas')).toBeInTheDocument()
  })
  it('tem as colunas do protótipo', async () => {
    await abrir('/listas')
    await titulo('Listas')
    const colunas = screen.getAllByRole('columnheader').map((c) => c.textContent?.trim())
    expect(colunas).toEqual(['Lista', 'Cartas', 'Sem oferta', 'Total pela referência'])
  })
  it('a linha mostra o deck de origem e o total pela referência', async () => {
    await abrir('/listas')
    await titulo('Listas')
    const l = linha('Lendárias que faltam')
    expect([l.getByText('de Rubi e Ametista'), l.getAllByText(reais('920,00')).length > 0]).toEqual([expect.anything(), true])
  })
  it('lista sem deck de origem diz "Sem deck de origem"', async () => {
    const dados: Dados = structuredClone(seed)
    dados.listas = dados.listas.map((l) => ({ ...l, origem_lista_id: null }))
    await abrir('/listas', { dados })
    expect(await screen.findByText('Sem deck de origem')).toBeInTheDocument()
  })
  it('tem o botão "Nova lista"', async () => {
    await abrir('/listas')
    await titulo('Listas')
    expect(screen.getByRole('button', { name: 'Nova lista' })).toBeInTheDocument()
  })
})

// CT-08
describe('CT-08 Cabeçalho do deck', () => {
  it('mostra o nome e "Deck · 9 cartas diferentes"', async () => {
    await abrir('/lista/rubi')
    await titulo('Rubi e Ametista')
    expect(screen.getByText(/Deck · 9 cartas diferentes/)).toBeInTheDocument()
  })
  it('mostra obtidas, faltam e o custo do que falta', async () => {
    await abrir('/lista/rubi')
    await titulo('Rubi e Ametista')
    const textos = [/Obtidas/, /de 24/, /Comprar o que falta, pela referência/, reais('1.202,00'), /todas com referência/]
    expect(textos.every((t) => screen.queryAllByText(t).length > 0)).toBe(true)
  })
  it.each(['Editar', 'Importar', 'Exportar imagem', 'Criar lista', 'Adicionar carta', 'Selecionar cartas'])('tem o botão "%s"', async (nome) => {
    await abrir('/lista/rubi')
    await titulo('Rubi e Ametista')
    expect(screen.getByRole('button', { name: nome })).toBeInTheDocument()
  })
})

// CT-09
describe('CT-09 Filtros e visualização do deck', () => {
  it('as abas mostram a contagem: Todas (24), Faltam (11), Completas (13)', async () => {
    await abrir('/lista/rubi')
    await titulo('Rubi e Ametista')
    expect(screen.getAllByRole('tab').map((t) => t.textContent?.trim())).toEqual(['Todas (24)', 'Faltam (11)', 'Completas (13)'])
  })
  it('"Todas" começa selecionada', async () => {
    await abrir('/lista/rubi')
    await titulo('Rubi e Ametista')
    expect(screen.getByRole('tab', { name: 'Todas (24)' })).toHaveAttribute('aria-selected', 'true')
  })
  it('"Faltam" mostra as 7 cartas incompletas', async () => {
    const { user } = await abrir('/lista/rubi')
    await titulo('Rubi e Ametista')
    await user.click(screen.getByRole('tab', { name: 'Faltam (11)' }))
    expect(cartasNaGrade()).toHaveLength(7)
  })
  it('"Completas" mostra as 2 cartas completas', async () => {
    const { user } = await abrir('/lista/rubi')
    await titulo('Rubi e Ametista')
    await user.click(screen.getByRole('tab', { name: 'Completas (13)' }))
    expect(cartasNaGrade()).toHaveLength(2)
  })
  it('a grade começa ativa', async () => {
    await abrir('/lista/rubi')
    await titulo('Rubi e Ametista')
    expect([screen.getByRole('button', { name: 'Grade' }), screen.getByRole('button', { name: 'Tabela' })].map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false'])
  })
})

// CT-10
describe('CT-10 Carta na grade', () => {
  const tile = async (nome: string) => {
    const botao = await screen.findByRole('button', { name: `Ver ${nome}` })
    const el = botao.closest<HTMLElement>('[data-estado]')
    if (!el) throw new Error(`a carta ${nome} não tem data-estado`)
    return el
  }
  it('mostra a quantidade como "2x"', async () => {
    await abrir('/lista/rubi')
    expect(within(await tile('Mickey Mouse - Brave Little Tailor')).getByText('2x')).toBeInTheDocument()
  })
  it('tem um marcador de obtida por cópia', async () => {
    await abrir('/lista/rubi')
    await tile('Maui - Hero to All')
    const marcadores = screen.getAllByRole('button', { name: /^Maui: marcar \d de 3 obtidas$/ })
    expect(marcadores).toHaveLength(3)
  })
  it('carta incompleta diz quanto falta', async () => {
    await abrir('/lista/rubi')
    expect(within(await tile('Maui - Hero to All')).getByText('falta 2')).toBeInTheDocument()
  })
  it('carta completa diz "completa"', async () => {
    await abrir('/lista/rubi')
    expect(within(await tile('Mickey Mouse - Brave Little Tailor')).getByText('completa')).toBeInTheDocument()
  })
  it('o estado distingue nenhuma, parcial e completa', async () => {
    await abrir('/lista/rubi')
    const estados = [await tile('Be Prepared'), await tile('Maui - Hero to All'), await tile('Mickey Mouse - Brave Little Tailor')].map((t) => t.dataset.estado)
    expect(estados).toEqual(['nenhuma', 'parcial', 'completa'])
  })
  it('mostra a imagem da carta', async () => {
    await abrir('/lista/rubi')
    const img = (await tile('Maui - Hero to All')).querySelector('img')
    expect(img?.getAttribute('src')).toBe(seed.cartas[1].imagem_url)
  })
})

// CT-11
describe('CT-11 Deck em tabela', () => {
  it('tem as colunas do protótipo', async () => {
    const { user } = await abrir('/lista/rubi')
    await titulo('Rubi e Ametista')
    await user.click(screen.getByRole('button', { name: 'Tabela' }))
    const colunas = screen.getAllByRole('columnheader').map((c) => c.textContent?.trim())
    expect(colunas).toEqual(['Carta', 'Quantidade', 'Obtidas', 'Referência', 'Melhor oferta'])
  })
  it('a linha da Maui mostra referência e melhor oferta com o vendedor', async () => {
    const { user } = await abrir('/lista/rubi')
    await titulo('Rubi e Ametista')
    await user.click(screen.getByRole('button', { name: 'Tabela' }))
    const maui = linha(/Maui/)
    const textos = [reais('35,00'), reais('28,00'), /Grupo de trocas do bairro/]
    expect(textos.every((t) => maui.queryAllByText(t).length > 0)).toBe(true)
  })
  it('tem botões para diminuir e aumentar a quantidade', async () => {
    const { user } = await abrir('/lista/rubi')
    await titulo('Rubi e Ametista')
    await user.click(screen.getByRole('button', { name: 'Tabela' }))
    expect([screen.getByRole('button', { name: 'Diminuir quantidade de Maui' }), screen.getByRole('button', { name: 'Aumentar quantidade de Maui' })]).toHaveLength(2)
  })
})

// CT-12
describe('CT-12 Tela de uma lista', () => {
  it('mostra "Lista · 3 cartas diferentes" e o link do deck de origem', async () => {
    await abrir('/lista/lendarias')
    await titulo('Lendárias que faltam')
    expect([screen.getByText(/Lista · 3 cartas diferentes/), screen.getByRole('link', { name: 'Rubi e Ametista' })]).toHaveLength(2)
  })
  it('o link de origem leva ao deck', async () => {
    await abrir('/lista/lendarias')
    await titulo('Lendárias que faltam')
    expect(screen.getByRole('link', { name: 'Rubi e Ametista' })).toHaveAttribute('href', '/lista/rubi')
  })
  it('mostra cartas, sem oferta e total pela referência', async () => {
    await abrir('/lista/lendarias')
    await titulo('Lendárias que faltam')
    const textos = [/^Cartas$/, /^Sem oferta$/, /^Total pela referência$/, reais('920,00')]
    expect(textos.every((t) => screen.queryAllByText(t).length > 0)).toBe(true)
  })
  it('cada carta mostra a menor oferta: Maleficent a partir de R$ 225,00', async () => {
    await abrir('/lista/lendarias')
    await titulo('Lendárias que faltam')
    expect(screen.getByText(/a partir de R\$\s225,00/)).toBeInTheDocument()
  })
  it('não tem filtros de obtidas nem "Criar lista"', async () => {
    await abrir('/lista/lendarias')
    await titulo('Lendárias que faltam')
    expect([screen.queryAllByRole('tab').length, screen.queryByRole('button', { name: 'Criar lista' })]).toEqual([0, null])
  })
})

// CT-13
describe('CT-13 Sem dados', () => {
  const vazio: Dados = { cartas: [], listas: [], itens: [], vendedores: [], ofertas: [], referencias: [], pacotes: [], pacote_itens: [], pacote_fretes: [] }
  it('Decks mostra "Nenhum deck ainda"', async () => {
    await abrir('/', { dados: vazio })
    expect(await screen.findByText(/Nenhum deck ainda/)).toBeInTheDocument()
  })
  it('Decks vazio ainda oferece "Novo deck"', async () => {
    await abrir('/', { dados: vazio })
    await screen.findByText(/Nenhum deck ainda/)
    expect(screen.getByRole('button', { name: 'Novo deck' })).toBeInTheDocument()
  })
  it('uma lista que não existe diz "Lista não encontrada"', async () => {
    await abrir('/lista/nao-existe')
    expect(await titulo('Lista não encontrada')).toBeInTheDocument()
  })
})
