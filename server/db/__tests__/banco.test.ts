// Banco: schema, leitura e gravação (Tarefa 03). Roda no PGlite com as migrações reais.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { extras } from '../../../e2e/fixtures/catalogo.ts'
import { ids, seed } from '../../../e2e/fixtures/seed.ts'
import { opsAdicionarCarta, opsApagarLista, opsApagarPacote, opsApagarVendedor, opsImportacao } from '../../../src/lib/dados/operacoes.ts'
import { formatarData } from '../../../src/lib/formato.ts'
import { TABELAS, type Operacao } from '../../../src/lib/modelo.ts'
import { criarBanco, inserir, linhas } from '../../__tests__/apoio.ts'
import { lerDados } from '../ler.ts'
import { aplicarLote } from '../operacoes.ts'

let banco: Awaited<ReturnType<typeof criarBanco>>
beforeEach(async () => { banco = await criarBanco() })
afterEach(async () => { await banco.fechar() })

const contar = async (sql: string, parametros: (string | number)[] = []) =>
  Number((await linhas(banco.cliente, `select count(*)::int as n from ${sql}`, parametros))[0].n)

// Colunas de docs/modelo-planilha.xlsx.
const COLUNAS: Record<(typeof TABELAS)[number], string[]> = {
  cartas: ['carta_id', 'nome', 'versao', 'colecao', 'numero', 'custo', 'tinta', 'imagem_url'],
  listas: ['lista_id', 'nome', 'tipo', 'origem_lista_id'],
  itens: ['lista_id', 'carta_id', 'quantidade', 'obtidas'],
  vendedores: ['vendedor_id', 'nome', 'frete_padrao_centavos'],
  ofertas: ['vendedor_id', 'carta_id', 'valor_centavos', 'quantidade'],
  referencias: ['carta_id', 'valor_centavos', 'alterado_em'],
  pacotes: ['pacote_id', 'nome', 'frete_referencia_centavos'],
  pacote_itens: ['pacote_id', 'carta_id', 'quantidade'],
  pacote_fretes: ['pacote_id', 'vendedor_id', 'frete_centavos'],
}

// UT-31
describe('UT-31 Leitura do banco para o modelo', () => {
  it('devolve as 9 tabelas', async () => {
    expect(Object.keys(await lerDados(banco.db)).sort()).toEqual([...TABELAS].sort())
  })
  it('as cartas voltam iguais ao seed, com numero como texto', async () => {
    const dados = await lerDados(banco.db)
    const ordenar = <T extends { carta_id: string }>(a: T[]) => [...a].sort((x, y) => x.carta_id.localeCompare(y.carta_id))
    expect(ordenar(dados.cartas)).toEqual(ordenar(seed.cartas))
  })
  it('centavos voltam como números inteiros', async () => {
    const dados = await lerDados(banco.db)
    expect(dados.ofertas.every((o) => Number.isInteger(o.valor_centavos))).toBe(true)
  })
  it('item gravado sem obtidas volta com 0', async () => {
    await banco.cliente.query("insert into itens (lista_id, carta_id, quantidade) values ('sabado', $1, 1)", [ids.elsa])
    const item = (await lerDados(banco.db)).itens.find((i) => i.lista_id === 'sabado' && i.carta_id === ids.elsa)
    expect(item?.obtidas).toBe(0)
  })
  it('frete padrão vazio e origem vazia voltam como nulo', async () => {
    await banco.cliente.query("insert into vendedores (vendedor_id, nome) values ('sem_frete', 'Sem frete')")
    const dados = await lerDados(banco.db)
    const resultado = [dados.vendedores.find((v) => v.vendedor_id === 'sem_frete')?.frete_padrao_centavos, dados.listas.find((l) => l.lista_id === 'rubi')?.origem_lista_id]
    expect(resultado).toEqual([null, null])
  })
  it('alterado_em volta como data ISO do mesmo instante', async () => {
    const ref = (await lerDados(banco.db)).referencias.find((r) => r.carta_id === ids.mickey)
    expect(new Date(ref?.alterado_em ?? '').getTime()).toBe(new Date('2026-10-28T19:12-03:00').getTime())
  })
})

