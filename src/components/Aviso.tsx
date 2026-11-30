// Aviso curto na parte de baixo da tela (toast). Some sozinho depois de 3,6 s, como no protótipo.
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { AvisoCtx } from '../lib/avisoContexto.ts'

export function AvisoProvider({ children }: { children: ReactNode }) {
  const [mensagem, setMensagem] = useState('')
  const timer = useRef<number | undefined>(undefined)

  const avisar = useCallback((texto: string) => {
    setMensagem(texto)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMensagem(''), 3600)
  }, [])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <AvisoCtx.Provider value={avisar}>
      {children}
      {mensagem && <div className="toast" role="status">{mensagem}</div>}
    </AvisoCtx.Provider>
  )
}
