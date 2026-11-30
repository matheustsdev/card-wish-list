// Apoio comum aos E2E: banco de teste, rede simulada e utilidades de tela.
// Cada teste começa com o banco recriado a partir do seed e sem acesso a nenhum host fora de localhost.
import { test as base, expect, type BrowserContext, type Page, type Route } from '@playwright/test'
import postgres from 'postgres'
import { deflateSync } from 'node:zlib'
import { TABELAS, type Dados } from '../src/lib/modelo.ts'
import { buscarNoCatalogo } from './fixtures/catalogo.ts'
import { seed } from './fixtures/seed.ts'

export { expect }

const URL_BANCO = process.env.E2E_DATABASE_URL ?? 'postgres://postgres@127.0.0.1:54329/postgres'
const URL_APP = 'http://127.0.0.1:5174'
const sql = postgres(URL_BANCO, { prepare: false, max: 1, onnotice: () => {} })

type Valor = string | number | null
type Registro = Record<string, Valor>

export const banco = {
  async recriar(dados: Dados = seed) {
    await sql.begin(async (tx) => {
      await tx.unsafe(`truncate ${TABELAS.join(', ')} cascade`)
      for (const tabela of TABELAS) {
        const linhas = dados[tabela] as Registro[]
        if (linhas.length) await tx`insert into ${tx(tabela)} ${tx(linhas)}`
      }
    })
  },
  /**
   * Lê pela API da aplicação, e não por uma segunda conexão: o PGlite de teste é uma sessão só, e duas conexões
   * que leem e gravam ao mesmo tempo quebram o protocolo ("unnamed prepared statement does not exist").
   */
  async linhas(tabela: (typeof TABELAS)[number], filtro: Registro = {}): Promise<Registro[]> {
    const resposta = await fetch(`${URL_APP}/api/dados`)
    if (!resposta.ok) throw new Error(`leitura de teste recusada (${resposta.status})`)
    const dados = (await resposta.json()) as Dados
    const linhas = dados[tabela] as unknown as Registro[]
    return linhas.filter((l) => Object.entries(filtro).every(([coluna, valor]) => l[coluna] === valor))
  },
  async executar(comando: string, parametros: Valor[] = []) {
    await sql.unsafe(comando, parametros)
  },
}

export const vazio: Dados = { cartas: [], listas: [], itens: [], vendedores: [], ofertas: [], referencias: [], pacotes: [], pacote_itens: [], pacote_fretes: [] }

/** PNG sólido gerado sem dependências, para simular as imagens das cartas (cinza, proporção 5:7). */
export function png(largura: number, altura: number, [r, g, b]: [number, number, number]): Buffer {
  const crcTabela = Array.from({ length: 256 }, (_, n) => {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    return c >>> 0
  })
  const crc = (dados: Buffer) => {
    let c = 0xffffffff
    for (const byte of dados) c = crcTabela[(c ^ byte) & 0xff] ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
  }
  const bloco = (tipo: string, dados: Buffer) => {
    const tamanho = Buffer.alloc(4)
    tamanho.writeUInt32BE(dados.length)
    const corpo = Buffer.concat([Buffer.from(tipo, 'ascii'), dados])
    const soma = Buffer.alloc(4)
    soma.writeUInt32BE(crc(corpo))
    return Buffer.concat([tamanho, corpo, soma])
  }
  const cabecalho = Buffer.alloc(13)
  cabecalho.writeUInt32BE(largura, 0)
  cabecalho.writeUInt32BE(altura, 4)
  cabecalho.set([8, 2, 0, 0, 0], 8)
  const linha = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: largura }, () => [r, g, b]).flat())])
  const pixels = Buffer.concat(Array.from({ length: altura }, () => linha))
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', cabecalho), bloco('IDAT', deflateSync(pixels)), bloco('IEND', Buffer.alloc(0)),
  ])
}

export const CINZA: [number, number, number] = [128, 128, 128]
export const IMAGEM_CARTA = png(50, 70, CINZA)

const local = (url: URL) => url.hostname === '127.0.0.1' || url.hostname === 'localhost'

/** Rede de um contexto: nada sai de localhost; CDN, busca e proxy de imagem são simulados. */
export async function prepararRede(context: BrowserContext) {
  await context.route((url) => url.protocol.startsWith('http') && !local(url), (route) => route.abort())
  await context.route('https://cards.lorcast.io/**', (route) => route.fulfill({ body: IMAGEM_CARTA, contentType: 'image/png' }))
  await context.route('**/api/imagem?**', (route) => route.fulfill({ body: IMAGEM_CARTA, contentType: 'image/png', headers: { 'Cache-Control': 'max-age=86400' } }))
  await simularBusca(context, 'ok')
}

/** A busca do navegador em /api/cartas/busca, respondida pelo catálogo simulado ou com erro. */
export async function simularBusca(alvo: BrowserContext | Page, modo: 'ok' | 'erro') {
  await alvo.unroute('**/api/cartas/busca?**')
  await alvo.route('**/api/cartas/busca?**', (route: Route) => {
    if (modo === 'erro') return route.fulfill({ status: 502, json: { ok: false } })
    const q = new URL(route.request().url()).searchParams.get('q') ?? ''
    return route.fulfill({ json: { cartas: buscarNoCatalogo(q) }, headers: { 'Cache-Control': 'max-age=86400' } })
  })
}

export const test = base.extend<{ dados: Dados; preparado: void }>({
  dados: [seed, { option: true }],
  preparado: [async ({ context, dados }, use) => {
    await banco.recriar(dados)
    await prepararRede(context)
    await use()
  }, { auto: true }],
})

// ---------- utilidades de tela ----------

export const titulo = (page: Page, nome: string | RegExp) => page.getByRole('heading', { level: 1, name: nome })

/** Link de navegação visível (no celular é a barra inferior, no computador a lateral). */
export const navegar = (page: Page, modulo: string) => page.getByRole('link', { name: modulo, exact: true }).filter({ visible: true }).first().click()

/** Confirmação dentro da aplicação: um alertdialog que cita o nome e tem "Cancelar" e o botão da ação. */
export async function confirmar(page: Page, citando: string | RegExp, acao: string) {
  const alerta = page.getByRole('alertdialog')
  await expect(alerta).toContainText(citando)
  await alerta.getByRole('button', { name: acao, exact: true }).click()
}

export const linhaCom = (page: Page, texto: string | RegExp) => page.getByRole('row').filter({ hasText: texto })

/** Conta as gravações enviadas ao servidor durante a função. */
export async function contarGravacoes(page: Page, acao: () => Promise<void>) {
  let n = 0
  const ouvir = (r: { url(): string; method(): string }) => { if (r.url().includes('/api/gravar') && r.method() === 'POST') n += 1 }
  page.on('request', ouvir)
  await acao()
  await page.waitForLoadState('networkidle')
  page.off('request', ouvir)
  return n
}

export const reais = (valor: string) => new RegExp(`R\\$\\s${valor.replace(/\./g, '\\.')}`)