// UT-32
describe('UT-32 Migrações e RLS', () => {
  it.each(TABELAS)('a tabela %s tem as colunas do modelo', async (tabela) => {
    const cols = await linhas(banco.cliente, "select column_name from information_schema.columns where table_schema = 'public' and table_name = $1", [tabela])
    // seq: ordem de criação, interna do servidor (alteração aprovada em 30/11/2026). As demais colunas seguem iguais ao modelo.
    expect(cols.map((c) => c.column_name).filter((c) => c !== 'seq').sort()).toEqual([...COLUNAS[tabela]].sort())
  })
  it('todas as 9 tabelas têm RLS ligado', async () => {
    const r = await linhas(banco.cliente, 'select relname from pg_class where relrowsecurity and relname = any($1)', [`{${TABELAS.join(',')}}`])
    expect(r).toHaveLength(9)
  })
  it('não há nenhuma política de RLS', async () => {
    expect(await contar("pg_policies where schemaname = 'public'")).toBe(0)
  })
  describe('com a role anon, como na API pública do Supabase', () => {
    beforeEach(async () => {
      await banco.cliente.exec(`
        create role anon nologin;
        grant usage on schema public to anon;
        grant all on all tables in schema public to anon;
        set role anon;`)
    })
    afterEach(async () => { await banco.cliente.exec('reset role') })

    it.each(TABELAS)('não lê nenhuma linha de %s', async (tabela) => {
      expect(await contar(tabela)).toBe(0)
    })
    it('não grava', async () => {
      await expect(banco.cliente.query("insert into vendedores (vendedor_id, nome) values ('invasor', 'x')")).rejects.toThrow()
    })
  })
})

// UT-33
describe('UT-33 Restrições do banco', () => {
  it('recusa centavos negativos', async () => {
    await expect(banco.cliente.query("update ofertas set valor_centavos = -1 where vendedor_id = 'bazar'")).rejects.toThrow()
  })
  it('recusa frete negativo', async () => {
    await expect(banco.cliente.query("update vendedores set frete_padrao_centavos = -1 where vendedor_id = 'bazar'")).rejects.toThrow()
  })
  it('recusa quantidade menor que 1', async () => {
    await expect(banco.cliente.query("update itens set quantidade = 0 where lista_id = 'rubi'")).rejects.toThrow()
  })
  it('recusa obtidas negativa', async () => {
    await expect(banco.cliente.query("update itens set obtidas = -1 where lista_id = 'rubi'")).rejects.toThrow()
  })
  it('recusa item de carta inexistente', async () => {
    await expect(banco.cliente.query("insert into itens (lista_id, carta_id, quantidade) values ('rubi', 'crd_nao_existe', 1)")).rejects.toThrow()
  })
  it('recusa oferta de vendedor inexistente', async () => {
    await expect(banco.cliente.query("insert into ofertas values ('ninguem', $1, 100, 1)", [ids.maui])).rejects.toThrow()
  })
  it('valor inválido não vira 0: a linha continua com o valor anterior', async () => {
    await banco.cliente.query("update ofertas set valor_centavos = -1 where vendedor_id = 'bazar'").catch(() => undefined)
    expect(await contar("ofertas where vendedor_id = 'bazar' and valor_centavos = 0")).toBe(0)
  })
})

// UT-34
describe('UT-34 Data da alteração', () => {
  it('alterado_em é timestamptz', async () => {
    const r = await linhas(banco.cliente, "select data_type from information_schema.columns where table_name = 'referencias' and column_name = 'alterado_em'")
    expect(r[0].data_type).toBe('timestamp with time zone')
  })
  it('aparece como "28/10/2026 às 19:12" no fuso de São Paulo', async () => {
    const ref = (await lerDados(banco.db)).referencias.find((r) => r.carta_id === ids.mickey)
    expect(formatarData(ref?.alterado_em ?? '')).toBe('28/10/2026 às 19:12')
  })
  it('um instante em UTC também aparece no horário de São Paulo', () => {
    expect(formatarData('2026-10-28T22:12:00Z')).toBe('28/10/2026 às 19:12')
  })
})

// UT-35
describe('UT-35 Referências apagadas', () => {
  it('apagar o deck de origem deixa a lista sem origem, sem apagá-la', async () => {
    await banco.cliente.query("delete from listas where lista_id = 'rubi'")
    const r = await linhas(banco.cliente, "select origem_lista_id from listas where lista_id = 'lendarias'")
    expect(r).toEqual([{ origem_lista_id: null }])
  })
  it('uma carta usada em itens não pode ser apagada', async () => {
    await expect(banco.cliente.query('delete from cartas where carta_id = $1', [ids.mickey])).rejects.toThrow()
  })
})

