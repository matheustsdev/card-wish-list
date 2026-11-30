// E2E: vendedores e referências (Tarefa 07) e comparação (Tarefa 08).
import type { Page } from '@playwright/test'
import { banco, confirmar, expect, linhaCom, reais, test, titulo } from './apoio.ts'
import { extras } from './fixtures/catalogo.ts'
import { ids } from './fixtures/seed.ts'

// E2E-14
test.describe('E2E-14 Vendedores', () => {
  test('criar vendedor com frete padrão vazio', async ({ page }) => {
    await page.goto('/vendedores')
    await page.getByRole('button', { name: 'Novo vendedor' }).click()
    const dlg = page.getByRole('dialog', { name: 'Novo vendedor' })
    await dlg.getByRole('textbox', { name: 'Nome' }).fill('Loja da Esquina')
    await dlg.getByRole('textbox', { name: 'Frete padrão (R$)' }).fill('')
    await dlg.getByRole('button', { name: 'Salvar' }).click()
    await expect(linhaCom(page, 'Loja da Esquina')).toContainText('—')
    await expect.poll(async () => (await banco.linhas('vendedores', { nome: 'Loja da Esquina' })).map((v) => v.frete_padrao_centavos)).toEqual([null])
  })
  test('editar o nome e o frete', async ({ page }) => {
    await page.goto('/vendedores')
    await linhaCom(page, 'Empório Arcano').getByRole('button', { name: 'Editar' }).click()
    const dlg = page.getByRole('dialog', { name: 'Editar vendedor' })
    await dlg.getByRole('textbox', { name: 'Nome' }).fill('Empório Arcano Centro')
    await dlg.getByRole('textbox', { name: 'Frete padrão (R$)' }).fill('15,00')
    await dlg.getByRole('button', { name: 'Salvar' }).click()
    await expect(linhaCom(page, 'Empório Arcano Centro')).toBeVisible()
    await expect.poll(async () => (await banco.linhas('vendedores', { vendedor_id: 'emporio' }))[0].frete_padrao_centavos).toBe(1500)
  })
  test('apagar cita quantas ofertas somem e remove ofertas e fretes de pacote', async ({ page }) => {
    await banco.executar("insert into pacote_fretes values ('p1', 'bazar', 900)")
    await page.goto('/vendedores')
    await linhaCom(page, 'Bazar do Capitão').getByRole('button', { name: 'Editar' }).click()
    await page.getByRole('dialog', { name: 'Editar vendedor' }).getByRole('button', { name: 'Apagar vendedor' }).click()
    await confirmar(page, /Bazar do Capitão.*7 ofertas/, 'Apagar')
    await expect(linhaCom(page, 'Bazar do Capitão')).toHaveCount(0)
    await expect.poll(async () => [(await banco.linhas('ofertas', { vendedor_id: 'bazar' })).length, (await banco.linhas('pacote_fretes', { vendedor_id: 'bazar' })).length]).toEqual([0, 0])
  })
})

const dialogoDaCarta = async (page: Page, caminho: string, nome: string) => {
  await page.goto(caminho)
  await page.getByRole('button', { name: `Ver ${nome}` }).click()
  return page.getByRole('dialog', { name: nome })
}

