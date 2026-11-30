// Cartas de uma lista em tabela, com quantidade ajustável e, em deck, as obtidas.
import { cartaDe, melhorOferta } from '../lib/calc/index.ts'
import { formatarReais, nomeCompleto } from '../lib/formato.ts'
import type { Dados, Item } from '../lib/modelo.ts'
import { Obtidas } from './Obtidas.tsx'

type Props = {
  dados: Dados
  itens: Item[]
  deck: boolean
  aoAbrir: (cartaId: string) => void
  aoMarcar: (cartaId: string, valor: number) => void
  aoQuantidade: (cartaId: string, quantidade: number) => void
}

export function CartaTabela({ dados, itens, deck, aoAbrir, aoMarcar, aoQuantidade }: Props) {
  return (
    <table>
      <thead>
        <tr>
          <th>Carta</th>
          <th className="num">Quantidade</th>
          {deck && <th className="hide-phone">Obtidas</th>}
          <th className="num hide-phone">Referência</th>
          <th className="num hide-phone">Melhor oferta</th>
        </tr>
      </thead>
      <tbody>
        {itens.map((item) => {
          const carta = cartaDe(dados, item.carta_id)
          if (!carta) return null
          const nome = nomeCompleto(carta)
          const referencia = dados.referencias.find((r) => r.carta_id === carta.carta_id)
          const melhor = melhorOferta(dados, carta.carta_id)
          const vendedor = melhor && dados.vendedores.find((v) => v.vendedor_id === melhor.vendedor_id)
          return (
            <tr key={item.carta_id}>
              <td>
                <div className="who">
                  <img className="thumb" src={carta.imagem_url} alt="" loading="lazy" />
                  <div style={{ minWidth: 0 }}>
                    <button type="button" className="link-btn" onClick={() => aoAbrir(carta.carta_id)}>{carta.nome}</button>
                    <span className="faint" style={{ display: 'block' }}>{[carta.versao, carta.colecao].filter(Boolean).join(' · ')}</span>
                  </div>
                </div>
              </td>
              <td className="num">
                <span className="stepper">
                  <button type="button" aria-label={`Diminuir quantidade de ${carta.nome}`} onClick={() => aoQuantidade(carta.carta_id, item.quantidade - 1)}>−</button>
                  <output>{item.quantidade}</output>
                  <button type="button" aria-label={`Aumentar quantidade de ${carta.nome}`} onClick={() => aoQuantidade(carta.carta_id, item.quantidade + 1)}>+</button>
                </span>
              </td>
              {deck && (
                <td className="hide-phone">
                  <Obtidas item={item} nome={nome} aoMarcar={(v) => aoMarcar(carta.carta_id, v)} />
                </td>
              )}
              <td className="num hide-phone">{referencia ? formatarReais(referencia.valor_centavos) : <span className="faint">—</span>}</td>
              <td className="num hide-phone">
                {melhor
                  ? <>{formatarReais(melhor.valor_centavos)}<br /><span className="faint">{vendedor ? vendedor.nome : ''}</span></>
                  : <span className="faint">—</span>}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
