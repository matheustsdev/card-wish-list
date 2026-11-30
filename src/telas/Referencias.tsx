// Referências: o valor de referência de cada carta do catálogo, com a data da última alteração (RF-14, RF-15, CT-18).
import { useState } from 'react'
import { CampoReferencia } from '../components/CampoReferencia.tsx'
import { formatarData, nomeCompleto, plural } from '../lib/formato.ts'
import type { Dados } from '../lib/modelo.ts'

export function Referencias({ dados }: { dados: Dados }) {
  const [filtro, setFiltro] = useState('')
  const termo = filtro.trim().toLowerCase()
  const cartas = [...dados.cartas]
    .sort((a, b) => nomeCompleto(a).localeCompare(nomeCompleto(b), 'pt-BR'))
    .filter((c) => nomeCompleto(c).toLowerCase().includes(termo))
  const com = dados.referencias.length
  const sem = dados.cartas.length - com

  return (
    <>
      <div className="title-row">
        <div>
          <h1>Referências</h1>
          <p>{`${plural(com, 'carta com valor', 'cartas com valor')}, ${sem} sem valor`}</p>
        </div>
      </div>

      <input
        type="search"
        className="field"
        aria-label="Filtrar por nome"
        placeholder="Filtrar por nome"
        value={filtro}
        onChange={(e) => setFiltro(e.target.value)}
      />

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Carta</th>
              <th className="num">Valor de referência (R$)</th>
              <th className="hide-phone">Alterada em</th>
            </tr>
          </thead>
          <tbody>
            {cartas.length === 0 && (
              <tr><td colSpan={3}><div className="empty">Nenhuma carta encontrada.</div></td></tr>
            )}
            {cartas.map((c) => {
              const ref = dados.referencias.find((r) => r.carta_id === c.carta_id)
              const nome = nomeCompleto(c)
              return (
                <tr key={c.carta_id}>
                  <td>{nome}</td>
                  <td className="num">
                    <CampoReferencia cartaId={c.carta_id} valor={ref?.valor_centavos ?? null} rotulo={`Valor de referência de ${nome}`} />
                  </td>
                  <td className="hide-phone">{ref ? formatarData(ref.alterado_em) : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}
