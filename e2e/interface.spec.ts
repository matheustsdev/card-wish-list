// E2E: interface e requisitos gerais (Tarefas 03, 04 e 11).
import { AxeBuilder } from '@axe-core/playwright'
import { pathToFileURL } from 'node:url'
import type { Locator, Page } from '@playwright/test'
import { contarGravacoes, expect, test, titulo } from './apoio.ts'

const TEMAS = ['preto', 'grafite', 'claro'] as const
const TINTAS = ['ambar', 'ametista', 'esmeralda', 'rubi', 'safira', 'aco'] as const
const ROTAS = ['/', '/listas', '/lista/rubi', '/lista/lendarias', '/comparar', '/referencias', '/vendedores']

const comTema = (page: Page, theme: string, ink: string) =>
  page.addInitScript(([t, i]) => localStorage.setItem('cwl-tema', JSON.stringify({ theme: t, ink: i })), [theme, ink])

/** Diálogos principais, cada um aberto a partir da rota onde nasce. */
const DIALOGOS: { rota: string; abrir: (page: Page) => Promise<void>; nome: string }[] = [
  { rota: '/lista/rubi', nome: 'Adicionar carta', abrir: (p) => p.getByRole('button', { name: 'Adicionar carta' }).click() },
  { rota: '/lista/rubi', nome: 'Maui - Hero to All', abrir: (p) => p.getByRole('button', { name: 'Ver Maui - Hero to All' }).click() },
  { rota: '/lista/rubi', nome: 'Criar lista', abrir: (p) => p.getByRole('button', { name: 'Criar lista' }).click() },
  { rota: '/lista/rubi', nome: 'Gerar imagem', abrir: (p) => p.getByRole('button', { name: 'Exportar imagem' }).click() },
  { rota: '/', nome: 'Importar deck', abrir: (p) => p.getByRole('button', { name: 'Importar' }).click() },
  { rota: '/vendedores', nome: 'Novo vendedor', abrir: (p) => p.getByRole('button', { name: 'Novo vendedor' }).click() },
]

// E2E-28
test('E2E-28 tema e tinta continuam ao recarregar, ficam no aparelho e não gravam no banco', async ({ page }) => {
  await page.goto('/')
  const gravacoes = await contarGravacoes(page, async () => {
    await page.getByRole('button', { name: 'Alterar tema' }).click()
    await page.getByRole('radio', { name: 'Claro' }).check()
    await page.getByRole('radio', { name: 'Rubi' }).check()
  })
  await page.reload()
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-theme', 'claro')
  await expect(html).toHaveAttribute('data-ink', 'rubi')
  const salvo = await page.evaluate(() => JSON.parse(localStorage.getItem('cwl-tema') ?? '{}'))
  expect([salvo, gravacoes]).toEqual([{ theme: 'claro', ink: 'rubi' }, 0])
})

// E2E-29
test.describe('E2E-29 Sem rolagem horizontal', () => {
  test.beforeEach(({ browserName }, info) => { test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'As larguras são definidas no próprio teste') })
  const semRolagem = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)
  for (const largura of [320, 390, 1280]) {
    test(`nenhuma rota rola na horizontal em ${largura} px`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: 800 })
      const comRolagem: string[] = []
      for (const rota of ROTAS) {
        await page.goto(rota)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        if (!(await semRolagem(page))) comRolagem.push(rota)
      }
      expect(comRolagem).toEqual([])
    })
    test(`nenhum diálogo rola na horizontal em ${largura} px`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: 800 })
      const comRolagem: string[] = []
      for (const d of DIALOGOS) {
        await page.goto(d.rota)
        await d.abrir(page)
        await expect(page.getByRole('dialog', { name: d.nome })).toBeVisible()
        const dialogoCabe = await page.getByRole('dialog', { name: d.nome }).evaluate((el) => el.scrollWidth <= el.clientWidth + 1)
        if (!(await semRolagem(page)) || !dialogoCabe) comRolagem.push(d.nome)
      }
      expect(comRolagem).toEqual([])
    })
  }
  test('toda função é alcançável no celular', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    const visiveis: [string, Locator][] = []
    await page.goto('/')
    for (const m of ['Decks', 'Listas', 'Comparar', 'Referências', 'Vendedores']) visiveis.push([m, page.getByRole('link', { name: m, exact: true }).filter({ visible: true })])
    visiveis.push(['Buscar', page.getByRole('button', { name: 'Buscar carta por nome' })], ['Tema', page.getByRole('button', { name: 'Alterar tema' })])
    visiveis.push(['Novo deck', page.getByRole('button', { name: 'Novo deck' })], ['Importar', page.getByRole('button', { name: 'Importar' })])
    const faltando: string[] = []
    for (const [nome, l] of visiveis) if (!(await l.first().isVisible())) faltando.push(nome)
    await page.goto('/lista/rubi')
    for (const nome of ['Editar', 'Importar', 'Exportar imagem', 'Criar lista', 'Adicionar carta', 'Selecionar cartas', 'Grade', 'Tabela']) {
      if (!(await page.getByRole('button', { name: nome, exact: true }).first().isVisible())) faltando.push(`lista: ${nome}`)
    }
    expect(faltando).toEqual([])
  })
})

