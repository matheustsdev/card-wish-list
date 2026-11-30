// Verificação com serviços reais (SMK-01 a SMK-04). Comando manual, nunca no CI.
// Toda gravação acontece dentro de uma transação desfeita no fim: o banco termina como começou.
//
//   SMOKE_DATABASE_URL   pooler de transação do Supabase (porta 6543)       SMK-01, SMK-02
//   SMOKE_SUPABASE_URL   https://<projeto>.supabase.co                        SMK-03
//   SMOKE_ANON_KEY       chave anon do projeto (é pública por natureza)       SMK-03
//   SMOKE_APP_URL        aplicação publicada, ex.: https://cwl.vercel.app      SMK-04
//
// Uso: node scripts/smoke.mjs [SMK-01 SMK-02 ...]   (sem argumentos roda todos)
import assert from 'node:assert/strict'
import postgres from 'postgres'

const TABELAS = ['cartas', 'listas', 'itens', 'vendedores', 'ofertas', 'referencias', 'pacotes', 'pacote_itens', 'pacote_fretes']
const exigir = (nome) => {
  const valor = process.env[nome]
  if (!valor) throw new Error(`defina ${nome} para rodar este teste`)
  return valor
}
const banco = () => {
  const url = exigir('SMOKE_DATABASE_URL')
  if (/127\.0\.0\.1|localhost/.test(url)) throw new Error('SMOKE_DATABASE_URL aponta para um banco local; os SMK são para o Supabase')
  return postgres(url, { prepare: false, max: 1, onnotice: () => {} })
}
const cronometro = () => { const t0 = performance.now(); return () => `${Math.round(performance.now() - t0)} ms` }
const DESFAZER = Symbol('desfazer')

const testes = {
  // SMK-01
  async 'SMK-01'() {
    const sql = banco()
    try {
      const url = new URL(exigir('SMOKE_DATABASE_URL'))
      assert.equal(url.port, '6543', 'use o pooler de transação (porta 6543)')
      const tempo = cronometro()
      for (const t of TABELAS) await sql`select * from ${sql(t)} limit 1`
      return `9 tabelas lidas pelo pooler em ${tempo()}`
    } finally { await sql.end() }
  },

  // SMK-02
  async 'SMK-02'() {
    const sql = banco()
    try {
      const tempo = cronometro()
      const carta = { carta_id: 'crd_smoke_teste', nome: 'Pão de Açúcar "teste"', versao: 'Ação', colecao: 'Smoke', numero: 'P1', custo: 1, tinta: 'Amber', imagem_url: 'https://cards.lorcast.io/x.avif' }
      let lida
      await sql.begin(async (tx) => {
        await tx`insert into cartas ${tx(carta)}`
        await tx`insert into listas ${tx({ lista_id: 'smoke', nome: 'Smoke', tipo: 'deck', origem_lista_id: null })}`
        await tx`insert into itens ${tx({ lista_id: 'smoke', carta_id: carta.carta_id, quantidade: 2, obtidas: 1 })}`
        ;[lida] = await tx`select c.numero, c.nome, c.versao, i.quantidade from cartas c join itens i using (carta_id) where c.carta_id = ${carta.carta_id}`
        throw DESFAZER
      }).catch((e) => { if (e !== DESFAZER) throw e })
      assert.deepEqual({ ...lida }, { numero: 'P1', nome: carta.nome, versao: 'Ação', quantidade: 2 })
      const [{ n }] = await sql`select count(*)::int as n from cartas where carta_id = ${carta.carta_id}`
      assert.equal(n, 0, 'a transação não foi desfeita')
      return `lote gravado, lido e desfeito em ${tempo()}`
    } finally { await sql.end() }
  },

  // SMK-03
  async 'SMK-03'() {
    const base = exigir('SMOKE_SUPABASE_URL').replace(/\/$/, '')
    const chave = exigir('SMOKE_ANON_KEY')
    const cabecalhos = { apikey: chave, Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' }
    const abertas = []
    for (const t of TABELAS) {
      const leitura = await fetch(`${base}/rest/v1/${t}?select=*&limit=1`, { headers: cabecalhos })
      const linhas = leitura.ok ? await leitura.json() : []
      if (Array.isArray(linhas) && linhas.length) abertas.push(`${t}: leitura`)
    }
    const escrita = await fetch(`${base}/rest/v1/vendedores`, { method: 'POST', headers: cabecalhos, body: JSON.stringify({ vendedor_id: 'smoke_anon', nome: 'x' }) })
    if (escrita.ok) abertas.push('vendedores: escrita')
    assert.deepEqual(abertas, [], `a chave anon acessa: ${abertas.join(', ')}`)
    return 'a chave anon não lê nem grava nenhuma tabela'
  },

  // SMK-04
  async 'SMK-04'() {
    const app = exigir('SMOKE_APP_URL').replace(/\/$/, '')
    const busca = await fetch(`${app}/api/cartas/busca?q=${encodeURIComponent('Elsa Spirit of Winter')}`)
    assert.equal(busca.status, 200)
    const maxAge = Number(/max-age=(\d+)/.exec(busca.headers.get('cache-control') ?? '')?.[1] ?? 0)
    assert.ok(maxAge >= 86400, `cache de ${maxAge} s na busca`)
    const { cartas } = await busca.json()
    assert.ok(cartas.length > 0, 'a busca real não trouxe cartas')
    const imagem = await fetch(`${app}/api/imagem?url=${encodeURIComponent(cartas[0].imagem_url)}`)
    assert.equal(imagem.status, 200)
    assert.match(imagem.headers.get('content-type') ?? '', /^image\//)
    return 'busca real com cache e imagem real pelo proxy. Confira o PNG exportado à mão na aplicação publicada.'
  },
}

const escolhidos = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(testes)
let falhas = 0
for (const id of escolhidos) {
  try {
    console.log(`ok   ${id}  ${await testes[id]()}`)
  } catch (e) {
    falhas += 1
    console.log(`FALHA ${id}  ${e instanceof Error ? e.message : e}`)
  }
}
process.exit(falhas ? 1 : 0)
