// Abre a aplicação inteira numa rota, com o servidor simulado, para os testes de tela (CT-xx).
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App.tsx'
import { servidorFalso } from './servidor-falso.ts'

export async function abrir(caminho = '/', opcoes: Parameters<typeof servidorFalso>[0] = {}) {
  const servidor = servidorFalso(opcoes)
  window.history.pushState(null, '', caminho)
  const user = userEvent.setup()
  render(<App />)
  return { user, servidor }
}

/** Valor em reais como aparece na tela, aceitando o espaço não separável do Intl: reais('1.202,00'). */
export const reais = (valor: string) => new RegExp(`R\\$\\s${valor.replace(/\./g, '\\.')}`)

/** O diálogo aberto com o título dado. */
export const dialogo = async (titulo: string | RegExp) => screen.findByRole('dialog', { name: titulo })

/** A linha de tabela que contém o texto. */
export const linha = (texto: string | RegExp) => {
  const encontradas = screen.getAllByRole('row').filter((r) => (typeof texto === 'string' ? r.textContent?.includes(texto) : texto.test(r.textContent ?? '')))
  if (encontradas.length !== 1) throw new Error(`esperava 1 linha com ${texto}, achei ${encontradas.length}`)
  return within(encontradas[0])
}
