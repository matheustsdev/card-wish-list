// Importação de texto e busca de cartas (Tarefa 06). Funções puras, exceto a chamada à busca do servidor.
import { nomeCompleto } from '../formato.ts'
import type { Carta } from '../modelo.ts'

export type LinhaLida = { quantidade: number; nome: string; valida: boolean }

export type Status = 'buscando' | 'encontrada' | 'ambigua' | 'nao_encontrada' | 'erro'

export type LinhaRevisao = {
  quantidade: number
  nome: string
  status: Status
  opcoes: Carta[]
  carta: Carta | null
  descartada: boolean
  /** `false` quando a quantidade é zero: a linha precisa ser descartada, nunca importada em silêncio. */
  valida?: boolean
}

export type Classificacao = Pick<LinhaRevisao, 'status' | 'opcoes' | 'carta'>

const PADRAO = /^(\d+)x?\s+(.+)$/i

/** "4 Nome", "4x Nome" ou só "Nome" (quantidade 1). Linhas em branco somem; "0 Nome" fica inválida. */
export function lerLinhas(texto: string): LinhaLida[] {
  return texto
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const m = PADRAO.exec(l)
      if (!m) return { quantidade: 1, nome: l, valida: true }
      const quantidade = Number(m[1])
      return { quantidade, nome: m[2].trim(), valida: quantidade >= 1 }
    })
}

const norma = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim()

/** Uma correspondência exata de nome e versão ganha da busca; sem exata, vários resultados são ambíguos. */
export function classificar(nome: string, resultado: Carta[] | Error): Classificacao {
  if (resultado instanceof Error) return { status: 'erro', opcoes: [], carta: null }
  if (resultado.length === 0) return { status: 'nao_encontrada', opcoes: [], carta: null }
  const alvo = norma(nome)
  const exatas = resultado.filter((c) => norma(nomeCompleto(c)) === alvo)
  const opcoes = exatas.length ? exatas : resultado
  if (opcoes.length === 1) return { status: 'encontrada', opcoes, carta: opcoes[0] }
  return { status: 'ambigua', opcoes, carta: null }
}

/** Só salva com pelo menos uma linha ativa e todas as ativas resolvidas (D5). */
export function podeSalvar(linhas: LinhaRevisao[]): boolean {
  const ativas = linhas.filter((l) => !l.descartada)
  return ativas.length > 0 && ativas.every((l) => l.carta !== null && l.valida !== false)
}

const PAUSA_MS = 50
const pausa = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/** Uma busca por vez, com pausa entre elas (RNF-01). Termo repetido é buscado uma vez só. Falha vira Error daquele termo. */
export async function buscarEmSequencia(
  termos: string[],
  buscar: (q: string) => Promise<Carta[]>,
): Promise<Map<string, Carta[] | Error>> {
  const resultados = new Map<string, Carta[] | Error>()
  for (const [n, q] of [...new Set(termos)].entries()) {
    if (n > 0) await pausa(PAUSA_MS)
    try {
      resultados.set(q, await buscar(q))
    } catch (e) {
      resultados.set(q, e instanceof Error ? e : new Error('busca falhou'))
    }
  }
  return resultados
}

/** Chama a busca do servidor. Resposta fora do formato vira erro, como uma falha de rede. */
export async function buscarCartas(q: string, sinal?: AbortSignal): Promise<Carta[]> {
  const r = await fetch(`/api/cartas/busca?q=${encodeURIComponent(q)}`, { signal: sinal })
  const corpo = (await r.json().catch(() => null)) as { cartas?: Carta[] } | null
  const cartas = corpo?.cartas
  if (!r.ok || !Array.isArray(cartas)) throw new Error(`busca recusada (${r.status})`)
  return cartas
}

/** Busca e classifica um nome. Nunca lança: a falha vira o estado `erro` da linha. */
export const pesquisar = (nome: string): Promise<Classificacao> =>
  buscarCartas(nome).then(
    (cartas) => classificar(nome, cartas),
    (e: unknown) => classificar(nome, e instanceof Error ? e : new Error('busca falhou')),
  )
