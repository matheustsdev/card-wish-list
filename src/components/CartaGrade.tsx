// Cartas de uma lista em grade. Em deck, o cartão mostra as obtidas; em lista, a menor oferta.
import { cartaDe, estadoDaCarta, melhorOferta } from '../lib/calc/index.ts'
import { formatarReais, nomeCompleto } from '../lib/formato.ts'
import type { Dados, Item } from '../lib/modelo.ts'
import { Obtidas } from './Obtidas.tsx'

type Props = {
  dados: Dados
  itens: Item[]
  deck: boolean
  aoAbrir: (cartaId: string) => void
  aoMarcar: (cartaId: string, valor: number) => void
  /** Com seleção, cada carta ganha uma caixa "Selecionar <nome>" (RF-21). */
  selecao?: Set<string>
  aoSelecionar?: (cartaId: string) => void
}

export function CartaGrade({ dados, itens, deck, aoAbrir, aoMarcar, selecao, aoSelecionar }: Props) {
  return (
    <div className="grid">
      {itens.map((item) => {
        const carta = cartaDe(dados, item.carta_id)
        if (!carta) return null
        const nome = nomeCompleto(carta)
        const melhor = melhorOferta(dados, carta.carta_id)
        return (
          <div key={item.carta_id} className="tile" data-estado={estadoDaCarta(item, deck)}>
            <button type="button" className="art" aria-label={`Ver ${nome}`} onClick={() => aoAbrir(carta.carta_id)}>
              <img src={carta.imagem_url} alt="" loading="lazy" />
            </button>
            {/* Fora do botão: texto visível dentro dele teria de estar no nome "Ver <carta>" (axe, label-content-name-mismatch). */}
            <span className="qty">{item.quantidade}x</span>
            {selecao && (
              <input type="checkbox" className="check" aria-label={`Selecionar ${nome}`} checked={selecao.has(carta.carta_id)} onChange={() => aoSelecionar?.(carta.carta_id)} />
            )}
            <b title={carta.nome}>{carta.nome}</b>
            <span className="faint">{carta.versao}</span>
            {deck
              ? <Obtidas item={item} nome={carta.nome} aoMarcar={(v) => aoMarcar(carta.carta_id, v)} />
              : <div className="faint" style={{ marginTop: 6 }}>{melhor ? `a partir de ${formatarReais(melhor.valor_centavos)}` : 'sem oferta'}</div>}
          </div>
        )
      })}
    </div>
  )
}
