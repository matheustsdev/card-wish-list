// E2E: Decks e listas (Tarefa 05).
import { banco, confirmar, contarGravacoes, expect, linhaCom, navegar, prepararRede, test, titulo, vazio } from './apoio.ts'
import { ids } from './fixtures/seed.ts'

const estatistica = (page: import('@playwright/test').Page, rotulo: string) =>
  page.getByText(rotulo, { exact: true }).locator('..')

// E2E-01
test('E2E-01 / abre em Decks com total, obtidas e faltam de cada deck', async ({ page }, info) => {
  await page.goto('/')
  await expect(titulo(page, 'Decks')).toBeVisible()
  const rubi = linhaCom(page, 'Rubi e Ametista')
  await expect(rubi).toContainText('13 de 24 obtidas')
  if (info.project.name === 'desktop') {
    await expect(rubi.getByRole('cell')).toHaveText([/Rubi e Ametista/, '24', /13 de 24 obtidas/, '11', /1\.202,00/])
  } else {
    await expect(rubi).toContainText('faltam 11')
  }
})

// E2E-02
test.describe('E2E-02 Listas', () => {
  test('mostra total, deck de origem e cartas sem oferta', async ({ page }, info) => {
    await page.goto('/listas')
    const l = linhaCom(page, 'Lendárias que faltam')
    await expect(l).toContainText('de Rubi e Ametista')
    if (info.project.name === 'desktop') await expect(l.getByRole('cell')).toHaveText([/Lendárias/, '4', '0', /920,00/])
    else await expect(l).toContainText('4 cartas')
  })
  test('lista cujo deck foi apagado mostra "Sem deck de origem"', async ({ page }) => {
    await banco.executar("delete from listas where lista_id = 'rubi'")
    await page.goto('/listas')
    await expect(linhaCom(page, 'Lendárias que faltam')).toContainText('Sem deck de origem')
  })
})

// E2E-03
test.describe('E2E-03 Criar deck e lista vazios', () => {
  test('o deck criado continua lá depois de recarregar e está no banco', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Novo deck' }).click()
    const dlg = page.getByRole('dialog', { name: 'Novo deck' })
    await dlg.getByRole('textbox', { name: 'Nome' }).fill('Aço e Safira')
    await dlg.getByRole('button', { name: 'Criar deck' }).click()
    await expect(titulo(page, 'Aço e Safira')).toBeVisible()
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Aço e Safira' })).toBeVisible()
    expect(await banco.linhas('listas', { nome: 'Aço e Safira', tipo: 'deck' })).toHaveLength(1)
  })
  test('a lista criada continua lá depois de recarregar e está no banco', async ({ page }) => {
    await page.goto('/listas')
    await page.getByRole('button', { name: 'Nova lista' }).click()
    const dlg = page.getByRole('dialog', { name: 'Nova lista' })
    await dlg.getByRole('textbox', { name: 'Nome' }).fill('Para trocar')
    await dlg.getByRole('button', { name: 'Criar lista' }).click()
    await expect(titulo(page, 'Para trocar')).toBeVisible()
    await page.goto('/listas')
    await expect(page.getByRole('link', { name: 'Para trocar' })).toBeVisible()
    const [lista] = await banco.linhas('listas', { nome: 'Para trocar' })
    expect(lista.tipo).not.toBe('deck')
  })
  test('nome vazio não cria nada', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Novo deck' }).click()
    const dlg = page.getByRole('dialog', { name: 'Novo deck' })
    await dlg.getByRole('textbox', { name: 'Nome' }).fill('   ')
    await dlg.getByRole('button', { name: 'Criar deck' }).click()
    await expect(dlg).toBeVisible()
    expect(await banco.linhas('listas')).toHaveLength(3)
  })
})

