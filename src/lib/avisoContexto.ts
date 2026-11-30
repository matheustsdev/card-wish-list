// Função de aviso e o hook que a lê. Fica fora do componente para o fast refresh funcionar.
import { createContext, useContext } from 'react'

export const AvisoCtx = createContext<(mensagem: string) => void>(() => {})

export const useAviso = () => useContext(AvisoCtx)
