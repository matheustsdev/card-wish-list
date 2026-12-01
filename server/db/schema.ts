// Schema do Postgres (Tarefa 03). Nomes de tabelas e colunas iguais aos de docs/modelo-planilha.xlsx.
// Centavos em integer com CHECK >= 0 (RNF-05). As cascatas ficam aqui, no banco, não no código.
import { type AnyPgColumn, bigint, check, integer, primaryKey, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

// Ordem de criação. Os ids são UUID aleatórios e o Postgres não garante ordem sem ORDER BY, então a leitura
// ordena por aqui. Só o servidor vê esta coluna: ler.ts a remove e validar.ts recusa quem tentar gravá-la.
const seq = () => bigint('seq', { mode: 'number' }).generatedAlwaysAsIdentity()

export const cartas = pgTable('cartas', {
  carta_id: text('carta_id').primaryKey(),
  nome: text('nome').notNull(),
  versao: text('versao').notNull(),
  colecao: text('colecao').notNull(),
  numero: text('numero').notNull(),
  custo: integer('custo'),
  tinta: text('tinta').notNull(),
  imagem_url: text('imagem_url').notNull(),
})

export const listas = pgTable('listas', {
  lista_id: text('lista_id').primaryKey(),
  nome: text('nome').notNull(),
  tipo: text('tipo').notNull(),
  origem_lista_id: text('origem_lista_id').references((): AnyPgColumn => listas.lista_id, { onDelete: 'set null' }),
  seq: seq(),
})

export const itens = pgTable('itens', {
  lista_id: text('lista_id').notNull().references(() => listas.lista_id, { onDelete: 'cascade' }),
  carta_id: text('carta_id').notNull().references(() => cartas.carta_id, { onDelete: 'restrict' }),
  quantidade: integer('quantidade').notNull(),
  obtidas: integer('obtidas').notNull().default(0),
  seq: seq(),
}, (t) => [
  primaryKey({ columns: [t.lista_id, t.carta_id] }),
  check('itens_quantidade_minima', sql`${t.quantidade} >= 1`),
  check('itens_obtidas_nao_negativa', sql`${t.obtidas} >= 0`),
])

export const vendedores = pgTable('vendedores', {
  vendedor_id: text('vendedor_id').primaryKey(),
  nome: text('nome').notNull(),
  frete_padrao_centavos: integer('frete_padrao_centavos'),
  seq: seq(),
}, (t) => [check('vendedores_frete_nao_negativo', sql`${t.frete_padrao_centavos} >= 0`)])

export const ofertas = pgTable('ofertas', {
  vendedor_id: text('vendedor_id').notNull().references(() => vendedores.vendedor_id, { onDelete: 'cascade' }),
  carta_id: text('carta_id').notNull().references(() => cartas.carta_id, { onDelete: 'restrict' }),
  valor_centavos: integer('valor_centavos').notNull(),
  quantidade: integer('quantidade').notNull(),
  seq: seq(),
}, (t) => [
  primaryKey({ columns: [t.vendedor_id, t.carta_id] }),
  check('ofertas_valor_nao_negativo', sql`${t.valor_centavos} >= 0`),
  check('ofertas_quantidade_nao_negativa', sql`${t.quantidade} >= 0`),
])

export const referencias = pgTable('referencias', {
  carta_id: text('carta_id').primaryKey().references(() => cartas.carta_id, { onDelete: 'restrict' }),
  valor_centavos: integer('valor_centavos').notNull(),
  alterado_em: timestamp('alterado_em', { withTimezone: true, mode: 'date' }).notNull(),
}, (t) => [check('referencias_valor_nao_negativo', sql`${t.valor_centavos} >= 0`)])

export const pacotes = pgTable('pacotes', {
  pacote_id: text('pacote_id').primaryKey(),
  nome: text('nome').notNull(),
  frete_referencia_centavos: integer('frete_referencia_centavos'),
  seq: seq(),
}, (t) => [check('pacotes_frete_nao_negativo', sql`${t.frete_referencia_centavos} >= 0`)])

export const pacote_itens = pgTable('pacote_itens', {
  pacote_id: text('pacote_id').notNull().references(() => pacotes.pacote_id, { onDelete: 'cascade' }),
  carta_id: text('carta_id').notNull().references(() => cartas.carta_id, { onDelete: 'restrict' }),
  quantidade: integer('quantidade').notNull(),
  seq: seq(),
}, (t) => [
  primaryKey({ columns: [t.pacote_id, t.carta_id] }),
  check('pacote_itens_quantidade_minima', sql`${t.quantidade} >= 1`),
])

export const pacote_fretes = pgTable('pacote_fretes', {
  pacote_id: text('pacote_id').notNull().references(() => pacotes.pacote_id, { onDelete: 'cascade' }),
  vendedor_id: text('vendedor_id').notNull().references(() => vendedores.vendedor_id, { onDelete: 'cascade' }),
  frete_centavos: integer('frete_centavos').notNull(),
}, (t) => [
  primaryKey({ columns: [t.pacote_id, t.vendedor_id] }),
  check('pacote_fretes_nao_negativo', sql`${t.frete_centavos} >= 0`),
])
