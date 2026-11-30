// Módulos, caminhos e o roteamento pelo histórico do navegador. Sem biblioteca de rotas: são 6 caminhos.
import { type ReactNode, useCallback, useEffect, useState } from 'react'

export type Modulo = 'decks' | 'listas' | 'comparar' | 'referencias' | 'vendedores'

export const MODULOS: { id: Modulo; nome: string; para: string; icone: ReactNode }[] = [
  { id: 'decks', nome: 'Decks', para: '/decks', icone: <><rect x="5.5" y="3" width="8" height="11" rx="1" /><path d="M3 12.5V5" /></> },
  { id: 'listas', nome: 'Listas', para: '/listas', icone: <path d="M3 4h10M3 8h10M3 12h7" /> },
  { id: 'comparar', nome: 'Comparar', para: '/comparar', icone: <path d="M8 2v12M4 14h8M3 4h10M3 4 1.5 9h3zM13 4l-1.5 5h3z" /> },
  { id: 'referencias', nome: 'Referências', para: '/referencias', icone: <><path d="M8.5 2H14v5.5L7.5 14 2 8.5z" /><circle cx="11" cy="5" r=".6" /></> },
  { id: 'vendedores', nome: 'Vendedores', para: '/vendedores', icone: <path d="M2 6.5 3 3h10l1 3.5M3 7v6.5h10V7M2 6.5a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0M6.5 13.5V10h3v3.5" /> },
]

/**
 * Módulo de um caminho. `/lista/:id` pertence a Decks ou a Listas conforme o tipo da lista,
 * que só se conhece depois de carregar os dados: antes disso, nenhum módulo fica marcado.
 */
export function moduloDe(caminho: string, listaEhDeck?: boolean): Modulo | null {
  if (/^\/lista\/[^/]+$/.test(caminho)) return listaEhDeck === undefined ? null : listaEhDeck ? 'decks' : 'listas'
  return MODULOS.find((m) => m.para === caminho)?.id ?? 'decks'
}

export function useCaminho() {
  const [caminho, setCaminho] = useState(() => window.location.pathname)

  useEffect(() => {
    const ouvir = () => setCaminho(window.location.pathname)
    window.addEventListener('popstate', ouvir)
    return () => window.removeEventListener('popstate', ouvir)
  }, [])

  const navegar = useCallback((para: string) => {
    window.history.pushState(null, '', para)
    setCaminho(para)
  }, [])

  return { caminho, navegar }
}