// UT-36
describe('UT-36 Apagar lista', () => {
  it('remove a lista e seus itens', async () => {
    await aplicarLote(banco.db, opsApagarLista('rubi'))
    expect([await contar("listas where lista_id = 'rubi'"), await contar("itens where lista_id = 'rubi'")]).toEqual([0, 0])
  })
  it('mantém as listas criadas a partir dela, com seus itens', async () => {
    await aplicarLote(banco.db, opsApagarLista('rubi'))
    expect([await contar("listas where lista_id = 'lendarias'"), await contar("itens where lista_id = 'lendarias'")]).toEqual([1, 3])
  })
  it('a operação gerada só exclui a lista principal; o resto é cascata do banco', () => {
    expect(opsApagarLista('rubi')).toEqual([{ tipo: 'excluir', tabela: 'listas', filtro: { lista_id: 'rubi' } }])
  })
})

// UT-37
describe('UT-37 Apagar vendedor', () => {
  it('remove o vendedor, suas ofertas e seus fretes de pacote', async () => {
    await inserir(banco.cliente, { pacote_fretes: [{ pacote_id: 'p1', vendedor_id: 'bazar', frete_centavos: 900 }] })
    await aplicarLote(banco.db, opsApagarVendedor('bazar'))
    const restantes = [await contar("vendedores where vendedor_id = 'bazar'"), await contar("ofertas where vendedor_id = 'bazar'"), await contar("pacote_fretes where vendedor_id = 'bazar'")]
    expect(restantes).toEqual([0, 0, 0])
  })
  it('não mexe nas ofertas dos outros vendedores', async () => {
    await aplicarLote(banco.db, opsApagarVendedor('bazar'))
    expect(await contar('ofertas')).toBe(seed.ofertas.length - 7)
  })
})

// UT-38
describe('UT-38 Apagar pacote', () => {
  it('remove o pacote, seus itens e seus fretes', async () => {
    await inserir(banco.cliente, { pacote_fretes: [{ pacote_id: 'p1', vendedor_id: 'bazar', frete_centavos: 900 }] })
    await aplicarLote(banco.db, opsApagarPacote('p1'))
    const restantes = [await contar("pacotes where pacote_id = 'p1'"), await contar("pacote_itens where pacote_id = 'p1'"), await contar("pacote_fretes where pacote_id = 'p1'")]
    expect(restantes).toEqual([0, 0, 0])
  })
  it('mantém o outro pacote', async () => {
    await aplicarLote(banco.db, opsApagarPacote('p1'))
    expect(await contar("pacote_itens where pacote_id = 'p2'")).toBe(3)
  })
})

// UT-39
describe('UT-39 Adicionar carta grava a carta', () => {
  const moana = extras[1]
  it('o lote inclui a linha da carta em cartas', () => {
    const ops = opsAdicionarCarta(seed, 'rubi', moana, 1)
    expect(ops).toContainEqual({ tipo: 'upsert', tabela: 'cartas', linha: moana })
  })
  it('depois de gravar, a carta e o item existem no banco', async () => {
    await aplicarLote(banco.db, opsAdicionarCarta(seed, 'rubi', moana, 2))
    const dados = await lerDados(banco.db)
    const resultado = [dados.cartas.some((c) => c.carta_id === moana.carta_id), dados.itens.find((i) => i.lista_id === 'rubi' && i.carta_id === moana.carta_id)?.quantidade]
    expect(resultado).toEqual([true, 2])
  })
  it('carta já presente soma à quantidade', async () => {
    await aplicarLote(banco.db, opsAdicionarCarta(seed, 'rubi', seed.cartas[1], 1))
    expect((await lerDados(banco.db)).itens.find((i) => i.lista_id === 'rubi' && i.carta_id === ids.maui)?.quantidade).toBe(4)
  })
})

// UT-40
describe('UT-40 Importação em um único lote', () => {
  const nova = { lista_id: 'importado', nome: 'Deck importado', tipo: 'deck', origem_lista_id: null }
  const linhasImportadas = [
    { carta: seed.cartas[0], quantidade: 4 },
    { carta: extras[0], quantidade: 2 },
    { carta: extras[1], quantidade: 1 },
  ]
  it('gera um lote com as 3 cartas e os 3 itens', () => {
    const ops = opsImportacao(seed, { nova }, linhasImportadas)
    const contarOps = (tabela: string) => ops.filter((o) => o.tipo === 'upsert' && o.tabela === tabela).length
    expect([contarOps('listas'), contarOps('cartas'), contarOps('itens')]).toEqual([1, 3, 3])
  })
  it('o lote é aplicado em uma única transação', async () => {
    const transacao = vi.spyOn(banco.db, 'transaction')
    await aplicarLote(banco.db, opsImportacao(seed, { nova }, linhasImportadas))
    expect(transacao).toHaveBeenCalledTimes(1)
  })
  it('depois de gravar, o novo deck tem as 3 linhas importadas', async () => {
    await aplicarLote(banco.db, opsImportacao(seed, { nova }, linhasImportadas))
    expect(await contar("itens where lista_id = 'importado'")).toBe(3)
  })
})