// E2E-31
test('E2E-31 com o banco indisponível aparece erro com "tentar de novo", nunca a tela vazia', async ({ page }) => {
  await page.route('**/api/dados', (route) => route.fulfill({ status: 503, json: { ok: false, erro: 'banco_indisponivel' } }))
  await page.goto('/')
  const alerta = page.getByRole('alert')
  await expect(alerta).toBeVisible()
  await expect(page.getByText(/Nenhum deck ainda/)).toHaveCount(0)
  await page.unroute('**/api/dados')
  await alerta.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(page.getByRole('link', { name: 'Rubi e Ametista' })).toBeVisible()
})

// E2E-35
test.describe('E2E-35 Atribuição', () => {
  test('mostra a frase de não aprovação e o crédito à Lorcast', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText(/n[ãa]o (é )?publicad[oa] nem aprovad[oa] pela Disney ou pela Ravensburger/i).filter({ visible: true }).first()).toBeVisible()
    await expect(page.getByText(/Lorcast/).filter({ visible: true }).first()).toBeVisible()
  })
  test('não há cobrança nem paywall em nenhuma rota', async ({ page }) => {
    const encontrados: string[] = []
    for (const rota of ROTAS) {
      await page.goto(rota)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const texto = (await page.locator('body').innerText()).toLowerCase()
      // Palavra inteira: "Apagar pacote" não é cobrança (aprovado em 30/11/2026).
      for (const termo of ['assine', 'assinatura', 'premium', 'pagar', 'pagamento', 'checkout', 'plano pago']) if (new RegExp(`\\b${termo}\\b`).test(texto)) encontrados.push(`${rota}: ${termo}`)
    }
    expect(encontrados).toEqual([])
  })
})

// E2E-36
test.describe('E2E-36 Acessibilidade com axe-core', () => {
  test.beforeEach(({ browserName }, info) => { test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'Só desktop') })
  for (const tema of TEMAS) {
    for (const tinta of TINTAS) {
      test(`${tema} + ${tinta}: telas e diálogos sem violações`, async ({ page }) => {
        test.setTimeout(120_000)
        await comTema(page, tema, tinta)
        const violacoes: string[] = []
        const analisar = async (onde: string, incluir?: string) => {
          const builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          const r = await (incluir ? builder.include(incluir) : builder).analyze()
          for (const v of r.violations) violacoes.push(`${onde}: ${v.id} (${v.nodes.length})`)
        }
        for (const rota of ROTAS) {
          await page.goto(rota)
          await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
          await analisar(rota)
        }
        for (const d of DIALOGOS) {
          await page.goto(d.rota)
          await d.abrir(page)
          await expect(page.getByRole('dialog', { name: d.nome })).toBeVisible()
          await analisar(`diálogo ${d.nome}`, 'dialog[open]')
        }
        expect(violacoes).toEqual([])
      })
    }
  }
})

