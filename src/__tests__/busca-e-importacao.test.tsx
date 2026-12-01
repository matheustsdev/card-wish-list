// Exibição: busca e importação (Tarefa 06).
import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { abrir, dialogo } from '../test/abrir.tsx'

const abrirBusca = async (caminho = '/lista/rubi', opcoes: Parameters<typeof abrir>[1] = {}) => {
  const r = await abrir(caminho, opcoes)
  await r.user.click(await screen.findByRole('button', { name: 'Buscar carta por nome' }))
  return { ...r, dlg: within(await dialogo('Adicionar carta')) }
}

/** Os resultados da busca ficam numa lista; cada um é um item. */
const resultado = async (dlg: ReturnType<typeof within>, nome: string) => {
  const itens = await dlg.findAllByRole('listitem')
  const item = itens.find((li) => li.textContent?.includes(nome))
  if (!item) throw new Error(`resultado ${nome} ausente`)
  return within(item)
}

// CT-14
describe('CT-14 Diálogo de busca', () => {
  it('tem o campo "Nome da carta" e o destino "Adicionar em"', async () => {
    const { dlg } = await abrirBusca()
    expect([dlg.getByRole('searchbox', { name: 'Nome da carta' }), dlg.getByRole('combobox', { name: 'Adicionar em' })]).toHaveLength(2)
  })
  it('o destino oferece decks, listas e pacotes, com a lista atual escolhida', async () => {
    const { dlg } = await abrirBusca()
    const destino = dlg.getByRole('combobox', { name: 'Adicionar em' })
    const grupos = within(destino).getAllByRole('group').map((g) => g.getAttribute('label'))
    expect([grupos, (destino as HTMLSelectElement).selectedOptions[0]?.textContent]).toEqual([['Decks', 'Listas', 'Pacotes'], 'Rubi e Ametista'])
  })
  it('o resultado mostra imagem, nome, versão, coleção e custo', async () => {
    const { user, dlg } = await abrirBusca()
    await user.type(dlg.getByRole('searchbox', { name: 'Nome da carta' }), 'Moana')
    const item = await resultado(dlg, 'Moana')
    const textos = [/Of Motunui · The First Chapter/, /custo 5/]
    expect([textos.every((t) => item.queryAllByText(t).length > 0), item.getAllByRole('img').length, item.getAllByRole('button', { name: /Adicionar/ }).length]).toEqual([true, 1, 1])
  })
  it('a busca sem resultado diz que nada foi encontrado', async () => {
    const { user, dlg } = await abrirBusca()
    await user.type(dlg.getByRole('searchbox', { name: 'Nome da carta' }), 'Zzzz')
    expect(await dlg.findByText(/Nenhuma carta com "Zzzz"/)).toBeInTheDocument()
  })
  it('a busca que falha mostra o erro e "Tentar de novo"', async () => {
    const { user, dlg } = await abrirBusca('/lista/rubi', { busca: 'erro' })
    await user.type(dlg.getByRole('searchbox', { name: 'Nome da carta' }), 'Maui')
    expect([await dlg.findByText(/A busca não respondeu/), dlg.getByRole('button', { name: 'Tentar de novo' })]).toHaveLength(2)
  })
  it('sem nenhum deck, lista ou pacote, "Adicionar" fica indisponível e explica o motivo', async () => {
    const vazio = { cartas: [], listas: [], itens: [], vendedores: [], ofertas: [], referencias: [], pacotes: [], pacote_itens: [], pacote_fretes: [] }
    const { user, dlg } = await abrirBusca('/', { dados: vazio })
    await user.type(dlg.getByRole('searchbox', { name: 'Nome da carta' }), 'Moana')
    const item = await resultado(dlg, 'Moana')
    expect([item.getByRole('button', { name: /Adicionar/ }).hasAttribute('disabled'), dlg.queryAllByText(/Crie um deck, uma lista ou um pacote/).length > 0]).toEqual([true, true])
  })
})

// CT-15
describe('CT-15 Revisão da importação', () => {
  const texto = '4 Mickey Mouse - Brave Little Tailor\n2 Elsa\n1 Carta Inexistente'
  const revisar = async () => {
    const r = await abrir('/')
    await r.user.click(await screen.findByRole('button', { name: 'Importar' }))
    const dlg = within(await dialogo('Importar deck'))
    return { ...r, dlg }
  }
  it('"Revisar" fica indisponível sem texto', async () => {
    const { dlg } = await revisar()
    expect(dlg.getByRole('button', { name: 'Revisar' })).toBeDisabled()
  })
  it('a linha encontrada não aparece: entra só no aviso "4 cartas encontradas"', async () => {
    const { user, dlg } = await revisar()
    await user.type(dlg.getByRole('textbox', { name: 'Uma carta por linha' }), texto)
    await user.click(dlg.getByRole('button', { name: 'Revisar' }))
    expect([await dlg.findByText('4 cartas encontradas. Resolva as linhas abaixo.'), dlg.getAllByRole('listitem').some((li) => li.textContent?.includes('Mickey'))]).toEqual([dlg.getByRole('status'), false])
  })
  it('a linha ambígua pede a versão, sem nenhuma escolhida', async () => {
    const { user, dlg } = await revisar()
    await user.type(dlg.getByRole('textbox', { name: 'Uma carta por linha' }), texto)
    await user.click(dlg.getByRole('button', { name: 'Revisar' }))
    const versao = await dlg.findByRole('combobox', { name: 'Versão de Elsa' })
    expect([dlg.queryAllByText('escolha a versão').length > 0, (versao as HTMLSelectElement).value]).toEqual([true, ''])
  })
  it('a linha não encontrada pode ser corrigida ou descartada', async () => {
    const { user, dlg } = await revisar()
    await user.type(dlg.getByRole('textbox', { name: 'Uma carta por linha' }), texto)
    await user.click(dlg.getByRole('button', { name: 'Revisar' }))
    expect([await dlg.findByRole('textbox', { name: 'Corrigir Carta Inexistente' }), dlg.getByRole('button', { name: 'Descartar' })]).toHaveLength(2)
  })
  it('o botão de importar fica bloqueado enquanto houver linha sem resolver', async () => {
    const { user, dlg } = await revisar()
    await user.type(dlg.getByRole('textbox', { name: 'Uma carta por linha' }), texto)
    await user.click(dlg.getByRole('button', { name: 'Revisar' }))
    await dlg.findByText('escolha a versão')
    expect(dlg.getByRole('button', { name: /^Importar \d+ cartas?$/ })).toBeDisabled()
  })
})
