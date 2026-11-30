// Vendedores: onde comprar o que falta (menor oferta por carta) e os locais de compra com frete e ofertas (CT-16, E2E-14).
import { useState } from 'react'
import { DialogoVendedor } from '../components/DialogoVendedor.tsx'
import { ondeComprar } from '../lib/calc/index.ts'
import { formatarReais, nomeCompleto, plural } from '../lib/formato.ts'
import type { Dados, Vendedor } from '../lib/modelo.ts'

type Dialogo = { tipo: 'novo' } | { tipo: 'editar'; vendedor: Vendedor } | null

export function Vendedores({ dados }: { dados: Dados }) {
  const [dialogo, setDialogo] = useState<Dialogo>(null)
  const nomeDo = (id: string) => dados.vendedores.find((v) => v.vendedor_id === id)?.nome ?? ''
  const compras = ondeComprar(dados)
  const ofertas = dados.ofertas.length

  return (
    <>
      <div className="title-row">
        <div>
          <h1>Vendedores</h1>
          <p>{`${plural(dados.vendedores.length, 'vendedor', 'vendedores')}, ${plural(ofertas, 'oferta registrada', 'ofertas registradas')}`}</p>
        </div>
        <div className="actions">
          <button type="button" className="btn primary" onClick={() => setDialogo({ tipo: 'novo' })}>Novo vendedor</button>
        </div>
      </div>

      <h2 className="text-base font-semibold">Onde comprar o que falta</h2>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Carta</th>
              <th className="num">Faltam</th>
              <th className="num">Menor oferta</th>
              <th>Vendedor</th>
            </tr>
          </thead>
          <tbody>
            {compras.length === 0 && (
              <tr><td colSpan={4}><div className="empty">Nada falta nas suas listas.</div></td></tr>
            )}
            {compras.map(({ carta, faltam, melhor }) => (
              <tr key={carta.carta_id}>
                <td>{nomeCompleto(carta)}</td>
                <td className="num">{faltam}</td>
                <td className="num">{melhor ? formatarReais(melhor.valor_centavos) : '—'}</td>
                <td>{melhor ? nomeDo(melhor.vendedor_id) : 'Sem oferta'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="text-base font-semibold">Locais de compra</h2>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Vendedor</th>
              <th className="num">Frete padrão</th>
              <th className="num">Ofertas</th>
            </tr>
          </thead>
          <tbody>
            {dados.vendedores.map((v) => (
              <tr key={v.vendedor_id}>
                <td>
                  <div className="who">
                    <b>{v.nome}</b>
                    <button type="button" className="btn text" onClick={() => setDialogo({ tipo: 'editar', vendedor: v })}>Editar</button>
                  </div>
                </td>
                <td className="num">{v.frete_padrao_centavos === null ? '—' : formatarReais(v.frete_padrao_centavos)}</td>
                <td className="num">{dados.ofertas.filter((o) => o.vendedor_id === v.vendedor_id).length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {dialogo?.tipo === 'novo' && <DialogoVendedor dados={dados} vendedor={null} onFechar={() => setDialogo(null)} />}
      {dialogo?.tipo === 'editar' && <DialogoVendedor dados={dados} vendedor={dialogo.vendedor} onFechar={() => setDialogo(null)} />}
    </>
  )
}
