// Fila de gravação otimista (RNF-08). Um lote por vez, na ordem. Nada se perde em silêncio.
import { CHAVES, type Operacao } from '../modelo.ts'

type Entrada = { ops: Operacao[]; desfazer?: () => void; refazer?: () => void }
type Opcoes = { desfazer?: () => void; refazer?: () => void }

/** Dois upserts da mesma linha: a segunda alteração substitui a primeira (UT-41). */
const mesmaLinha = (a: Operacao[], b: Operacao[]) => {
  const [x, y] = [a[0], b[0]]
  if (a.length !== 1 || b.length !== 1 || x.tipo !== 'upsert' || y.tipo !== 'upsert' || x.tabela !== y.tabela) return false
  const [lx, ly] = [x.linha as Record<string, unknown>, y.linha as Record<string, unknown>]
  return (CHAVES[x.tabela] as readonly string[]).every((c) => lx[c] === ly[c])
}

/**
 * `enviar` faz uma chamada ao servidor. `aoMudar` avisa a interface quando a fila muda de estado.
 * Na falha, a fila chama `desfazer` do lote e para: os seguintes esperam `tentarDeNovo`, que chama `refazer` e reenvia.
 */
export function criarFila(enviar: (ops: Operacao[]) => Promise<void>, aoMudar: () => void = () => {}) {
  const pendentes: Entrada[] = []
  let rodando = false
  let erro: Error | null = null
  const aguardadores: (() => void)[] = []

  const ocioso = () => !rodando && (!pendentes.length || erro !== null)
  const avisar = () => {
    aoMudar()
    if (ocioso()) aguardadores.splice(0).forEach((resolver) => resolver())
  }

  async function drenar() {
    if (rodando) return
    rodando = true
    while (pendentes.length && !erro) {
      const atual = pendentes[0]
      try {
        await enviar(atual.ops)
        pendentes.shift()
      } catch (e) {
        erro = e instanceof Error ? e : new Error(String(e))
        atual.desfazer?.()
      }
    }
    rodando = false
    avisar()
  }

  return {
    adicionar(ops: Operacao[], opcoes: Opcoes = {}) {
      const ultima = pendentes.at(-1)
      // A entrada em andamento ou com falha não pode mudar: já foi (ou está sendo) enviada.
      const emCurso = ultima !== undefined && ultima === pendentes[0] && (rodando || erro !== null)
      if (ultima && !emCurso && mesmaLinha(ultima.ops, ops)) {
        // Mantém o desfazer do primeiro: reverter volta ao valor salvo antes da sequência.
        ultima.ops = ops
        ultima.refazer = opcoes.refazer ?? ultima.refazer
      } else {
        pendentes.push({ ops, desfazer: opcoes.desfazer, refazer: opcoes.refazer })
      }
      void drenar()
      avisar()
    },
    /** Resolve quando não há envio em andamento: fila vazia ou parada por erro. */
    aguardar: () => new Promise<void>((resolver) => { aguardadores.push(resolver); if (ocioso()) avisar() }),
    erro: () => erro,
    /** Refaz o lote que falhou e segue com os próximos. */
    tentarDeNovo() {
      if (!erro) return Promise.resolve()
      erro = null
      pendentes[0]?.refazer?.()
      avisar()
      return drenar()
    },
  }
}
