// Dados carregados uma vez, com a fila de gravação. Falha de leitura nunca vira banco vazio (Tarefa 04).
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import type { Dados, Operacao } from '../modelo.ts'
import { criarFila } from './fila.ts'
import { type Contexto, type Estado, Ctx } from './contextoValor.ts'

async function enviarLote(ops: Operacao[]) {
  const resposta = await fetch('/api/gravar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ operacoes: ops }),
  })
  // O corpo tem de ser lido: sem isso a requisição continua ativa para o navegador, e o networkidle nunca chega.
  const corpo = (await resposta.json().catch(() => null)) as { ok?: boolean } | null
  if (!resposta.ok || corpo?.ok !== true) throw new Error(`gravação recusada (${resposta.status})`)
}

export function DadosProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ status: 'carregando' })
  // Cada mudança na fila sobe este contador, para que o contexto mude e os componentes releiam o erro.
  const [, subirVersao] = useState(0)
  const mudou = useCallback(() => subirVersao((n) => n + 1), [])
  const fila = useRef<ReturnType<typeof criarFila> | null>(null)
  fila.current ??= criarFila(enviarLote, mudou)

  // Só busca. Quem quer voltar ao carregando (Tentar de novo) muda o estado antes de chamar.
  const buscar = useCallback(() => {
    fetch('/api/dados')
      .then((r) => (r.ok ? (r.json() as Promise<Dados>) : Promise.reject(new Error(`leitura recusada (${r.status})`))))
      .then((dados) => setEstado({ status: 'pronto', dados }))
      .catch(() => setEstado({ status: 'erro' }))
  }, [])

  useEffect(() => { buscar() }, [buscar])

  const recarregar = useCallback(() => {
    setEstado({ status: 'carregando' })
    buscar()
  }, [buscar])

  const mudar = (f: (d: Dados) => Dados) =>
    setEstado((atual) => (atual.status === 'pronto' ? { status: 'pronto', dados: f(atual.dados) } : atual))

  const valor: Contexto = {
    estado,
    recarregar,
    alterar: (aplicar, ops, reverter) => {
      mudar(aplicar)
      fila.current?.adicionar(ops, { desfazer: () => mudar(reverter), refazer: () => mudar(aplicar) })
    },
    erroGravacao: () => fila.current?.erro() ?? null,
    tentarGravarDeNovo: () => { void fila.current?.tentarDeNovo() },
  }

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}
