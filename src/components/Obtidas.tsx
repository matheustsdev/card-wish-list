// Marcadores de obtidas de uma carta: uma bolinha por cópia. Clicar no valor atual desfaz uma marca.
import { falta } from '../lib/calc/index.ts'
import type { Item } from '../lib/modelo.ts'

export function Obtidas({ item, nome, aoMarcar }: { item: Item; nome: string; aoMarcar: (valor: number) => void }) {
  const restante = falta(item)
  return (
    <div className="pips">
      {Array.from({ length: item.quantidade }, (_, n) => (
        <button
          key={n}
          type="button"
          className={`pip ${n < item.obtidas ? 'on' : ''}`}
          aria-label={`${nome}: marcar ${n + 1} de ${item.quantidade} obtidas`}
          onClick={() => aoMarcar(n + 1)}
        >
          <svg viewBox="0 0 16 18" aria-hidden="true"><path d="M8 1 15 5v8l-7 4-7-4V5z" /></svg>
        </button>
      ))}
      <span className="state">{restante ? `falta ${restante}` : 'completa'}</span>
    </div>
  )
}
