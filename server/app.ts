import { Hono } from 'hono'
import type { Operacao } from '../src/lib/modelo.ts'
import { type Banco, criarDb } from './db/cliente.ts'
import { lerDados } from './db/ler.ts'
import { aplicarLote } from './db/operacoes.ts'
import { ErroLote, validarLote } from './db/validar.ts'
import { buscarNaLorcast } from './lorcast.ts'

// Rotas de servidor (RNF-02, RNF-08).
// O banco é criado na primeira chamada, para o módulo carregar sem DATABASE_URL (testes e Vite importam este arquivo).
export function criarApp(opcoes: { db?: Banco } = {}) {
  let padrao: Banco | undefined
  const obterDb = () => opcoes.db ?? (padrao ??= criarDb(process.env.DATABASE_URL ?? ''))

  const app = new Hono().basePath('/api')
  app.get('/saude', (c) => c.json({ ok: true }))

  app.get('/dados', async (c) => {
    c.header('Cache-Control', 'no-store')
    try {
      return c.json(await lerDados(obterDb()))
    } catch (e) {
      // Só o nome do erro vai para o log: a mensagem pode citar a URL de conexão (RNF-09).
      console.error('falha ao ler o banco:', e instanceof Error ? e.name : 'desconhecido')
      return c.json({ ok: false, erro: 'banco_indisponivel' }, 503)
    }
  })

  // Busca por nome na Lorcast. Sucesso fica 24 h em cache; falha vira 502 sem cache (RNF-01, RNF-04).
  app.get('/cartas/busca', async (c) => {
    const q = (c.req.query('q') ?? '').trim()
    if (!q) return c.json({ cartas: [] })
    try {
      const cartas = await buscarNaLorcast(q)
      c.header('Cache-Control', 'public, max-age=86400')
      return c.json({ cartas })
    } catch (e) {
      console.error('falha na busca da Lorcast:', e instanceof Error ? e.name : 'desconhecido')
      return c.json({ ok: false, erro: 'lorcast_indisponivel' }, 502)
    }
  })

  // Proxy de imagens para o canvas da exportação (RNF-02, RNF-03). Só o CDN da Lorcast, comparado na URL já
  // interpretada (nunca por prefixo de texto), sem seguir redirecionamentos: qualquer outra coisa seria um SSRF aberto.
  app.get('/imagem', async (c) => {
    let alvo: URL
    try {
      alvo = new URL(c.req.query('url') ?? '')
    } catch {
      return c.json({ ok: false, erro: 'url_invalida' }, 400)
    }
    if (alvo.protocol !== 'https:' || alvo.hostname !== 'cards.lorcast.io' || alvo.port || alvo.username || alvo.password) {
      return c.json({ ok: false, erro: 'url_invalida' }, 400)
    }
    try {
      const r = await fetch(alvo, { redirect: 'manual' })
      const tipo = r.headers.get('Content-Type') ?? ''
      if (!r.ok || !tipo.startsWith('image/')) return c.json({ ok: false, erro: 'imagem_indisponivel' }, 502)
      return c.body(await r.arrayBuffer(), 200, { 'Content-Type': tipo, 'Cache-Control': 'public, max-age=86400' })
    } catch (e) {
      console.error('falha ao buscar imagem:', e instanceof Error ? e.name : 'desconhecido')
      return c.json({ ok: false, erro: 'imagem_indisponivel' }, 502)
    }
  })

  app.post('/gravar', async (c) => {
    c.header('Cache-Control', 'no-store')
    let operacoes: Operacao[]
    try {
      operacoes = validarLote(await c.req.json())
    } catch (e) {
      const motivo = e instanceof ErroLote ? e.message : 'corpo inválido'
      return c.json({ ok: false, erro: 'lote_invalido', motivo }, 400)
    }
    try {
      await aplicarLote(obterDb(), operacoes)
      return c.json({ ok: true })
    } catch (e) {
      console.error('falha ao gravar o lote:', e instanceof Error ? e.name : 'desconhecido')
      return c.json({ ok: false, erro: 'banco_indisponivel' }, 503)
    }
  })

  return app
}

export default criarApp()
