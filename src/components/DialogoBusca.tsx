// Adicionar carta pela busca por nome, com o destino escolhido (RF-05, RF-06). Sem destino, nada é adicionado.
import { useEffect, useId, useState } from 'react'
import { useAcoes } from '../lib/dados/acoes.ts'
import { useAviso } from '../lib/avisoContexto.ts'
import { gruposDestino } from '../lib/destinos.ts'
import { buscarCartas } from '../lib/import/index.ts'
import { nomeCompleto } from '../lib/formato.ts'
import type { Carta, Dados } from '../lib/modelo.ts'
import { Dialogo } from './Dialogo.tsx'

type Props = { dados: Dados; destinoInicial?: string; onFechar: () => void }
type Resultado = { q: string; cartas: Carta[] } | { q: string; erro: true }

export function DialogoBusca({ dados, destinoInicial, onFechar }: Props) {
  const acoes = useAcoes()
  const avisar = useAviso()
  const idDestino = useId()
  const idConsulta = useId()
  const grupos = gruposDestino(dados, false)
  const opcoes = grupos.flatMap((g) => g.opcoes)
  const [escolhido, setEscolhido] = useState(destinoInicial ?? '')
  const destino = opcoes.some((o) => o.valor === escolhido) ? escolhido : (opcoes[0]?.valor ?? '')
  const [consulta, setConsulta] = useState('')
  const [tentativa, setTentativa] = useState(0)
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const q = consulta.trim()

  // Espera a pessoa parar de digitar (250 ms). Uma resposta antiga, de uma consulta que já mudou, é descartada.
  useEffect(() => {
    if (!q) return
    const controle = new AbortController()
    const t = window.setTimeout(() => {
      buscarCartas(q, controle.signal).then(
        (cartas) => { if (!controle.signal.aborted) setResultado({ q, cartas }) },
        () => { if (!controle.signal.aborted) setResultado({ q, erro: true }) },
      )
    }, 250)
    return () => {
      controle.abort()
      window.clearTimeout(t)
    }
  }, [q, tentativa])

  const adicionar = (carta: Carta) => {
    const alvo = opcoes.find((o) => o.valor === destino)
    if (!alvo) return
    const [tipo, ...resto] = destino.split(':')
    acoes.adicionarCarta({ tipo: tipo as 'lista' | 'pacote', id: resto.join(':') }, carta)
    avisar(`${carta.nome} adicionada a ${alvo.nome}`)
  }

  const pendente = q !== '' && resultado?.q !== q

  return (
    <Dialogo titulo="Adicionar carta" onFechar={onFechar}>
      <div>
        <label htmlFor={idConsulta}>Nome da carta</label>
        <input id={idConsulta} type="search" className="field" value={consulta} onChange={(e) => setConsulta(e.target.value)} />
      </div>

      <div>
        <label htmlFor={idDestino}>Adicionar em</label>
        <select id={idDestino} className="field" value={destino} disabled={opcoes.length === 0} onChange={(e) => setEscolhido(e.target.value)}>
          {grupos.map((g) => (
            <optgroup key={g.rotulo} label={g.rotulo}>
              {g.opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.nome}</option>)}
            </optgroup>
          ))}
        </select>
        {opcoes.length === 0 && <p className="muted">Crie um deck, uma lista ou um pacote antes de adicionar cartas.</p>}
      </div>

      {q !== '' && pendente && <p className="muted">Buscando…</p>}

      {q !== '' && !pendente && resultado && 'erro' in resultado && (
        <div className="empty">
          <p>A busca não respondeu. Confira a conexão e tente de novo.</p>
          <button type="button" className="btn" onClick={() => { setResultado(null); setTentativa((n) => n + 1) }}>Tentar de novo</button>
        </div>
      )}

      {q !== '' && !pendente && resultado && 'cartas' in resultado && resultado.cartas.length === 0 && (
        <p className="muted">{`Nenhuma carta com "${q}".`}</p>
      )}

      {q !== '' && !pendente && resultado && 'cartas' in resultado && resultado.cartas.length > 0 && (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {resultado.cartas.map((c) => (
            <li key={c.carta_id} className="kv" style={{ alignItems: 'center' }}>
              <img src={c.imagem_url} alt={nomeCompleto(c)} style={{ width: 56, borderRadius: 6, aspectRatio: '5 / 7', objectFit: 'cover' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <b>{c.nome}</b>
                <span className="faint" style={{ display: 'block' }}>{[c.versao, c.colecao].filter(Boolean).join(' · ')}</span>
                <span className="faint">{c.custo === null ? 'sem custo' : `custo ${c.custo}`}</span>
              </div>
              <button type="button" className="btn" disabled={!destino} onClick={() => adicionar(c)}>Adicionar</button>
            </li>
          ))}
        </ul>
      )}
    </Dialogo>
  )
}