// UT-45
describe('UT-45 Lote que falha no meio', () => {
  const lote: Operacao[] = [
    { tipo: 'upsert', tabela: 'vendedores', linha: { vendedor_id: 'novo', nome: 'Novo', frete_padrao_centavos: 1000 } },
    { tipo: 'upsert', tabela: 'ofertas', linha: { vendedor_id: 'novo', carta_id: ids.maui, valor_centavos: -1, quantidade: 1 } },
  ]
  it('é recusado', async () => {
    await expect(aplicarLote(banco.db, lote)).rejects.toThrow()
  })
  it('desfaz as operações anteriores à que falhou', async () => {
    await aplicarLote(banco.db, lote).catch(() => undefined)
    expect(await contar("vendedores where vendedor_id = 'novo'")).toBe(0)
  })
})

// UT-51
describe('UT-51 Inserir, atualizar e excluir em todas as tabelas', () => {
  const casos: { tabela: (typeof TABELAS)[number]; nova: Operacao; alterada: Operacao; excluir: Operacao; onde: string }[] = [
    { tabela: 'cartas', nova: { tipo: 'upsert', tabela: 'cartas', linha: extras[1] }, alterada: { tipo: 'upsert', tabela: 'cartas', linha: { ...extras[1], nome: 'Moana!' } }, excluir: { tipo: 'excluir', tabela: 'cartas', filtro: { carta_id: extras[1].carta_id } }, onde: `carta_id = '${extras[1].carta_id}'` },
    { tabela: 'listas', nova: { tipo: 'upsert', tabela: 'listas', linha: { lista_id: 'l9', nome: 'A', tipo: 'want', origem_lista_id: null } }, alterada: { tipo: 'upsert', tabela: 'listas', linha: { lista_id: 'l9', nome: 'B', tipo: 'want', origem_lista_id: 'rubi' } }, excluir: { tipo: 'excluir', tabela: 'listas', filtro: { lista_id: 'l9' } }, onde: "lista_id = 'l9'" },
    { tabela: 'itens', nova: { tipo: 'upsert', tabela: 'itens', linha: { lista_id: 'sabado', carta_id: ids.elsa, quantidade: 1, obtidas: 0 } }, alterada: { tipo: 'upsert', tabela: 'itens', linha: { lista_id: 'sabado', carta_id: ids.elsa, quantidade: 3, obtidas: 1 } }, excluir: { tipo: 'excluir', tabela: 'itens', filtro: { lista_id: 'sabado', carta_id: ids.elsa } }, onde: `lista_id = 'sabado' and carta_id = '${ids.elsa}'` },
    { tabela: 'vendedores', nova: { tipo: 'upsert', tabela: 'vendedores', linha: { vendedor_id: 'v9', nome: 'A', frete_padrao_centavos: null } }, alterada: { tipo: 'upsert', tabela: 'vendedores', linha: { vendedor_id: 'v9', nome: 'B', frete_padrao_centavos: 500 } }, excluir: { tipo: 'excluir', tabela: 'vendedores', filtro: { vendedor_id: 'v9' } }, onde: "vendedor_id = 'v9'" },
    { tabela: 'ofertas', nova: { tipo: 'upsert', tabela: 'ofertas', linha: { vendedor_id: 'grupo', carta_id: ids.elsa, valor_centavos: 100, quantidade: 1 } }, alterada: { tipo: 'upsert', tabela: 'ofertas', linha: { vendedor_id: 'grupo', carta_id: ids.elsa, valor_centavos: 200, quantidade: 2 } }, excluir: { tipo: 'excluir', tabela: 'ofertas', filtro: { vendedor_id: 'grupo', carta_id: ids.elsa } }, onde: `vendedor_id = 'grupo' and carta_id = '${ids.elsa}'` },
    { tabela: 'referencias', nova: { tipo: 'upsert', tabela: 'referencias', linha: { carta_id: ids.robin, valor_centavos: 100, alterado_em: '2026-11-05T10:00:00-03:00' } }, alterada: { tipo: 'upsert', tabela: 'referencias', linha: { carta_id: ids.robin, valor_centavos: 200, alterado_em: '2026-11-05T11:00:00-03:00' } }, excluir: { tipo: 'excluir', tabela: 'referencias', filtro: { carta_id: ids.robin } }, onde: `carta_id = '${ids.robin}'` },
    { tabela: 'pacotes', nova: { tipo: 'upsert', tabela: 'pacotes', linha: { pacote_id: 'p9', nome: 'A', frete_referencia_centavos: null } }, alterada: { tipo: 'upsert', tabela: 'pacotes', linha: { pacote_id: 'p9', nome: 'B', frete_referencia_centavos: 100 } }, excluir: { tipo: 'excluir', tabela: 'pacotes', filtro: { pacote_id: 'p9' } }, onde: "pacote_id = 'p9'" },
    { tabela: 'pacote_itens', nova: { tipo: 'upsert', tabela: 'pacote_itens', linha: { pacote_id: 'p2', carta_id: ids.maui, quantidade: 1 } }, alterada: { tipo: 'upsert', tabela: 'pacote_itens', linha: { pacote_id: 'p2', carta_id: ids.maui, quantidade: 2 } }, excluir: { tipo: 'excluir', tabela: 'pacote_itens', filtro: { pacote_id: 'p2', carta_id: ids.maui } }, onde: `pacote_id = 'p2' and carta_id = '${ids.maui}'` },
    { tabela: 'pacote_fretes', nova: { tipo: 'upsert', tabela: 'pacote_fretes', linha: { pacote_id: 'p1', vendedor_id: 'grupo', frete_centavos: 0 } }, alterada: { tipo: 'upsert', tabela: 'pacote_fretes', linha: { pacote_id: 'p1', vendedor_id: 'grupo', frete_centavos: 700 } }, excluir: { tipo: 'excluir', tabela: 'pacote_fretes', filtro: { pacote_id: 'p1', vendedor_id: 'grupo' } }, onde: "pacote_id = 'p1' and vendedor_id = 'grupo'" },
  ]

  it.each(casos)('$tabela: inserir cria uma linha', async ({ tabela, nova, onde }) => {
    await aplicarLote(banco.db, [nova])
    expect(await contar(`${tabela} where ${onde}`)).toBe(1)
  })
  it.each(casos)('$tabela: gravar de novo a mesma chave atualiza, sem duplicar', async ({ tabela, nova, alterada, onde }) => {
    await aplicarLote(banco.db, [nova, alterada])
    const r = await linhas(banco.cliente, `select * from ${tabela} where ${onde}`)
    const esperado = alterada.tipo === 'upsert' ? alterada.linha : {}
    // seq fica de fora: é interna do servidor (alteração aprovada em 30/11/2026).
    const comparavel = Object.fromEntries(Object.entries(r[0] ?? {}).filter(([k]) => k !== 'seq').map(([k, v]) => [k, v instanceof Date ? v.getTime() : v]))
    const alvo = Object.fromEntries(Object.entries(esperado).map(([k, v]) => [k, k === 'alterado_em' ? new Date(String(v)).getTime() : v]))
    expect([r.length, comparavel]).toEqual([1, alvo])
  })
  it.each(casos)('$tabela: excluir pelo filtro remove a linha', async ({ tabela, nova, excluir, onde }) => {
    await aplicarLote(banco.db, [nova, excluir])
    expect(await contar(`${tabela} where ${onde}`)).toBe(0)
  })
  it('excluir por filtro parcial remove todas as linhas que combinam', async () => {
    await aplicarLote(banco.db, [{ tipo: 'excluir', tabela: 'itens', filtro: { lista_id: 'sabado' } }])
    expect([await contar("itens where lista_id = 'sabado'"), await contar("itens where lista_id = 'rubi'")]).toEqual([0, 9])
  })
})

// UT-53
describe('UT-53 Texto gravado e lido igual', () => {
  it.each([
    "Bazar do Capitão",
    "O'Hara \"o Grande\"",
    "x'; drop table listas; --",
    '=1+1',
    'Ação, Ñandú & Ürsula',
  ])('"%s" volta igual', async (nome) => {
    await aplicarLote(banco.db, [{ tipo: 'upsert', tabela: 'vendedores', linha: { vendedor_id: 'texto', nome, frete_padrao_centavos: null } }])
    const dados = await lerDados(banco.db)
    expect([dados.vendedores.find((v) => v.vendedor_id === 'texto')?.nome, dados.listas.length]).toEqual([nome, 3])
  })
})