// E2E-15
test.describe('E2E-15 Ofertas', () => {
  const elsa = 'Elsa - Spirit of Winter'
  const registrar = async (dlg: ReturnType<Page['getByRole']>, vendedor: string, valor: string, disponivel: string) => {
    await dlg.getByRole('combobox', { name: 'Local' }).selectOption({ label: vendedor })
    await dlg.getByRole('textbox', { name: 'Valor (R$)' }).fill(valor)
    await dlg.getByRole('spinbutton', { name: 'Disponível' }).fill(disponivel)
    await dlg.getByRole('button', { name: 'Salvar oferta' }).click()
  }
  test('registra ofertas de dois vendedores para a mesma carta', async ({ page }) => {
    await banco.executar('delete from ofertas where carta_id = $1', [ids.elsa])
    const dlg = await dialogoDaCarta(page, '/lista/rubi', elsa)
    await registrar(dlg, 'Grupo de trocas do bairro', '250,00', '1')
    await registrar(dlg, 'Bazar do Capitão', '255,00', '2')
    await expect(dlg.getByRole('button', { name: /^Remover oferta de / })).toHaveCount(2)
    await expect.poll(async () => (await banco.linhas('ofertas', { carta_id: ids.elsa })).length).toBe(2)
  })
  test('nova oferta do mesmo vendedor substitui a anterior', async ({ page }) => {
    const dlg = await dialogoDaCarta(page, '/lista/rubi', elsa)
    await registrar(dlg, 'Bazar do Capitão', '240,00', '1')
    await expect(dlg.getByRole('button', { name: 'Remover oferta de Bazar do Capitão' })).toHaveCount(1)
    await expect(dlg).toContainText(reais('240,00'))
    await expect.poll(async () => (await banco.linhas('ofertas', { carta_id: ids.elsa, vendedor_id: 'bazar' })).map((o) => o.valor_centavos)).toEqual([24000])
  })
  test('remover a oferta', async ({ page }) => {
    const dlg = await dialogoDaCarta(page, '/lista/rubi', elsa)
    await dlg.getByRole('button', { name: 'Remover oferta de Bazar do Capitão' }).click()
    await expect(dlg.getByRole('button', { name: 'Remover oferta de Bazar do Capitão' })).toHaveCount(0)
    await expect.poll(async () => (await banco.linhas('ofertas', { carta_id: ids.elsa, vendedor_id: 'bazar' })).length).toBe(0)
  })
  test('valor inválido mostra aviso e não grava', async ({ page }) => {
    const dlg = await dialogoDaCarta(page, '/lista/rubi', elsa)
    await registrar(dlg, 'Grupo de trocas do bairro', 'abc', '1')
    await expect(page.getByText(/Informe um valor válido, como 12,50/)).toBeVisible()
    expect(await banco.linhas('ofertas', { carta_id: ids.elsa, vendedor_id: 'grupo' })).toHaveLength(0)
  })
  test('o campo se chama "Disponível", e não "Quero"', async ({ page }) => {
    const dlg = await dialogoDaCarta(page, '/lista/rubi', elsa)
    await expect(dlg.getByRole('spinbutton', { name: 'Disponível' })).toBeVisible()
    await expect(dlg.getByLabel('Quero')).toHaveCount(0)
  })
  test('sem vendedores, o formulário aponta para o cadastro', async ({ page }) => {
    await banco.executar('delete from vendedores')
    const dlg = await dialogoDaCarta(page, '/lista/rubi', elsa)
    await expect(dlg.getByRole('button', { name: 'Salvar oferta' })).toHaveCount(0)
    await expect(dlg.getByRole('link', { name: /Cadastre um vendedor/ })).toHaveAttribute('href', '/vendedores')
  })
})

// E2E-16
test.describe('E2E-16 Referências', () => {
  const campo = (page: Page, nome: string) => page.getByRole('textbox', { name: `Valor de referência de ${nome}` })
  test('filtrar por nome', async ({ page }) => {
    await page.goto('/referencias')
    await page.getByRole('searchbox', { name: 'Filtrar por nome' }).fill('mick')
    await expect(page.getByRole('textbox', { name: /^Valor de referência de / })).toHaveCount(1)
  })
  test('definir valor grava a data e a hora atuais', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-05T15:30:00-03:00'))
    await page.goto('/referencias')
    await campo(page, 'Mickey Mouse - Brave Little Tailor').fill('160,00')
    await campo(page, 'Mickey Mouse - Brave Little Tailor').press('Enter')
    await expect(linhaCom(page, 'Mickey Mouse')).toContainText('05/11/2026 às 15:30')
    await expect.poll(async () => (await banco.linhas('referencias', { carta_id: ids.mickey }))[0].valor_centavos).toBe(16000)
  })
  test('salvar o mesmo valor mantém a data', async ({ page }) => {
    await page.goto('/referencias')
    await campo(page, 'Mickey Mouse - Brave Little Tailor').fill('150,00')
    await campo(page, 'Mickey Mouse - Brave Little Tailor').press('Enter')
    await expect(linhaCom(page, 'Mickey Mouse')).toContainText('28/10/2026 às 19:12')
    const [ref] = await banco.linhas('referencias', { carta_id: ids.mickey })
    expect(new Date(String(ref.alterado_em)).getTime()).toBe(new Date('2026-10-28T19:12-03:00').getTime())
  })
  test('a lista inclui cartas que só estão em pacotes', async ({ page }) => {
    const moana = extras[1]
    await banco.executar('insert into cartas values ($1, $2, $3, $4, $5, $6, $7, $8)', [moana.carta_id, moana.nome, moana.versao, moana.colecao, moana.numero, moana.custo, moana.tinta, moana.imagem_url])
    await banco.executar("insert into pacote_itens values ('p2', $1, 1)", [moana.carta_id])
    await page.goto('/referencias')
    await expect(campo(page, 'Moana - Of Motunui')).toBeVisible()
  })
})

// E2E-17
test('E2E-17 a matriz mostra a diferença em valor e em percentual', async ({ page }) => {
  await page.goto('/comparar')
  const celula = linhaCom(page, /^Maui/).getByRole('cell').nth(2) // Carta, Referência, Bazar
  await expect(celula).toContainText(reais('31,00'))
  await expect(celula).toContainText(/[−-]R\$\s4,00/)
  await expect(celula).toContainText(/[−-]11,4%/)
})