// E2E-04
test.describe('E2E-04 Atualizar', () => {
  test('renomear persiste depois de recarregar', async ({ page }) => {
    await page.goto('/lista/rubi')
    await page.getByRole('button', { name: 'Editar' }).click()
    const dlg = page.getByRole('dialog', { name: 'Editar deck' })
    await dlg.getByRole('textbox', { name: 'Nome' }).fill('Rubi e Ametista v2')
    await dlg.getByRole('button', { name: 'Salvar' }).click()
    await expect(titulo(page, 'Rubi e Ametista v2')).toBeVisible()
    await page.reload()
    await expect(titulo(page, 'Rubi e Ametista v2')).toBeVisible()
  })
  test('alterar a quantidade persiste depois de recarregar', async ({ page }) => {
    await page.goto('/lista/rubi')
    await page.getByRole('button', { name: 'Tabela' }).click()
    await page.getByRole('button', { name: 'Aumentar quantidade de Maui' }).click()
    await expect(linhaCom(page, 'Maui')).toContainText('4')
    await expect.poll(async () => (await banco.linhas('itens', { lista_id: 'rubi', carta_id: ids.maui }))[0].quantidade).toBe(4)
    await page.reload()
    await page.getByRole('button', { name: 'Tabela' }).click()
    await expect(linhaCom(page, 'Maui').locator('output')).toHaveText('4')
  })
  test('remover carta persiste depois de recarregar', async ({ page }) => {
    await page.goto('/lista/rubi')
    await page.getByRole('button', { name: 'Ver Maui - Hero to All' }).click()
    await page.getByRole('dialog', { name: 'Maui - Hero to All' }).getByRole('button', { name: 'Remover de Rubi e Ametista' }).click()
    await confirmar(page, 'Maui', 'Remover')
    await expect(page.getByRole('button', { name: 'Ver Maui - Hero to All' })).toHaveCount(0)
    await page.reload()
    await expect(titulo(page, 'Rubi e Ametista')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Ver Maui - Hero to All' })).toHaveCount(0)
  })
})

// E2E-05
test.describe('E2E-05 Apagar', () => {
  const pedirParaApagar = async (page: import('@playwright/test').Page) => {
    await page.goto('/lista/rubi')
    await page.getByRole('button', { name: 'Editar' }).click()
    await page.getByRole('dialog', { name: 'Editar deck' }).getByRole('button', { name: 'Apagar deck' }).click()
  }
  test('pede confirmação citando o nome, e cancelar mantém o deck', async ({ page }) => {
    await pedirParaApagar(page)
    await confirmar(page, 'Rubi e Ametista', 'Cancelar')
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Rubi e Ametista' })).toBeVisible()
  })
  test('confirmar apaga o deck e mantém as listas criadas dele', async ({ page }) => {
    await pedirParaApagar(page)
    await confirmar(page, 'Rubi e Ametista', 'Apagar')
    await expect(titulo(page, 'Decks')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Rubi e Ametista' })).toHaveCount(0)
    await navegar(page, 'Listas')
    await expect(linhaCom(page, 'Lendárias que faltam')).toContainText('Sem deck de origem')
  })
})

// E2E-11
test.describe('E2E-11 Grade, tabela e filtros', () => {
  test('o deck alterna entre grade e tabela', async ({ page }) => {
    await page.goto('/lista/rubi')
    await expect(page.getByRole('button', { name: /^Ver / })).toHaveCount(9)
    await page.getByRole('button', { name: 'Tabela' }).click()
    await expect(page.getByRole('table')).toBeVisible()
    await expect(page.getByRole('row')).toHaveCount(10)
  })
  test('a lista alterna entre grade e tabela', async ({ page }) => {
    await page.goto('/lista/lendarias')
    await expect(page.getByRole('button', { name: /^Ver / })).toHaveCount(3)
    await page.getByRole('button', { name: 'Tabela' }).click()
    await expect(page.getByRole('row')).toHaveCount(4)
  })
  test('os filtros com contagem existem só nos decks', async ({ page }) => {
    await page.goto('/lista/rubi')
    await page.getByRole('tab', { name: 'Faltam (11)' }).click()
    await expect(page.getByRole('button', { name: /^Ver / })).toHaveCount(7)
    await page.goto('/lista/lendarias')
    await expect(titulo(page, 'Lendárias que faltam')).toBeVisible()
    await expect(page.getByRole('tab')).toHaveCount(0)
  })
})

// E2E-12
test('E2E-12 marcar obtidas atualiza os totais sem recarregar e persiste', async ({ page }) => {
  await page.goto('/lista/rubi')
  await page.getByRole('button', { name: 'Maui: marcar 2 de 3 obtidas' }).click()
  await expect(estatistica(page, 'Obtidas')).toContainText('14')
  await expect(estatistica(page, 'Faltam')).toContainText('10')
  await expect.poll(async () => (await banco.linhas('itens', { lista_id: 'rubi', carta_id: ids.maui }))[0].obtidas).toBe(2)
  await page.reload()
  await expect(estatistica(page, 'Obtidas')).toContainText('14')
})

// E2E-13
test('E2E-13 cartas incompletas têm destaque diferente das completas', async ({ page }) => {
  await page.goto('/lista/rubi')
  const aparencia = (nome: string) => page.getByRole('button', { name: `Ver ${nome}` }).locator('xpath=ancestor::*[@data-estado][1]').evaluate((el) => {
    const s = getComputedStyle(el)
    const img = el.querySelector('img')
    const si = img ? getComputedStyle(img) : null
    return [s.opacity, s.borderColor, s.outlineStyle, s.boxShadow, s.backgroundColor, si?.opacity, si?.filter].join('|')
  })
  const completa = await aparencia('Mickey Mouse - Brave Little Tailor')
  expect(await aparencia('Maui - Hero to All')).not.toBe(completa)
  expect(await aparencia('Be Prepared')).not.toBe(completa)
})

// E2E-32
test('E2E-32 falha de gravação desfaz, avisa e "tentar de novo" grava quando o serviço volta', async ({ page }) => {
  await page.goto('/lista/rubi')
  await page.route('**/api/gravar', (route) => route.fulfill({ status: 503, json: { ok: false } }))
  await page.getByRole('button', { name: 'Maui: marcar 2 de 3 obtidas' }).click()
  const aviso = page.getByRole('alert')
  await expect(aviso).toBeVisible()
  await expect(estatistica(page, 'Obtidas')).toContainText('13')
  await page.unroute('**/api/gravar')
  await aviso.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(estatistica(page, 'Obtidas')).toContainText('14')
  await expect.poll(async () => (await banco.linhas('itens', { lista_id: 'rubi', carta_id: ids.maui }))[0].obtidas).toBe(2)
})

// E2E-33
test.describe('E2E-33 Cliques rápidos', () => {
  test('em obtidas, o banco termina com o último valor', async ({ page }) => {
    await page.goto('/lista/rubi')
    const marcar = (n: number) => page.getByRole('button', { name: `Maui: marcar ${n} de 3 obtidas` }).click()
    await marcar(3) // 3
    await marcar(3) // de novo no mesmo: 2
    await marcar(1) // 1
    await marcar(2) // 2
    await expect.poll(async () => (await banco.linhas('itens', { lista_id: 'rubi', carta_id: ids.maui }))[0].obtidas).toBe(2)
  })
  test('em quantidade, o banco termina com o último valor', async ({ page }) => {
    await page.goto('/lista/rubi')
    await page.getByRole('button', { name: 'Tabela' }).click()
    const mais = page.getByRole('button', { name: 'Aumentar quantidade de Maui' })
    for (let n = 0; n < 5; n++) await mais.click()
    await expect.poll(async () => (await banco.linhas('itens', { lista_id: 'rubi', carta_id: ids.maui }))[0].quantidade).toBe(8)
  })
})

// E2E-34
test('E2E-34 alteração em um navegador aparece em outro ao recarregar', async ({ page, browser }, info) => {
  test.skip(info.project.name !== 'desktop', 'Só desktop')
  const outro = await browser.newContext({ baseURL: info.project.use.baseURL })
  await prepararRede(outro)
  const segunda = await outro.newPage()
  await segunda.goto('/lista/rubi')
  await expect(estatistica(segunda, 'Obtidas')).toContainText('13')
  await page.goto('/lista/rubi')
  await page.getByRole('button', { name: 'Maui: marcar 2 de 3 obtidas' }).click()
  await expect.poll(async () => (await banco.linhas('itens', { lista_id: 'rubi', carta_id: ids.maui }))[0].obtidas).toBe(2)
  await segunda.reload()
  await expect(estatistica(segunda, 'Obtidas')).toContainText('14')
  await outro.close()
})

// E2E-39
test.describe('E2E-39 Primeiro uso', () => {
  test.use({ dados: vazio })
  test('com o banco vazio, Decks mostra "Nenhum deck ainda" com o botão de criar', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText(/Nenhum deck ainda/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Novo deck' })).toBeVisible()
  })
  test('o primeiro deck aparece sem recarregar a página', async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => { (window as Window & { marcador?: number }).marcador = 1 })
    const gravacoes = await contarGravacoes(page, async () => {
      await page.getByRole('button', { name: 'Novo deck' }).click()
      const dlg = page.getByRole('dialog', { name: 'Novo deck' })
      await dlg.getByRole('textbox', { name: 'Nome' }).fill('Primeiro')
      await dlg.getByRole('button', { name: 'Criar deck' }).click()
      await expect(titulo(page, 'Primeiro')).toBeVisible()
    })
    await navegar(page, 'Decks')
    await expect(page.getByRole('link', { name: 'Primeiro' })).toBeVisible()
    expect([gravacoes, await page.evaluate(() => (window as Window & { marcador?: number }).marcador)]).toEqual([1, 1])
  })
})
