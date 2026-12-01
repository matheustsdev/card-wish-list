// E2E: busca e importação (Tarefa 06).
import type { Page } from '@playwright/test'
import { banco, contarGravacoes, expect, simularBusca, test, titulo, vazio } from './apoio.ts'
import { extras } from './fixtures/catalogo.ts'
import { ids } from './fixtures/seed.ts'

const moana = extras[1]

async function buscar(page: Page, termo: string) {
  await page.getByRole('button', { name: 'Buscar carta por nome' }).click()
  const dlg = page.getByRole('dialog', { name: 'Adicionar carta' })
  await dlg.getByRole('searchbox', { name: 'Nome da carta' }).fill(termo)
  return dlg
}
const resultado = (dlg: ReturnType<Page['getByRole']>, nome: string) => dlg.getByRole('listitem').filter({ hasText: nome })

// E2E-06
test.describe('E2E-06 Busca por nome', () => {
  test('mostra imagem, nome, versão, coleção e custo', async ({ page }) => {
    await page.goto('/')
    const r = resultado(await buscar(page, 'Moana'), 'Moana')
    await expect(r).toContainText('Of Motunui · The First Chapter')
    await expect(r).toContainText('custo 5')
    await expect(r.getByRole('img')).toHaveAttribute('src', moana.imagem_url)
  })
  test('adiciona ao deck escolhido, gravando a carta', async ({ page }) => {
    await page.goto('/')
    const dlg = await buscar(page, 'Moana')
    await dlg.getByRole('combobox', { name: 'Adicionar em' }).selectOption({ label: 'Testes de sábado' })
    await resultado(dlg, 'Moana').getByRole('button', { name: /Adicionar/ }).click()
    await expect(page.getByRole('status')).toContainText('adicionada')
    await expect.poll(() => banco.linhas('itens', { lista_id: 'sabado', carta_id: moana.carta_id })).toHaveLength(1)
    expect(await banco.linhas('cartas', { carta_id: moana.carta_id })).toHaveLength(1)
  })
  test('adiciona à lista escolhida', async ({ page }) => {
    await page.goto('/')
    const dlg = await buscar(page, 'Moana')
    await dlg.getByRole('combobox', { name: 'Adicionar em' }).selectOption({ label: 'Lendárias que faltam' })
    await resultado(dlg, 'Moana').getByRole('button', { name: /Adicionar/ }).click()
    await expect.poll(() => banco.linhas('itens', { lista_id: 'lendarias', carta_id: moana.carta_id })).toHaveLength(1)
  })
  test('adiciona ao pacote escolhido', async ({ page }) => {
    await page.goto('/')
    const dlg = await buscar(page, 'Moana')
    await dlg.getByRole('combobox', { name: 'Adicionar em' }).selectOption({ label: 'Só as lendárias' })
    await resultado(dlg, 'Moana').getByRole('button', { name: /Adicionar/ }).click()
    await expect.poll(() => banco.linhas('pacote_itens', { pacote_id: 'p2', carta_id: moana.carta_id })).toHaveLength(1)
  })
  test('dentro de um deck, o destino já vem como esse deck', async ({ page }) => {
    await page.goto('/lista/sabado')
    await page.getByRole('button', { name: 'Adicionar carta' }).click()
    const destino = page.getByRole('dialog', { name: 'Adicionar carta' }).getByRole('combobox', { name: 'Adicionar em' })
    await expect(destino.locator('option:checked')).toHaveText('Testes de sábado')
  })
})

// E2E-07
test('E2E-07 adicionar a mesma carta duas vezes soma a quantidade', async ({ page }) => {
  await page.goto('/lista/rubi')
  await page.getByRole('button', { name: 'Adicionar carta' }).click()
  const dlg = page.getByRole('dialog', { name: 'Adicionar carta' })
  await dlg.getByRole('searchbox', { name: 'Nome da carta' }).fill('Maui')
  const adicionar = resultado(dlg, 'Maui').getByRole('button', { name: /Adicionar/ })
  await adicionar.click()
  await adicionar.click()
  await expect.poll(async () => (await banco.linhas('itens', { lista_id: 'rubi', carta_id: ids.maui })).map((i) => i.quantidade)).toEqual([5])
})

