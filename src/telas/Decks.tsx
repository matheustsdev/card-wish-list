// Decks: a lista de decks com progresso e o que falta comprar (CT-06, E2E-01).
import { useState } from 'react'
import { Capa } from '../components/Capa.tsx'
import { DialogoLista } from '../components/DialogoLista.tsx'
import { Link } from '../components/Navegacao.tsx'
import { resumo } from '../lib/calc/index.ts'
import { formatarReais, plural } from '../lib/formato.ts'
import type { Abrir } from '../lib/destinos.ts'
import type { Dados } from '../lib/modelo.ts'

export function Decks({ dados, navegar, abrir }: { dados: Dados; navegar: (para: string) => void; abrir: (d: Abrir) => void }) {
  const [novo, setNovo] = useState(false)
  const decks = dados.listas.filter((l) => l.tipo === 'deck').map((l) => ({ lista: l, r: resumo(dados, l.lista_id) }))
  const faltam = decks.reduce((a, d) => a + d.r.faltam, 0)

  return (
    <>
      <div className="title-row">
        <div>
          <h1>Decks</h1>
          <p>{`${plural(decks.length, 'deck', 'decks')}, ${plural(faltam, 'carta falta', 'cartas faltam')}`}</p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={() => abrir({ tipo: 'importar', destino: 'novo:deck' })}>Importar</button>
          <button type="button" className="btn primary" onClick={() => setNovo(true)}>Novo deck</button>
        </div>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Deck</th>
              <th className="num hide-phone">Cartas</th>
              <th className="hide-phone">Progresso</th>
              <th className="num hide-phone">Faltam</th>
              <th className="num hide-phone">Falta, pela referência</th>
            </tr>
          </thead>
          <tbody>
            {decks.length === 0 && (
              <tr><td colSpan={5}><div className="empty">Nenhum deck ainda. Crie um ou importe de um texto.</div></td></tr>
            )}
            {decks.map(({ lista: l, r }) => (
              <tr key={l.lista_id}>
                <td>
                  <div className="who">
                    <Capa dados={dados} listaId={l.lista_id} classe="thumb" />
                    <div style={{ minWidth: 0 }}>
                      <Link para={`/lista/${l.lista_id}`} navegar={navegar}><b>{l.nome}</b></Link>
                      <span className="faint" style={{ display: 'block' }}>{plural(dados.itens.filter((i) => i.lista_id === l.lista_id).length, 'carta diferente', 'cartas diferentes')}</span>
                      <span className="faint only-phone">{`${r.obtidas} de ${r.total} obtidas · faltam ${r.faltam}`}</span>
                    </div>
                  </div>
                </td>
                <td className="num hide-phone">{r.total}</td>
                <td className="hide-phone" style={{ width: 200 }}>
                  <span className="track"><i style={{ width: `${r.progresso * 100}%` }} /></span>
                  <span className="faint">{`${r.obtidas} de ${r.total} obtidas`}</span>
                </td>
                <td className="num hide-phone">{r.faltam}</td>
                <td className="num hide-phone">{formatarReais(r.custoPelaReferencia)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {novo && <DialogoLista modo="novo" tipo="deck" navegar={navegar} onFechar={() => setNovo(false)} />}
    </>
  )
}
