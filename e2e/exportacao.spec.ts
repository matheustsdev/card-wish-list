// E2E: exportação como imagem (Tarefa 10). As imagens das cartas são PNGs cinza (apoio.ts),
// o que permite achar no arquivo as cartas, o degradê e a etiqueta preta.
import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { CINZA, expect, test } from './apoio.ts'

const ASSINATURA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

async function abrirExportar(page: Page, caminho = '/lista/rubi') {
  await page.goto(caminho)
  await page.getByRole('button', { name: 'Exportar imagem' }).click()
  const dlg = page.getByRole('dialog', { name: 'Gerar imagem' })
  await expect(dlg.getByRole('img', { name: /Prévia da imagem/ })).toBeVisible()
  return dlg
}

async function baixar(page: Page, dlg: ReturnType<Page['getByRole']>) {
  const [download] = await Promise.all([page.waitForEvent('download'), dlg.getByRole('button', { name: 'Baixar PNG' }).click()])
  return readFile(await download.path())
}

// E2E-24
test.describe('E2E-24 Baixar PNG', () => {
  for (const caminho of ['/lista/rubi', '/lista/lendarias']) {
    test(`gera um arquivo PNG em ${caminho}`, async ({ page }) => {
      const dlg = await abrirExportar(page, caminho)
      const arquivo = await baixar(page, dlg)
      expect([...arquivo.subarray(0, 8)]).toEqual(ASSINATURA_PNG)
    })
  }
  test('todas as imagens da exportação passam por /api/imagem', async ({ page }) => {
    const pedidas = new Set<string>()
    page.on('request', (r) => {
      const url = new URL(r.url())
      if (url.pathname === '/api/imagem') pedidas.add(url.searchParams.get('url') ?? '')
    })
    const dlg = await abrirExportar(page)
    await baixar(page, dlg)
    expect(pedidas.size).toBe(9)
    expect([...pedidas].every((u) => u.startsWith('https://cards.lorcast.io/'))).toBe(true)
  })
})

// E2E-25
test.describe('E2E-25 Copiar imagem', () => {
  test('põe image/png na área de transferência', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const dlg = await abrirExportar(page)
    await dlg.getByRole('button', { name: 'Copiar imagem' }).click()
    await expect(page.getByRole('status')).toContainText(/copiada/i)
    const tipos = await page.evaluate(async () => (await navigator.clipboard.read()).flatMap((item) => item.types))
    expect(tipos).toContain('image/png')
  })
  test('sem permissão, avisa e sugere baixar', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: { write: () => Promise.reject(new DOMException('negado', 'NotAllowedError')) } })
    })
    const dlg = await abrirExportar(page)
    await dlg.getByRole('button', { name: 'Copiar imagem' }).click()
    await expect(page.getByText(/Baixar PNG/).filter({ hasNot: page.getByRole('button') }).first()).toBeVisible()
    await expect(page.getByRole('alert').or(page.getByRole('status')).first()).toContainText(/não foi possível copiar/i)
  })
})

// E2E-26
test('E2E-26 começa em 8 colunas, "-" e "+" param em 2 e 12, e a prévia acompanha', async ({ page }) => {
  const dlg = await abrirExportar(page)
  const colunas = dlg.getByRole('group', { name: 'Colunas da grade' })
  const previa = dlg.getByRole('img', { name: /Prévia da imagem/ })
  const largura = () => previa.evaluate((c: HTMLCanvasElement) => c.width)
  await expect(colunas).toContainText('8')
  const em8 = await largura()
  for (let n = 0; n < 7; n++) await dlg.getByRole('button', { name: 'Menos colunas' }).click({ force: true }) // o 7º clique bate no limite (aprovado em 30/11/2026)
  await expect(colunas).toContainText('2')
  await expect(dlg.getByRole('button', { name: 'Menos colunas' })).toBeDisabled()
  const em2 = await largura()
  for (let n = 0; n < 11; n++) await dlg.getByRole('button', { name: 'Mais colunas' }).click({ force: true })
  await expect(colunas).toContainText('12')
  await expect(dlg.getByRole('button', { name: 'Mais colunas' })).toBeDisabled()
  expect([em2 < em8, (await largura()) > em8]).toEqual([true, true])
})

// E2E-27
test('E2E-27 o arquivo é igual à prévia, com degradê, sem título e com a etiqueta preta no canto superior direito', async ({ page }) => {
  const dlg = await abrirExportar(page)
  await dlg.getByRole('button', { name: 'Menos colunas' }).click() // 7 colunas: o arquivo precisa seguir a prévia
  const arquivo = await baixar(page, dlg)
  const analise = await dlg.getByRole('img', { name: /Prévia da imagem/ }).evaluate(async (previa: HTMLCanvasElement, { base64, cinza }) => {
    const img = new Image()
    img.src = `data:image/png;base64,${base64}`
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.width
    canvas.height = img.height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0)
    const doArquivo = ctx.getImageData(0, 0, img.width, img.height).data
    const daPrevia = previa.getContext('2d')!.getImageData(0, 0, previa.width, previa.height).data
    const iguais = img.width === previa.width && img.height === previa.height && doArquivo.every((v, n) => v === daPrevia[n])

    const px = (x: number, y: number) => { const n = (y * img.width + x) * 4; return [doArquivo[n], doArquivo[n + 1], doArquivo[n + 2]] }
    const perto = (a: number[], b: number[], tol = 40) => a.every((v, n) => Math.abs(v - b[n]) <= tol)
    // Primeira carta: o primeiro pixel cinza, varrendo de cima para baixo.
    let x0 = -1, y0 = -1
    busca: for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) if (perto(px(x, y), cinza, 2)) { x0 = x; y0 = y; break busca }
    // Altura pela borda esquerda; largura pela linha do meio, longe da etiqueta.
    let y1 = y0; while (y1 + 1 < img.height && perto(px(x0, y1 + 1), cinza, 2)) y1++
    const meio = Math.round((y0 + y1) / 2)
    let x1 = x0; while (x1 + 1 < img.width && perto(px(x1 + 1, meio), cinza, 2)) x1++
    const pretos: [number, number][] = []
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (perto(px(x, y), [0, 0, 0], 30)) pretos.push([x, y])
    const mx = pretos.reduce((a, [x]) => a + x, 0) / Math.max(pretos.length, 1)
    const my = pretos.reduce((a, [, y]) => a + y, 0) / Math.max(pretos.length, 1)
    // Acima da primeira linha de cartas só há degradê: nada muito escuro nem muito claro (sem título).
    let semTitulo = true
    for (let y = 0; y < y0; y++) for (let x = 0; x < img.width; x += 2) { const [r, g, b] = px(x, y); const l = 0.2126 * r + 0.7152 * g + 0.0722 * b; if (l < 60 || l > 235) semTitulo = false }
    return {
      iguais,
      cantoLaranja: perto(px(1, 1), [0xe8, 0x83, 0x1f]),
      cantoAzulado: perto(px(img.width - 2, img.height - 2), [0x6f, 0x8a, 0x93]),
      temEtiqueta: pretos.length > 20,
      etiquetaADireita: mx > (x0 + x1) / 2,
      etiquetaNoTopo: my < y0 + (y1 - y0) * 0.25,
      semTitulo,
    }
  }, { base64: arquivo.toString('base64'), cinza: CINZA })
  expect(analise).toEqual({ iguais: true, cantoLaranja: true, cantoAzulado: true, temEtiqueta: true, etiquetaADireita: true, etiquetaNoTopo: true, semTitulo: true })
})
