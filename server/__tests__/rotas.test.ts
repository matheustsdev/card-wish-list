// Rotas HTTP do servidor Hono (Tarefas 03, 06 e 10). Sem rede: o fetch externo é simulado.
// Contrato: server/app.ts exporta criarApp({ db? }) que devolve a aplicação Hono com as rotas /api/*.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ids, seed } from '../../e2e/fixtures/seed.ts'
import { TABELAS, type Operacao } from '../../src/lib/modelo.ts'
import { criarApp } from '../app.ts'
import { bancoQuebrado, criarBanco, URL_SECRETA } from './apoio.ts'

const json = (corpo: object) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
const maxAge = (r: Response) => Number(/max-age=(\d+)/.exec(r.headers.get('Cache-Control') ?? '')?.[1] ?? 0)

describe('Rotas de dados', () => {
  let banco: Awaited<ReturnType<typeof criarBanco>>
  beforeEach(async () => { banco = await criarBanco() })
  afterEach(async () => { await banco.fechar() })

  // UT-56
  describe('UT-56 GET /api/dados', () => {
    it('devolve as 9 tabelas', async () => {
      const r = await criarApp({ db: banco.db }).request('/api/dados')
      expect([r.status, Object.keys(await r.json()).sort()]).toEqual([200, [...TABELAS].sort()])
    })
    it('responde sem cache', async () => {
      const r = await criarApp({ db: banco.db }).request('/api/dados')
      expect(r.headers.get('Cache-Control')).toContain('no-store')
    })
    it('banco indisponível vira 503 com erro próprio, nunca dados vazios', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      const r = await criarApp({ db: bancoQuebrado(banco.db) }).request('/api/dados')
      expect([r.status, await r.json()]).toEqual([503, { ok: false, erro: 'banco_indisponivel' }])
    })
  })

  // UT-43
  describe('UT-43 POST /api/gravar recusa lotes inválidos sem abrir transação', () => {
    const valida: Operacao = { tipo: 'upsert', tabela: 'vendedores', linha: { vendedor_id: 'v1', nome: 'Loja', frete_padrao_centavos: 0 } }
    const casos: [string, object][] = [
      ['tabela fora do modelo', { operacoes: [{ tipo: 'upsert', tabela: 'usuarios', linha: { id: 1 } }] }],
      ['coluna fora do modelo', { operacoes: [{ ...valida, linha: { ...valida.linha, senha: 'x' } }] }],
      ['coluna obrigatória ausente', { operacoes: [{ tipo: 'upsert', tabela: 'vendedores', linha: { vendedor_id: 'v1' } }] }],
      ['tipo errado', { operacoes: [{ tipo: 'upsert', tabela: 'itens', linha: { lista_id: 'rubi', carta_id: ids.maui, quantidade: 'dois', obtidas: 0 } }] }],
      ['valor negativo', { operacoes: [{ tipo: 'upsert', tabela: 'ofertas', linha: { vendedor_id: 'bazar', carta_id: ids.maui, valor_centavos: -5, quantidade: 1 } }] }],
      ['valor com casas decimais', { operacoes: [{ tipo: 'upsert', tabela: 'ofertas', linha: { vendedor_id: 'bazar', carta_id: ids.maui, valor_centavos: 10.5, quantidade: 1 } }] }],
      ['tipo de operação desconhecido', { operacoes: [{ tipo: 'truncar', tabela: 'listas' }] }],
      ['exclusão sem filtro', { operacoes: [{ tipo: 'excluir', tabela: 'listas', filtro: {} }] }],
      ['lote vazio', { operacoes: [] }],
      ['lote com mais de 500 operações', { operacoes: Array.from({ length: 501 }, () => valida) }],
      ['corpo sem operacoes', { lote: [valida] }],
    ]
    it.each(casos)('%s', async (_, corpo) => {
      const transacao = vi.spyOn(banco.db, 'transaction')
      const r = await criarApp({ db: banco.db }).request('/api/gravar', json(corpo))
      expect([r.status, transacao.mock.calls.length]).toEqual([400, 0])
    })
    it('JSON malformado também é 400', async () => {
      const r = await criarApp({ db: banco.db }).request('/api/gravar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' })
      expect(r.status).toBe(400)
    })
    it('lote válido é gravado e responde ok', async () => {
      const r = await criarApp({ db: banco.db }).request('/api/gravar', json({ operacoes: [valida] }))
      expect([r.status, await r.json()]).toEqual([200, { ok: true }])
    })
  })

  // UT-45 (pela rota)
  describe('UT-45 Falha no meio do lote, pela rota', () => {
    it('responde erro, nunca sucesso parcial', async () => {
      const lote: Operacao[] = [
        { tipo: 'upsert', tabela: 'vendedores', linha: { vendedor_id: 'novo', nome: 'Novo', frete_padrao_centavos: 0 } },
        { tipo: 'upsert', tabela: 'itens', linha: { lista_id: 'rubi', carta_id: 'crd_nao_existe', quantidade: 1, obtidas: 0 } },
      ]
      vi.spyOn(console, 'error').mockImplementation(() => {})
      const r = await criarApp({ db: banco.db }).request('/api/gravar', json({ operacoes: lote }))
      const corpo: { ok: boolean } = await r.json()
      expect([r.status >= 400, corpo.ok]).toEqual([true, false])
    })
  })

  // UT-44
  describe('UT-44 A conexão do banco nunca vaza', () => {
    const vazou = (texto: string) => texto.includes('senha-muito-secreta') || texto.includes('pooler.supabase.com') || texto.includes('postgres://')
    beforeEach(() => { process.env.DATABASE_URL = URL_SECRETA })
    afterEach(() => { delete process.env.DATABASE_URL })

    it('nem na resposta de erro da leitura', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      const r = await criarApp({ db: bancoQuebrado(banco.db) }).request('/api/dados')
      expect(vazou(await r.text())).toBe(false)
    })
    it('nem na resposta de erro da gravação', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      const r = await criarApp({ db: bancoQuebrado(banco.db) }).request('/api/gravar', json({ operacoes: [{ tipo: 'excluir', tabela: 'listas', filtro: { lista_id: 'rubi' } }] }))
      expect(vazou(await r.text())).toBe(false)
    })
    it('nem nos logs', async () => {
      const logs: string[] = []
      for (const nivel of ['log', 'info', 'warn', 'error'] as const) {
        vi.spyOn(console, nivel).mockImplementation((...args: Parameters<typeof console.log>) => { logs.push(args.map(String).join(' ')) })
      }
      const app = criarApp({ db: bancoQuebrado(banco.db) })
      await app.request('/api/dados')
      await app.request('/api/gravar', json({ operacoes: [{ tipo: 'excluir', tabela: 'listas', filtro: { lista_id: 'rubi' } }] }))
      expect(logs.some(vazou)).toBe(false)
    })
  })
})

