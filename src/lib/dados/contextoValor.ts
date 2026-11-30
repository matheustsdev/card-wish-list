// Forma do contexto de dados e o hook que o lê. Fica fora do componente para o fast refresh funcionar.
import { createContext, useContext } from 'react'
import type { Dados, Operacao } from '../modelo.ts'

export type Estado = { status: 'carregando' } | { status: 'erro' } | { status: 'pronto'; dados: Dados }

export type Contexto = {
  estado: Estado
  recarregar: () => void
  /**
   * Muda a tela na hora (`aplicar`) e envia o lote. Se a gravação falhar, `reverter` volta a tela ao valor salvo,
   * e "Tentar de novo" aplica `aplicar` outra vez.
   */
  alterar: (aplicar: (d: Dados) => Dados, ops: Operacao[], reverter: (d: Dados) => Dados) => void
  erroGravacao: () => Error | null
  tentarGravarDeNovo: () => void
}

export const Ctx = createContext<Contexto | null>(null)

export function useDados() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useDados fora de DadosProvider')
  return c
}
