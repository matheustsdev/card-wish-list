// E2E: criar lista a partir de um deck (Tarefa 09).
import { banco, expect, test, titulo } from './apoio.ts'
import { ids } from './fixtures/seed.ts'

// E2E-21
test.describe('E2E-21 Modal "Criar lista"', () => {
  test('abre com "Só as cartas que faltam" marcada e nome alterável', async ({ page }) => {
    await page.goto('/lista/rubi')
    await page.getByRole('button', { name: 'Criar lista' }).click()
    const dlg = page.getByRole('dialog', { name: 'Criar lista' })
    await expect(dlg.getByRole('radio', { name: /Só as cartas que faltam/ })).toBeChecked()
    await dlg.getByRole('textbox', { name: 'Nome da lista' }).fill('Compras de novembro')
    await dlg.getByRole('button', { name: 'Criar lista com 11 cartas' }).click()
    await expect(titulo(page, 'Compras de novembro')).toBeVisible()
    const [lista] = await banco.linhas('listas', { nome: 'Compras de novembro' })
    const itens = await banco.linhas('itens', { lista_id: String(lista.lista_id) })
    expect([lista.origem_lista_id, itens.reduce((a, i) => a + Number(i.quantidade), 0)]).toEqual(['rubi', 11])
  })
  test('em deck completo, "Só as cartas que faltam" fica indisponível e "Todas" vem marcada', async ({ page }) => {
    await page.goto('/lista/sabado')
    await page.getByRole('button', { name: 'Criar lista' }).click()
    const dlg = page.getByRole('dialog', { name: 'Criar lista' })
    await expect(dlg.getByRole('radio', { name: /Só as cartas que faltam/ })).toBeDisabled()
    await expect(dlg.getByRole('radio', { name: /Todas as cartas do deck/ })).toBeChecked()
  })
})

// E2E-22
test('E2E-22 selecionar cartas abre o modal com "Cartas selecionadas" e as quantidades certas', async ({ page }) => {
  await page.goto('/lista/rubi')
  await page.getByRole('button', { name: 'Selecionar cartas' }).click()
  await page.getByRole('checkbox', { name: 'Selecionar Maui - Hero to All' }).check()
  await page.getByRole('checkbox', { name: 'Selecionar Mickey Mouse - Brave Little Tailor' }).check()
  await expect(page.getByText('2 cartas selecionadas')).toBeVisible()
  await page.getByRole('button', { name: 'Criar lista' }).last().click()
  const dlg = page.getByRole('dialog', { name: 'Criar lista' })
  await expect(dlg.getByRole('radio', { name: /Cartas selecionadas/ })).toBeChecked()
  await dlg.getByRole('button', { name: 'Criar lista com 4 cartas' }).click()
  await expect(titulo(page, /Seleção: Rubi e Ametista/)).toBeVisible()
  const [lista] = await banco.linhas('listas', { nome: 'Seleção: Rubi e Ametista' })
  const itens = (await banco.linhas('itens', { lista_id: String(lista.lista_id) })).map((i) => [i.carta_id, i.quantidade]).sort()
  expect(itens).toEqual([[ids.maui, 2], [ids.mickey, 2]].sort())
})

// E2E-23
test('E2E-23 a lista mostra o deck de origem e não muda quando o deck muda', async ({ page }) => {
  await page.goto('/lista/lendarias')
  await expect(page.getByRole('link', { name: 'Rubi e Ametista' })).toHaveAttribute('href', '/lista/rubi')
  await page.getByRole('link', { name: 'Rubi e Ametista' }).click()
  await expect(titulo(page, 'Rubi e Ametista')).toBeVisible()
  await page.getByRole('button', { name: 'Elsa: marcar 1 de 1 obtidas' }).click()
  await expect.poll(async () => (await banco.linhas('itens', { lista_id: 'rubi', carta_id: ids.elsa }))[0].obtidas).toBe(1)
  await page.goto('/lista/lendarias')
  await expect(page.getByRole('button', { name: 'Ver Elsa - Spirit of Winter' })).toBeVisible()
  expect((await banco.linhas('itens', { lista_id: 'lendarias', carta_id: ids.elsa }))[0].quantidade).toBe(1)
})
