// Valor de referência de uma carta (RF-14). Grava com Enter ou ao sair do campo. Texto inválido volta ao valor guardado.
import { useState } from 'react'
import { useAcoes } from '../lib/dados/acoes.ts'
import { valorDeCampo } from '../lib/formato.ts'

type Props = { cartaId: string; valor: number | null; rotulo: string }

/** A chave é o valor guardado: quando ele muda, o campo volta a começar com o novo texto. */
export function CampoReferencia(props: Props) {
  return <Campo key={valorDeCampo(props.valor)} {...props} />
}

function Campo({ cartaId, valor, rotulo }: Props) {
  const acoes = useAcoes()
  const [texto, setTexto] = useState(valorDeCampo(valor))
  const gravar = () => {
    acoes.definirReferencia(cartaId, texto)
    setTexto(valorDeCampo(valor))
  }
  return (
    <input
      type="text"
      className="field"
      inputMode="decimal"
      aria-label={rotulo}
      value={texto}
      placeholder="—"
      onChange={(e) => setTexto(e.target.value)}
      onKeyDown={(e) => { if (e.key === 'Enter') gravar() }}
      onBlur={gravar}
    />
  )
}
