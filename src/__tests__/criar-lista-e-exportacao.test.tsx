// Exibição: criar lista a partir do deck (Tarefa 09) e gerar imagem (Tarefa 10).
import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { abrir, dialogo } from '../test/abrir.tsx'

// CT-20
describe('CT-20 Modal "Criar lista"', () => {
  const abrirModal = async () => {
    const r = await abrir('/lista/rubi')
    await r.user.click(await screen.findByRole('button', { name: 'Criar lista' }))
    return { ...r, dlg: within(await dialogo('Criar lista')) }
  }
  it('sugere o nome "Faltam: Rubi e Ametista"', async () => {
    const { dlg } = await abrirModal()
    expect(dlg.getByRole('textbox', { name: 'Nome da lista' })).toHaveValue('Faltam: Rubi e Ametista')
  })
  it('"Só as cartas que faltam" vem marcada, com 11 cartas', async () => {
    const { dlg } = await abrirModal()
    const faltam = dlg.getByRole('radio', { name: /Só as cartas que faltam/ })
    expect([(faltam as HTMLInputElement).checked, dlg.queryAllByText('11 cartas').length > 0]).toEqual([true, true])
  })
  it('"Todas as cartas do deck" mostra 24 cartas', async () => {
    const { dlg } = await abrirModal()
    expect([dlg.getByRole('radio', { name: /Todas as cartas do deck/ }), dlg.getByText('24 cartas')]).toHaveLength(2)
  })
  it('o botão diz quantas cartas a lista terá', async () => {
    const { dlg } = await abrirModal()
    expect(dlg.getByRole('button', { name: 'Criar lista com 11 cartas' })).toBeEnabled()
  })
  it('trocar para "Todas" atualiza o botão e o nome sugerido', async () => {
    const { user, dlg } = await abrirModal()
    await user.click(dlg.getByRole('radio', { name: /Todas as cartas do deck/ }))
    expect([dlg.queryAllByRole('button', { name: 'Criar lista com 24 cartas' }).length, (dlg.getByRole('textbox', { name: 'Nome da lista' }) as HTMLInputElement).value]).toEqual([1, 'Todas: Rubi e Ametista'])
  })
  it('em deck completo, "Só as cartas que faltam" fica indisponível e "Todas" vem marcada', async () => {
    const { user } = await abrir('/lista/sabado')
    await user.click(await screen.findByRole('button', { name: 'Criar lista' }))
    const dlg = within(await dialogo('Criar lista'))
    const [faltam, todas] = [/Só as cartas que faltam/, /Todas as cartas do deck/].map((n) => dlg.getByRole('radio', { name: n }) as HTMLInputElement)
    expect([faltam.disabled, todas.checked]).toEqual([true, true])
  })
})

// CT-21
describe('CT-21 Diálogo "Gerar imagem"', () => {
  const abrirExportar = async () => {
    const r = await abrir('/lista/rubi')
    await r.user.click(await screen.findByRole('button', { name: 'Exportar imagem' }))
    return { ...r, dlg: within(await dialogo('Gerar imagem')) }
  }
  it('começa com 8 colunas', async () => {
    const { dlg } = await abrirExportar()
    expect(dlg.getByRole('group', { name: 'Colunas da grade' })).toHaveTextContent(/8/)
  })
  it('tem "Menos colunas" e "Mais colunas"', async () => {
    const { dlg } = await abrirExportar()
    expect([dlg.getByRole('button', { name: 'Menos colunas' }), dlg.getByRole('button', { name: 'Mais colunas' })]).toHaveLength(2)
  })
  it('"Mais colunas" para em 12 e fica indisponível', async () => {
    const { user, dlg } = await abrirExportar()
    const mais = dlg.getByRole('button', { name: 'Mais colunas' })
    for (let n = 0; n < 6; n++) await user.click(mais)
    expect([dlg.getByRole('group', { name: 'Colunas da grade' }).textContent, mais.hasAttribute('disabled')]).toEqual([expect.stringContaining('12'), true])
  })
  it('mostra a prévia da imagem', async () => {
    const { dlg } = await abrirExportar()
    expect(dlg.getByRole('img', { name: /Prévia da imagem/ })).toBeInTheDocument()
  })
  it('tem "Baixar PNG" e "Copiar imagem"', async () => {
    const { dlg } = await abrirExportar()
    expect([dlg.getByRole('button', { name: 'Baixar PNG' }), dlg.getByRole('button', { name: 'Copiar imagem' })]).toHaveLength(2)
  })
})
