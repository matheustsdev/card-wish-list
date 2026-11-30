// Links dos 5 módulos (barra lateral e barra inferior) e o link interno que navega sem recarregar.
import { type MouseEvent, type ReactNode } from 'react'
import { MODULOS, type Modulo } from '../lib/rota.tsx'

/** Link interno. Ctrl/Cmd/clique do meio seguem o comportamento do navegador. */
export function Link({ para, navegar, atual, className, children }: {
  para: string
  navegar: (para: string) => void
  atual?: boolean
  className?: string
  children: ReactNode
}) {
  const aoClicar = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navegar(para)
  }
  return (
    <a href={para} onClick={aoClicar} className={className} aria-current={atual ? 'page' : undefined}>
      {children}
    </a>
  )
}

export function Navegacao({ atual, navegar }: { atual: Modulo | null; navegar: (para: string) => void }) {
  return (
    <>
      {MODULOS.map((m) => (
        <Link key={m.id} para={m.para} navegar={navegar} atual={atual === m.id}>
          <svg className="i" viewBox="0 0 16 16" aria-hidden="true">{m.icone}</svg>
          {m.nome}
        </Link>
      ))}
    </>
  )
}
