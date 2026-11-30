// Valida o lote que chega do navegador antes de abrir qualquer transação (UT-43).
// Tabela, coluna e tipo vêm de uma lista fechada: o que não estiver nela é recusado.
import { TABELAS, type Operacao, type Tabela } from '../../src/lib/modelo.ts'

export const LIMITE_LOTE = 500

// "?" no fim: aceita null. Todas as colunas são obrigatórias no upsert (a linha inteira vai no lote).
const COLUNAS = {
  cartas: { carta_id: 'texto', nome: 'texto', versao: 'texto', colecao: 'texto', numero: 'texto', custo: 'inteiro?', tinta: 'texto', imagem_url: 'texto' },
  listas: { lista_id: 'texto', nome: 'texto', tipo: 'texto', origem_lista_id: 'texto?' },
  itens: { lista_id: 'texto', carta_id: 'texto', quantidade: 'inteiro', obtidas: 'inteiro' },
  vendedores: { vendedor_id: 'texto', nome: 'texto', frete_padrao_centavos: 'inteiro?' },
  ofertas: { vendedor_id: 'texto', carta_id: 'texto', valor_centavos: 'inteiro', quantidade: 'inteiro' },
  referencias: { carta_id: 'texto', valor_centavos: 'inteiro', alterado_em: 'data' },
  pacotes: { pacote_id: 'texto', nome: 'texto', frete_referencia_centavos: 'inteiro?' },
  pacote_itens: { pacote_id: 'texto', carta_id: 'texto', quantidade: 'inteiro' },
  pacote_fretes: { pacote_id: 'texto', vendedor_id: 'texto', frete_centavos: 'inteiro' },
} satisfies Record<Tabela, Record<string, string>>

/** Erro de validação: a mensagem não tem dado sensível, pode voltar ao navegador. */
export class ErroLote extends Error {}

const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const valido = (tipo: string, v: unknown): boolean => {
  if (v === null) return tipo.endsWith('?')
  if (tipo.startsWith('texto')) return typeof v === 'string'
  if (tipo.startsWith('inteiro')) return Number.isSafeInteger(v) && (v as number) >= 0
  return typeof v === 'string' && !Number.isNaN(Date.parse(v))
}

const colunasDe = (tabela: unknown): Record<string, string> => {
  if (typeof tabela !== 'string' || !(TABELAS as readonly string[]).includes(tabela)) throw new ErroLote('tabela fora do modelo')
  return COLUNAS[tabela as Tabela]
}

function validarOperacao(op: unknown): Operacao {
  if (!ehObjeto(op)) throw new ErroLote('operação inválida')
  const colunas = colunasDe(op.tabela)
  if (op.tipo === 'upsert') {
    const linha = op.linha
    if (!ehObjeto(linha)) throw new ErroLote('linha ausente')
    for (const c of Object.keys(linha)) if (!Object.hasOwn(colunas, c)) throw new ErroLote(`coluna ${c} fora do modelo`)
    for (const [c, tipo] of Object.entries(colunas)) {
      if (!Object.hasOwn(linha, c) || !valido(tipo, linha[c])) throw new ErroLote(`${String(op.tabela)}.${c} inválido`)
    }
    return { tipo: 'upsert', tabela: op.tabela, linha } as Operacao
  }
  if (op.tipo === 'excluir') {
    const filtro = op.filtro
    if (!ehObjeto(filtro) || Object.keys(filtro).length === 0) throw new ErroLote('exclusão sem filtro')
    for (const [c, v] of Object.entries(filtro)) {
      if (!Object.hasOwn(colunas, c) || !(typeof v === 'string' || Number.isSafeInteger(v))) throw new ErroLote(`filtro inválido em ${c}`)
    }
    return { tipo: 'excluir', tabela: op.tabela, filtro } as Operacao
  }
  throw new ErroLote('tipo de operação desconhecido')
}

/** Devolve as operações já validadas, ou lança ErroLote. Nenhuma transação é aberta antes disso. */
export function validarLote(corpo: unknown): Operacao[] {
  const ops = ehObjeto(corpo) ? corpo.operacoes : undefined
  if (!Array.isArray(ops) || ops.length === 0 || ops.length > LIMITE_LOTE) {
    throw new ErroLote(`o lote precisa ter de 1 a ${LIMITE_LOTE} operações`)
  }
  return ops.map(validarOperacao)
}
