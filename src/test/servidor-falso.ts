// Servidor simulado para os testes de tela (CT-xx): responde às três rotas que a aplicação usa,
// a partir de uma cópia do seed, e registra os lotes gravados.
import { vi } from 'vitest'
import { buscarNoCatalogo } from '../../e2e/fixtures/catalogo.ts'
import { seed } from '../../e2e/fixtures/seed.ts'
import type { Dados, Operacao } from '../lib/modelo.ts'

type Opcoes = {
  dados?: Dados
  /** `'erro'` faz /api/dados responder 503; `'pendente'` nunca responde. */
  leitura?: 'ok' | 'erro' | 'pendente'
  busca?: 'ok' | 'erro'
}

export function servidorFalso(opcoes: Opcoes = {}) {
  const dados: Dados = structuredClone(opcoes.dados ?? seed)
  const lotes: Operacao[][] = []
  const json = (corpo: object, status = 200) =>
    new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } })

  const fetchFalso = vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(entrada instanceof Request ? entrada.url : String(entrada), 'http://localhost')
    if (url.pathname === '/api/dados') {
      if (opcoes.leitura === 'erro') return json({ ok: false, erro: 'banco_indisponivel' }, 503)
      if (opcoes.leitura === 'pendente') return new Promise<Response>(() => {})
      return json(dados)
    }
    if (url.pathname === '/api/gravar') {
      const corpo: { operacoes: Operacao[] } = JSON.parse(String(init?.body))
      lotes.push(corpo.operacoes)
      return json({ ok: true })
    }
    if (url.pathname === '/api/cartas/busca') {
      if (opcoes.busca === 'erro') return json({ ok: false }, 502)
      return json({ cartas: buscarNoCatalogo(url.searchParams.get('q') ?? '') })
    }
    return json({ ok: false }, 404)
  })

  vi.stubGlobal('fetch', fetchFalso)
  return { dados, lotes, fetch: fetchFalso }
}