// E2E-08
test.describe('E2E-08 Sem destino', () => {
  test.use({ dados: vazio })
  test('o botão de adicionar fica indisponível, com explicação, e nada é gravado', async ({ page }) => {
    await page.goto('/')
    const dlg = await buscar(page, 'Moana')
    await expect(resultado(dlg, 'Moana').getByRole('button', { name: /Adicionar/ })).toBeDisabled()
    await expect(dlg).toContainText(/Crie um deck, uma lista ou um pacote/)
    expect(await banco.linhas('cartas')).toHaveLength(0)
  })
})

const TEXTO = ['4 Mickey Mouse - Brave Little Tailor', '2 Elsa', '1 Carta Inexistente', '3 Outra Inexistente'].join('\n')

async function revisar(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Importar' }).click()
  const dlg = page.getByRole('dialog', { name: 'Importar deck' })
  await dlg.getByRole('textbox', { name: 'Uma carta por linha' }).fill(TEXTO)
  await dlg.getByRole('button', { name: 'Revisar' }).click()
  return dlg
}

// E2E-09
test('E2E-09 a revisão mostra encontrada, ambígua e não encontrada, e bloqueia o salvamento', async ({ page }) => {
  const dlg = await revisar(page)
  await expect(dlg.getByRole('status')).toHaveText('4 cartas encontradas. Resolva as linhas abaixo.')
  await expect(dlg.getByRole('listitem').filter({ hasText: 'Mickey Mouse' })).toHaveCount(0)
  await expect(dlg.getByRole('combobox', { name: 'Versão de Elsa' })).toHaveValue('')
  await expect(dlg.getByRole('textbox', { name: 'Corrigir Carta Inexistente' })).toBeVisible()
  await expect(dlg.getByRole('button', { name: /^Importar \d+ cartas?$/ })).toBeDisabled()
})

// E2E-10
test('E2E-10 escolher, corrigir e descartar importam exatamente o revisado, em um único lote', async ({ page }) => {
  const dlg = await revisar(page)
  await dlg.getByRole('combobox', { name: 'Versão de Elsa' }).selectOption({ label: 'Elsa - Snow Queen (The First Chapter)' })
  await dlg.getByRole('textbox', { name: 'Corrigir Carta Inexistente' }).fill('Moana')
  await dlg.getByRole('textbox', { name: 'Corrigir Carta Inexistente' }).press('Enter')
  await expect(dlg.getByRole('listitem').filter({ hasText: 'Moana' })).toContainText('encontrada')
  await dlg.getByRole('listitem').filter({ hasText: 'Outra Inexistente' }).getByRole('button', { name: 'Descartar' }).click()
  await dlg.getByRole('combobox', { name: 'Adicionar em' }).selectOption({ label: 'Novo deck' })
  await dlg.getByRole('textbox', { name: 'Nome do novo deck' }).fill('Importado')
  const salvar = dlg.getByRole('button', { name: 'Importar 7 cartas' })
  await expect(salvar).toBeEnabled()
  const gravacoes = await contarGravacoes(page, async () => {
    await salvar.click()
    await expect(titulo(page, 'Importado')).toBeVisible()
  })
  const [deck] = await banco.linhas('listas', { nome: 'Importado' })
  const itens = (await banco.linhas('itens', { lista_id: String(deck.lista_id) })).map((i) => [i.carta_id, i.quantidade]).sort()
  expect([gravacoes, itens]).toEqual([1, [[ids.mickey, 4], [extras[0].carta_id, 2], [moana.carta_id, 1]].sort()])
})

// E2E-30
test.describe('E2E-30 API da Lorcast fora do ar', () => {
  test('as listas abrem com as imagens e os dados salvos', async ({ page }) => {
    await simularBusca(page.context(), 'erro')
    await page.goto('/lista/rubi')
    await expect(titulo(page, 'Rubi e Ametista')).toBeVisible()
    const imagem = page.getByRole('button', { name: 'Ver Maui - Hero to All' }).locator('img')
    await expect.poll(() => imagem.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
  })
  test('a busca mostra o erro e "tentar de novo" funciona quando a API volta', async ({ page }) => {
    await simularBusca(page.context(), 'erro')
    await page.goto('/')
    const dlg = await buscar(page, 'Maui')
    await expect(dlg).toContainText('A busca não respondeu')
    await simularBusca(page.context(), 'ok')
    await dlg.getByRole('button', { name: 'Tentar de novo' }).click()
    await expect(resultado(dlg, 'Maui')).toBeVisible()
  })
})
