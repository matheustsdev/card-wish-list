// Listas: as listas que não são deck, com o deck de origem e o total pela referência (CT-07, E2E-02).
import { useState } from 'react'
import { DialogoLista } from '../components/DialogoLista.tsx'
import { Link } from '../components/Navegacao.tsx'
import { resumo } from '../lib/calc/index.ts'
import { formatarReais, plural } from '../lib/formato.ts'
import type { Abrir } from '../lib/destinos.ts'
import type { Dados } from '../lib/modelo.ts'

export function Listas({ dados, navegar, abrir }: { dados: Dados; navegar: (para: string) => void; abrir: (d: Abrir) => void }) {
  const [nova, setNova] = useState(false)
  const listas = dados.listas.filter((l) => l.tipo !== 'deck').map((l) => ({ lista: l, r: resumo(dados, l.lista_id) }))
  const cartas = listas.reduce((a, x) => a + x.r.total, 0)

  return (
    <>
      <div className="title-row">
        <div>
          <h1>Listas</h1>
          <p>{`${plural(listas.length, 'lista', 'listas')}, ${plural(cartas, 'carta', 'cartas')}`}</p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={() => abrir({ tipo: 'importar', destino: 'novo:lista' })}>Importar</button>
          <button type="button" className="btn primary" onClick={() => setNova(true)}>Nova lista</button>
        </div>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Lista</th>
              <th className="num hide-phone">Cartas</th>
              <th className="num hide-phone">Sem oferta</th>
              <th className="num hide-phone">Total pela referência</th>
            </tr>
          </thead>
          <tbody>
            {listas.length === 0 && (
              <tr><td colSpan={4}><div className="empty">Nenhuma lista ainda. Crie uma aqui ou a partir de um deck.</div></td></tr>
            )}
            {listas.map(({ lista: l, r }) => {
              const origem = dados.listas.find((x) => x.lista_id === l.origem_lista_id)
              return (
                <tr key={l.lista_id}>
                  <td>
                    <div className="who">
                      <div style={{ minWidth: 0 }}>
                        <Link para={`/lista/${l.lista_id}`} navegar={navegar}><b>{l.nome}</b></Link>
                        <span className="faint" style={{ display: 'block' }}>{origem ? `de ${origem.nome}` : 'Sem deck de origem'}</span>
                        <span className="faint only-phone">{`${plural(r.total, 'carta', 'cartas')} · ${formatarReais(r.custoPelaReferencia)} pela referência`}</span>
                      </div>
                    </div>
                  </td>
                  <td className="num hide-phone">{r.total}</td>
                  <td className="num hide-phone">{r.semOferta}</td>
                  <td className="num hide-phone">{formatarReais(r.custoPelaReferencia)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {nova && <DialogoLista modo="novo" tipo="want" navegar={navegar} onFechar={() => setNova(false)} />}
    </>
  )
}
