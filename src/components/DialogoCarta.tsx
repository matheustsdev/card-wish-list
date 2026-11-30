// Diálogo de uma carta: quantidade, obtidas, referência, ofertas e remoção da lista (RF-13, RF-14).
import { useState } from 'react'
import { cartaDe } from '../lib/calc/index.ts'
import { useAcoes } from '../lib/dados/acoes.ts'
import { formatarReais, nomeCompleto } from '../lib/formato.ts'
import type { Dados, Lista } from '../lib/modelo.ts'
import { CampoReferencia } from './CampoReferencia.tsx'
import { Confirmar, Dialogo } from './Dialogo.tsx'
import { FormOferta } from './FormOferta.tsx'
import { Obtidas } from './Obtidas.tsx'

type Props = { dados: Dados; lista: Lista; cartaId: string; navegar: (para: string) => void; onFechar: () => void }

export function DialogoCarta({ dados, lista, cartaId, navegar, onFechar }: Props) {
  const acoes = useAcoes()
  const [confirmando, setConfirmando] = useState(false)
  const carta = cartaDe(dados, cartaId)
  const item = dados.itens.find((i) => i.lista_id === lista.lista_id && i.carta_id === cartaId)
  const referencia = dados.referencias.find((r) => r.carta_id === cartaId)
  if (!carta) return null
  const nome = nomeCompleto(carta)
  const deck = lista.tipo === 'deck'
  const ofertas = dados.ofertas
    .filter((o) => o.carta_id === cartaId)
    .sort((a, b) => a.valor_centavos - b.valor_centavos)

  return (
    <Dialogo titulo={nome} onFechar={onFechar}>
      <div className="card-dlg">
        <div>
          <img src={carta.imagem_url} alt="" style={{ width: '100%' }} />
          <p className="faint" style={{ marginTop: 8 }}>{`${carta.colecao} · nº ${carta.numero}`}</p>
        </div>
        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {item && (
            <div>
              <div className="kv">
                <span>Quantidade</span>
                <span className="stepper">
                  <button type="button" aria-label="Diminuir" onClick={() => acoes.alterarQuantidade(lista.lista_id, cartaId, item.quantidade - 1)}>−</button>
                  <output>{item.quantidade}</output>
                  <button type="button" aria-label="Aumentar" onClick={() => acoes.alterarQuantidade(lista.lista_id, cartaId, item.quantidade + 1)}>+</button>
                </span>
              </div>
              {deck && (
                <div className="kv">
                  <span>Obtidas</span>
                  <Obtidas item={item} nome={carta.nome} aoMarcar={(v) => acoes.marcarObtidas(lista.lista_id, cartaId, v)} />
                </div>
              )}
            </div>
          )}
          <div className="kv">
            <span>Referência</span>
            <span style={{ width: 120 }}>
              <CampoReferencia cartaId={cartaId} valor={referencia?.valor_centavos ?? null} rotulo="Valor de referência" />
            </span>
          </div>

          <section aria-label="Ofertas">
            <h3 className="text-base font-semibold">Ofertas</h3>
            {ofertas.length === 0 && <p className="muted">Nenhuma oferta registrada.</p>}
            <ul className="ofertas">
              {ofertas.map((o) => {
                const vendedor = dados.vendedores.find((v) => v.vendedor_id === o.vendedor_id)?.nome ?? ''
                return (
                  <li key={o.vendedor_id} className="kv">
                    <span>
                      <b>{vendedor}</b> · {formatarReais(o.valor_centavos)} · <span className="faint">disponível {o.quantidade}</span>
                    </span>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Remover oferta de ${vendedor}`}
                      onClick={() => acoes.removerOferta(cartaId, o.vendedor_id)}
                    >
                      ×
                    </button>
                  </li>
                )
              })}
            </ul>
            <FormOferta cartaId={cartaId} vendedores={dados.vendedores} navegar={navegar} />
          </section>

          <button
            type="button"
            className="btn text danger"
            style={{ alignSelf: 'flex-start' }}
            onClick={() => setConfirmando(true)}
          >
            Remover de {lista.nome}
          </button>
        </div>
      </div>

      {confirmando && (
        <Confirmar
          pergunta={`Remover ${nome} de ${lista.nome}?`}
          acao="Remover"
          aoConfirmar={() => { acoes.removerCarta(lista.lista_id, cartaId); onFechar() }}
          onFechar={() => setConfirmando(false)}
        />
      )}
    </Dialogo>
  )
}
