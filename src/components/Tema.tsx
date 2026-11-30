// Seletor de tema e tinta (RF-26). A escolha fica no aparelho (localStorage), nunca no banco.
import { useState } from 'react'

const TEMAS = [['preto', 'Preto'], ['grafite', 'Grafite'], ['claro', 'Claro']] as const
const TINTAS = [
  ['ambar', 'Âmbar', '#f2b33d'], ['ametista', 'Ametista', '#bd94f2'], ['esmeralda', 'Esmeralda', '#4cc38a'],
  ['rubi', 'Rubi', '#f0596b'], ['safira', 'Safira', '#4cb3f0'], ['aco', 'Aço', '#9aa4ae'],
] as const

type Escolha = { theme: string; ink: string }

// O index.html já aplicou o tema salvo antes da primeira pintura. Aqui só lemos o que está aplicado.
const lerAplicado = (): Escolha => ({
  theme: document.documentElement.dataset.theme ?? 'preto',
  ink: document.documentElement.dataset.ink ?? 'ambar',
})

export function Tema() {
  const [aberto, setAberto] = useState(false)
  const [escolha, setEscolha] = useState<Escolha>(lerAplicado)

  const escolher = (chave: keyof Escolha, valor: string) => {
    const nova = { ...escolha, [chave]: valor }
    setEscolha(nova)
    document.documentElement.dataset.theme = nova.theme
    document.documentElement.dataset.ink = nova.ink
    try {
      localStorage.setItem('cwl-tema', JSON.stringify(nova))
    } catch {
      // Sem armazenamento (modo privado, por exemplo): a escolha vale só nesta página.
    }
  }

  return (
    <div className="theme">
      <button type="button" className="icon-btn" aria-label="Alterar tema" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        <svg className="i" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" /><path d="M8 2a6 6 0 0 1 0 12z" fill="currentColor" /></svg>
      </button>
      {aberto && (
        <div className="theme-pop">
          <fieldset>
            <legend>Tema</legend>
            {TEMAS.map(([valor, nome]) => (
              <label key={valor} className="opt">
                <input type="radio" name="cwl-theme" value={valor} checked={escolha.theme === valor} onChange={() => escolher('theme', valor)} />
                {nome}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Tinta</legend>
            {TINTAS.map(([valor, nome, cor]) => (
              <label key={valor} className="opt">
                <input type="radio" name="cwl-ink" value={valor} checked={escolha.ink === valor} onChange={() => escolher('ink', valor)} />
                <i style={{ background: cor }} aria-hidden="true" />
                {nome}
              </label>
            ))}
          </fieldset>
        </div>
      )}
    </div>
  )
}