// E2E-18
test.describe('E2E-18 Pacotes', () => {
  const novoPacote = async (page: Page, nome: string, origem: string) => {
    await page.goto('/comparar')
    await page.getByRole('button', { name: 'Novo pacote' }).click()
    const dlg = page.getByRole('dialog', { name: 'Novo pacote' })
    await dlg.getByRole('textbox', { name: 'Nome' }).fill(nome)
    await dlg.getByRole('combobox', { name: 'Cartas iniciais' }).selectOption({ label: origem })
    await dlg.getByRole('button', { name: 'Criar pacote' }).click()
    await expect(page.getByRole('tab', { name: nome })).toHaveAttribute('aria-selected', 'true')
  }
  test('criado de um deck, traz o que falta: 11 cartas', async ({ page }) => {
    await novoPacote(page, 'Do deck', 'O que falta em Rubi e Ametista')
    await expect(page.getByRole('heading', { name: '11 cartas no pacote' })).toBeVisible()
  })
  test('criado de uma lista, traz tudo dela: 4 cartas', async ({ page }) => {
    await novoPacote(page, 'Da lista', 'Tudo de Lendárias que faltam')
    await expect(page.getByRole('heading', { name: '4 cartas no pacote' })).toBeVisible()
  })
  test('os totais do seed e o mais barato conferem', async ({ page }) => {
    await page.goto('/comparar')
    await expect(linhaCom(page, /^Total/)).toContainText(reais('1.227,00'))
    await expect(linhaCom(page, /^Total/)).toContainText(reais('1.139,00'))
    await expect(linhaCom(page, /^Total/)).toContainText(reais('1.307,00'))
    await expect(page.getByText('Mais barato, frete incluso').locator('..')).toContainText('Bazar do Capitão')
  })
  test('adicionar carta ao pacote', async ({ page }) => {
    await page.goto('/comparar')
    await page.getByRole('button', { name: 'Adicionar carta' }).click()
    const dlg = page.getByRole('dialog', { name: 'Adicionar carta' })
    await expect(dlg.getByRole('combobox', { name: 'Adicionar em' }).locator('option:checked')).toHaveText('Tudo que falta no Rubi e Ametista')
    await dlg.getByRole('searchbox', { name: 'Nome da carta' }).fill('Moana')
    await dlg.getByRole('listitem').filter({ hasText: 'Moana' }).getByRole('button', { name: /Adicionar/ }).click()
    await expect.poll(async () => (await banco.linhas('pacote_itens', { pacote_id: 'p1' })).length).toBe(8)
  })
  test('apagar pede confirmação citando o nome', async ({ page }) => {
    await page.goto('/comparar')
    await page.getByRole('button', { name: 'Apagar pacote' }).click()
    await confirmar(page, 'Tudo que falta no Rubi e Ametista', 'Apagar')
    await expect(page.getByRole('tab', { name: 'Tudo que falta no Rubi e Ametista' })).toHaveCount(0)
    await expect.poll(async () => (await banco.linhas('pacotes', { pacote_id: 'p1' })).length).toBe(0)
  })
})

// E2E-19
test('E2E-19 editar os fretes muda os totais e persiste', async ({ page }) => {
  await page.goto('/comparar')
  await page.getByRole('textbox', { name: 'Frete de Bazar do Capitão' }).fill('0')
  await page.getByRole('textbox', { name: 'Frete de Bazar do Capitão' }).press('Enter')
  await page.getByRole('textbox', { name: 'Frete da referência' }).fill('30,00')
  await page.getByRole('textbox', { name: 'Frete da referência' }).press('Enter')
  await expect(linhaCom(page, /^Total/)).toContainText(reais('1.120,50'))
  await expect(linhaCom(page, /^Total/)).toContainText(reais('1.232,00'))
  await expect.poll(async () => (await banco.linhas('pacote_fretes', { pacote_id: 'p1', vendedor_id: 'bazar' })).map((f) => f.frete_centavos)).toEqual([0])
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Frete da referência' })).toHaveValue('30,00')
  await expect(linhaCom(page, /^Total/)).toContainText(reais('1.120,50'))
})

// E2E-20
test.describe('E2E-20 Cobertura', () => {
  test('o Grupo aparece com "4 de 11" e "só 1 de 2", sem destaque de mais barato', async ({ page }) => {
    await page.goto('/comparar')
    await expect(linhaCom(page, /^Cobertura/)).toContainText('4 de 11')
    await expect(linhaCom(page, /^Friends on the Other Side/)).toContainText('só 1 de 2')
    await expect(page.getByText('Mais barato, frete incluso').locator('..')).not.toContainText('Grupo de trocas do bairro')
  })
  test('sem vendedor completo, a tela diz que nenhum cobre o pacote', async ({ page }) => {
    await banco.executar('delete from ofertas where carta_id = $1', [ids.elsa])
    await page.goto('/comparar')
    await expect(page.getByText('Nenhum vendedor cobre o pacote inteiro')).toBeVisible()
    await expect(titulo(page, 'Comparar preços')).toBeVisible()
  })
})