// E2E-37
test('E2E-37 só com o teclado: criar deck, adicionar carta, marcar obtidas e fechar com Esc', async ({ page }) => {
  const focarCom = async (alvo: Locator, maximo = 80) => {
    for (let n = 0; n < maximo; n++) {
      if (await alvo.evaluate((el) => el === document.activeElement)) return
      await page.keyboard.press('Tab')
    }
    throw new Error('o foco não chegou ao controle só com Tab')
  }
  const focoVisivel = () => page.evaluate(() => {
    const el = document.activeElement
    if (!el || el === document.body) return false
    const s = getComputedStyle(el)
    return el.matches(':focus-visible') && (s.outlineStyle !== 'none' || s.boxShadow !== 'none')
  })

  await page.goto('/')
  await expect(titulo(page, 'Decks')).toBeVisible()
  await focarCom(page.getByRole('button', { name: 'Novo deck' }))
  expect(await focoVisivel()).toBe(true)
  await page.keyboard.press('Enter')
  await page.keyboard.type('Pelo teclado')
  await page.keyboard.press('Enter')
  await expect(titulo(page, 'Pelo teclado')).toBeVisible()

  const adicionar = page.getByRole('button', { name: 'Adicionar carta' })
  await focarCom(adicionar)
  await page.keyboard.press('Enter')
  const dlg = page.getByRole('dialog', { name: 'Adicionar carta' })
  await expect(dlg.getByRole('searchbox', { name: 'Nome da carta' })).toBeFocused()
  await page.keyboard.type('Moana')
  const botaoResultado = dlg.getByRole('listitem').filter({ hasText: 'Moana' }).getByRole('button', { name: /Adicionar/ })
  await expect(botaoResultado).toBeVisible()
  await focarCom(botaoResultado, 20)
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await expect(dlg).toBeHidden()
  await expect(adicionar).toBeFocused()

  const marcar = page.getByRole('button', { name: 'Moana: marcar 1 de 1 obtidas' })
  await focarCom(marcar)
  expect(await focoVisivel()).toBe(true)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Ver Moana - Of Motunui' }).locator('xpath=ancestor::*[@data-estado][1]')).toHaveAttribute('data-estado', 'completa')
})

// E2E-38
test('E2E-38 a conexão do banco não aparece em nada que chega ao navegador', async ({ page }) => {
  const segredo = process.env.E2E_DATABASE_URL ?? 'postgres://postgres@127.0.0.1:54329/postgres'
  const vazamentos: string[] = []
  page.on('response', async (r) => {
    const tipo = r.headers()['content-type'] ?? ''
    if (!/html|javascript|json|css|text/.test(tipo)) return
    const corpo = await r.text().catch(() => '')
    for (const marca of [segredo, 'postgres://', ':54329', 'DATABASE_URL']) if (corpo.includes(marca)) vazamentos.push(`${r.url()}: ${marca}`)
  })
  for (const rota of ROTAS) {
    await page.goto(rota)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
  await page.waitForLoadState('networkidle')
  expect(vazamentos).toEqual([])
})

// E2E-40
test.describe('E2E-40 Fidelidade ao protótipo', () => {
  const PROTOTIPO = pathToFileURL(`${process.cwd()}/design/index.html`).href
  const estilo = (alvo: Locator) => alvo.first().evaluate((el) => {
    const s = getComputedStyle(el)
    return { cor: s.color, fundo: s.backgroundColor, raio: s.borderRadius, fonte: s.fontFamily.split(',')[0].replace(/"/g, ''), tamanho: s.fontSize, peso: s.fontWeight }
  })
  /** Elementos equivalentes nas duas páginas, achados pelo papel e pelo nome, nunca por hex. */
  const elementos = (page: Page) => ({
    corpo: page.locator('body'),
    titulo: page.getByRole('heading', { level: 1, name: 'Decks' }),
    botaoPrincipal: page.getByRole('button', { name: 'Novo deck' }),
    botaoSecundario: page.getByRole('button', { name: 'Importar' }),
    cartaoDaTabela: page.getByRole('table').locator('..'),
    cabecalhoDaTabela: page.getByRole('columnheader', { name: 'Deck' }),
    linkAtual: page.getByRole('link', { name: 'Decks', exact: true }).filter({ visible: true }),
    linkDeNavegacao: page.getByRole('link', { name: 'Listas', exact: true }).filter({ visible: true }),
  })
  for (const tema of TEMAS) {
    test(`tema ${tema}: cores, raios e fontes iguais aos do protótipo`, async ({ page, context }) => {
      await comTema(page, tema, 'ambar')
      const prototipo = await context.newPage()
      await comTema(prototipo, tema, 'ambar')
      await prototipo.goto(PROTOTIPO)
      await page.goto('/')
      await expect(titulo(page, 'Decks')).toBeVisible()
      const doApp = elementos(page)
      const doPrototipo = elementos(prototipo)
      const diferencas: string[] = []
      for (const chave of Object.keys(doApp) as (keyof typeof doApp)[]) {
        const [a, p] = [await estilo(doApp[chave]), await estilo(doPrototipo[chave])]
        if (JSON.stringify(a) !== JSON.stringify(p)) diferencas.push(`${chave}: app ${JSON.stringify(a)} protótipo ${JSON.stringify(p)}`)
      }
      expect(diferencas).toEqual([])
    })
  }
})