describe('Rotas externas', () => {
  let fetchExterno: ReturnType<typeof vi.fn<typeof fetch>>
  beforeEach(() => {
    fetchExterno = vi.fn<typeof fetch>()
    vi.stubGlobal('fetch', fetchExterno)
  })
  afterEach(() => { vi.unstubAllGlobals() })

  // UT-48
  describe('UT-48 GET /api/cartas/busca', () => {
    const lorcast = {
      results: [{
        id: ids.maui, name: 'Maui', version: 'Hero to All', set: { name: 'The First Chapter' }, collector_number: '114',
        cost: 5, ink: 'Ruby', image_uris: { digital: { normal: seed.cartas[1].imagem_url } },
      }],
    }
    const responder = () => fetchExterno.mockResolvedValue(new Response(JSON.stringify(lorcast), { headers: { 'Content-Type': 'application/json' } }))

    it('codifica a consulta na chamada à Lorcast', async () => {
      responder()
      await criarApp().request(`/api/cartas/busca?q=${encodeURIComponent('Fan & Flames?')}`)
      expect(String(fetchExterno.mock.calls[0][0])).toBe('https://api.lorcast.com/v0/cards/search?q=Fan%20%26%20Flames%3F')
    })
    it('converte o resultado para o modelo de cartas', async () => {
      responder()
      const r = await criarApp().request('/api/cartas/busca?q=Maui')
      expect(await r.json()).toEqual({ cartas: [seed.cartas[1]] })
    })
    it('responde com cache de pelo menos 24 horas', async () => {
      responder()
      const r = await criarApp().request('/api/cartas/busca?q=Maui')
      expect(maxAge(r)).toBeGreaterThanOrEqual(86400)
    })
    it('Lorcast com erro vira 502 sem cache', async () => {
      fetchExterno.mockResolvedValue(new Response('erro', { status: 500 }))
      const r = await criarApp().request('/api/cartas/busca?q=Maui')
      expect([r.status, maxAge(r)]).toEqual([502, 0])
    })
    it('Lorcast fora do ar vira 502', async () => {
      fetchExterno.mockRejectedValue(new TypeError('fetch failed'))
      const r = await criarApp().request('/api/cartas/busca?q=Maui')
      expect(r.status).toBe(502)
    })
  })

  // UT-46
  describe('UT-46 /api/imagem só busca no CDN da Lorcast', () => {
    const imagem = () => new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/avif' } })
    it.each([
      'https://outro.site/carta.avif',
      'https://cards.lorcast.io.evil.com/carta.avif',
      'https://user@cards.lorcast.io/carta.avif',
      'https://cards.lorcast.io@evil.com/carta.avif',
      'http://cards.lorcast.io/carta.avif',
      'javascript:alert(1)',
      'nada',
    ])('recusa %s sem buscar', async (url) => {
      fetchExterno.mockResolvedValue(imagem())
      const r = await criarApp().request(`/api/imagem?url=${encodeURIComponent(url)}`)
      expect([r.status, fetchExterno.mock.calls.length]).toEqual([400, 0])
    })
    it('aceita uma imagem do CDN', async () => {
      fetchExterno.mockResolvedValue(imagem())
      const r = await criarApp().request(`/api/imagem?url=${encodeURIComponent(seed.cartas[0].imagem_url)}`)
      expect(r.status).toBe(200)
    })
    it('não segue redirecionamento para fora do CDN', async () => {
      fetchExterno.mockImplementation(async (entrada) => String(entrada).startsWith('https://cards.lorcast.io/')
        ? new Response(null, { status: 302, headers: { Location: 'https://evil.com/x.avif' } })
        : imagem())
      const r = await criarApp().request(`/api/imagem?url=${encodeURIComponent(seed.cartas[0].imagem_url)}`)
      const buscouFora = fetchExterno.mock.calls.some(([entrada]) => String(entrada).includes('evil.com'))
      expect([r.status === 200, buscouFora]).toEqual([false, false])
    })
  })

  // UT-47
  describe('UT-47 /api/imagem devolve a imagem no mesmo domínio', () => {
    const url = `/api/imagem?url=${encodeURIComponent(seed.cartas[0].imagem_url)}`
    it('com os mesmos bytes', async () => {
      fetchExterno.mockResolvedValue(new Response(new Uint8Array([7, 8, 9]), { headers: { 'Content-Type': 'image/avif' } }))
      const r = await criarApp().request(url)
      expect([...new Uint8Array(await r.arrayBuffer())]).toEqual([7, 8, 9])
    })
    it('com o Content-Type da imagem', async () => {
      fetchExterno.mockResolvedValue(new Response(new Uint8Array([7]), { headers: { 'Content-Type': 'image/avif' } }))
      const r = await criarApp().request(url)
      expect(r.headers.get('Content-Type')).toBe('image/avif')
    })
    it('com cache', async () => {
      fetchExterno.mockResolvedValue(new Response(new Uint8Array([7]), { headers: { 'Content-Type': 'image/avif' } }))
      const r = await criarApp().request(url)
      expect(maxAge(r)).toBeGreaterThanOrEqual(86400)
    })
    it('resposta que não é imagem vira 502', async () => {
      fetchExterno.mockResolvedValue(new Response('<html>', { headers: { 'Content-Type': 'text/html' } }))
      const r = await criarApp().request(url)
      expect(r.status).toBe(502)
    })
    it('CDN com erro vira 502', async () => {
      fetchExterno.mockResolvedValue(new Response('', { status: 404 }))
      const r = await criarApp().request(url)
      expect(r.status).toBe(502)
    })
  })
})
