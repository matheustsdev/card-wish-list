// Exibição: casca da aplicação (Tarefa 04).
import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { abrir } from '../test/abrir.tsx'

// CT-01
describe('CT-01 Navegação', () => {
  it('mostra os 5 módulos', async () => {
    await abrir('/')
    const nomes = ['Decks', 'Listas', 'Comparar', 'Referências', 'Vendedores']
    expect(nomes.every((n) => screen.getAllByRole('link', { name: n }).length >= 1)).toBe(true)
  })
  it('marca o módulo atual', async () => {
    await abrir('/listas')
    const atuais = screen.getAllByRole('link', { current: 'page' })
    expect(atuais.every((l) => l.textContent?.includes('Listas'))).toBe(true)
  })
  it('a lista de um deck marca "Decks" como atual', async () => {
    await abrir('/lista/rubi')
    await screen.findByRole('heading', { level: 1, name: 'Rubi e Ametista' })
    expect(screen.getAllByRole('link', { current: 'page' })[0]).toHaveTextContent('Decks')
  })
  it('a marca é um link para a tela inicial', async () => {
    await abrir('/listas')
    expect(await screen.findByRole('link', { name: 'Card Wish List' })).toHaveAttribute('href', '/')
  })
  it('mostra o botão de busca', async () => {
    await abrir('/')
    expect(screen.getByRole('button', { name: 'Buscar carta por nome' })).toBeInTheDocument()
  })
})

// CT-02
describe('CT-02 Carregamento', () => {
  it('enquanto os dados não chegam, mostra carregando', async () => {
    await abrir('/', { leitura: 'pendente' })
    expect(await screen.findByRole('status', { name: /carregando/i })).toBeInTheDocument()
  })
  it('enquanto carrega, nunca mostra a tela vazia', async () => {
    await abrir('/', { leitura: 'pendente' })
    await screen.findByRole('status', { name: /carregando/i })
    expect(screen.queryByText(/Nenhum deck ainda/)).toBeNull()
  })
})

// CT-03
describe('CT-03 Erro de leitura', () => {
  it('mostra um alerta com "Tentar de novo"', async () => {
    await abrir('/', { leitura: 'erro' })
    const alerta = await screen.findByRole('alert')
    expect(within(alerta).getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
  })
  it('nunca mostra a tela vazia', async () => {
    await abrir('/', { leitura: 'erro' })
    await screen.findByRole('alert')
    expect(screen.queryByText(/Nenhum deck ainda/)).toBeNull()
  })
})

// CT-04
describe('CT-04 Atribuição', () => {
  it('informa que não é publicada nem aprovada pela Disney ou pela Ravensburger', async () => {
    await abrir('/')
    expect(screen.getAllByText(/n[ãa]o (é )?publicad[oa] nem aprovad[oa] pela Disney ou pela Ravensburger/i).length).toBeGreaterThan(0)
  })
  it('dá crédito à Lorcast', async () => {
    await abrir('/')
    expect(screen.getAllByText(/Lorcast/).length).toBeGreaterThan(0)
  })
})

// CT-05
describe('CT-05 Seletor de tema e tinta', () => {
  it('oferece 3 temas e 6 tintas', async () => {
    const { user } = await abrir('/')
    await user.click(screen.getByRole('button', { name: 'Alterar tema' }))
    const temas = ['Preto', 'Grafite', 'Claro'].map((n) => screen.getByRole('radio', { name: n }))
    const tintas = ['Âmbar', 'Ametista', 'Esmeralda', 'Rubi', 'Safira', 'Aço'].map((n) => screen.getByRole('radio', { name: n }))
    expect([temas.length, tintas.length]).toEqual([3, 6])
  })
  it('escolher "Claro" aplica o tema na página', async () => {
    const { user } = await abrir('/')
    await user.click(screen.getByRole('button', { name: 'Alterar tema' }))
    await user.click(screen.getByRole('radio', { name: 'Claro' }))
    expect(document.documentElement.dataset.theme).toBe('claro')
  })
  it('a escolha fica salva no aparelho', async () => {
    const { user } = await abrir('/')
    await user.click(screen.getByRole('button', { name: 'Alterar tema' }))
    await user.click(screen.getByRole('radio', { name: 'Safira' }))
    expect(JSON.parse(localStorage.getItem('cwl-tema') ?? '{}')).toMatchObject({ ink: 'safira' })
  })
})
