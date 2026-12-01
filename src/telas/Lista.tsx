// Uma lista ou deck: cabeçalho com estatísticas, filtros (só em deck), grade ou tabela (CT-08 a CT-12).
import { useState } from 'react'
import { Capa } from '../components/Capa.tsx'
import { CartaGrade } from '../components/CartaGrade.tsx'
import { CartaTabela } from '../components/CartaTabela.tsx'
import { DialogoCarta } from '../components/DialogoCarta.tsx'
import { DialogoCriarLista } from '../components/DialogoCriarLista.tsx'
import { DialogoExportar } from '../components/DialogoExportar.tsx'
import { DialogoLista } from '../components/DialogoLista.tsx'
import { Link } from '../components/Navegacao.tsx'
import { filtrar, type Filtro, resumo } from '../lib/calc/index.ts'
import { useAcoes } from '../lib/dados/acoes.ts'
import { formatarReais, plural } from '../lib/formato.ts'
import type { Abrir } from '../lib/destinos.ts'
import type { Dados } from '../lib/modelo.ts'

type Props = { dados: Dados; id: string; navegar: (para: string) => void; abrir: (d: Abrir) => void }

export function Lista({ dados, id, navegar, abrir }: Props) {
  const acoes = useAcoes()
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [visao, setVisao] = useState<'grade' | 'tabela'>('grade')
  const [editando, setEditando] = useState(false)
  const [cartaAberta, setCartaAberta] = useState<string | null>(null)
  const [criando, setCriando] = useState(false)
  const [exportando, setExportando] = useState(false)
  const [selecao, setSelecao] = useState<Set<string> | null>(null)
  const alternar = (cartaId: string) => setSelecao((s) => {
    const nova = new Set(s)
    if (!nova.delete(cartaId)) nova.add(cartaId)
    return nova
  })

  const lista = dados.listas.find((l) => l.lista_id === id)
  if (!lista) {
    return (
      <>
        <h1>Lista não encontrada</h1>
        <p className="muted">Ela pode ter sido apagada. <Link para="/decks" navegar={navegar} className="link-btn">Voltar aos decks</Link></p>
      </>
    )
  }

  const deck = lista.tipo === 'deck'
  const itens = dados.itens.filter((i) => i.lista_id === id)
  const r = resumo(dados, id)
  const exibidos = deck ? filtrar(itens, filtro) : itens
  // Abas contam cópias, como Obtidas e Faltam no cabeçalho: os mesmos números nos dois lugares.
  const contagens: Record<Filtro, number> = { todas: r.total, faltam: r.faltam, completas: r.obtidas }
  const origem = dados.listas.find((l) => l.lista_id === lista.origem_lista_id)

  return (
    <>
      <div className="card">
        <div className="obj">
          <Capa dados={dados} listaId={id} classe="cover" />
          <div className="id">
            <h1>{lista.nome}</h1>
            <p>
              {`${deck ? 'Deck' : 'Lista'} · ${plural(itens.length, 'carta diferente', 'cartas diferentes')}`}
              {origem && <>{' · criada de '}<Link para={`/lista/${origem.lista_id}`} navegar={navegar} className="link-btn">{origem.nome}</Link></>}
            </p>
          </div>
          <div className="actions">
            <button type="button" className="btn" onClick={() => setEditando(true)}>Editar</button>
            <button type="button" className="btn" onClick={() => abrir({ tipo: 'importar', destino: `lista:${id}` })}>Importar</button>
            <button type="button" className="btn" onClick={() => setExportando(true)}>Exportar imagem</button>
            {deck && <button type="button" className="btn primary" disabled={!itens.length} title={itens.length ? undefined : 'Deck vazio'} onClick={() => setCriando(true)}>Criar lista</button>}
          </div>
        </div>

        <div className="stats">
          {deck ? (
            <>
              <div className="stat">
                <span>Obtidas</span>
                <strong>{r.obtidas} <small>de {r.total}</small></strong>
                <span className="track" style={{ marginTop: 6 }}><i style={{ width: `${r.progresso * 100}%` }} /></span>
              </div>
              <div className="stat">
                <span>Faltam</span>
                <strong>{r.faltam}</strong>
              </div>
              <div className="stat">
                <span>Comprar o que falta, pela referência</span>
                <strong>{formatarReais(r.custoPelaReferencia)}</strong>
                <em>{r.semReferencia ? plural(r.semReferencia, 'carta sem referência fora da conta', 'cartas sem referência fora da conta') : 'todas com referência'}</em>
              </div>
            </>
          ) : (
            <>
              <div className="stat"><span>Cartas</span><strong>{r.total}</strong></div>
              <div className="stat"><span>Sem oferta</span><strong>{r.semOferta}</strong></div>
              <div className="stat">
                <span>Total pela referência</span>
                <strong>{formatarReais(r.custoPelaReferencia)}</strong>
                <em>{r.semReferencia ? plural(r.semReferencia, 'carta sem referência fora da conta', 'cartas sem referência fora da conta') : 'todas com referência'}</em>
              </div>
            </>
          )}
        </div>
      </div>

      {deck && (
        <div className="tabs" role="tablist">
          {(['todas', 'faltam', 'completas'] as Filtro[]).map((f) => (
            <button key={f} type="button" role="tab" aria-selected={filtro === f} onClick={() => setFiltro(f)}>
              {`${f[0].toUpperCase()}${f.slice(1)} (${contagens[f]})`}
            </button>
          ))}
        </div>
      )}

      <div className="toolbar">
        <div className="seg" role="group" aria-label="Visualização">
          <button type="button" aria-pressed={visao === 'grade'} onClick={() => setVisao('grade')}>Grade</button>
          <button type="button" aria-pressed={visao === 'tabela'} onClick={() => setVisao('tabela')}>Tabela</button>
        </div>
        <div className="actions">
          {deck && (
            <button type="button" className="btn text" onClick={() => { setSelecao(selecao ? null : new Set()); setVisao('grade') }}>
              {selecao ? 'Cancelar seleção' : 'Selecionar cartas'}
            </button>
          )}
          <button type="button" className="btn" onClick={() => abrir({ tipo: 'busca', destino: `lista:${id}` })}>Adicionar carta</button>
        </div>
      </div>

      {exibidos.length === 0
        ? <div className="empty">{itens.length ? 'Nenhuma carta neste filtro.' : 'Lista vazia. Busque uma carta ou importe de um texto.'}</div>
        : visao === 'grade'
          ? (
            <CartaGrade
              dados={dados}
              itens={exibidos}
              deck={deck}
              aoAbrir={setCartaAberta}
              aoMarcar={(cartaId, valor) => acoes.marcarObtidas(id, cartaId, valor)}
              selecao={selecao ?? undefined}
              aoSelecionar={alternar}
            />
          )
          : (
            <div className="card">
              <CartaTabela
                dados={dados}
                itens={exibidos}
                deck={deck}
                aoAbrir={setCartaAberta}
                aoMarcar={(cartaId, valor) => acoes.marcarObtidas(id, cartaId, valor)}
                aoQuantidade={(cartaId, quantidade) => acoes.alterarQuantidade(id, cartaId, quantidade)}
              />
            </div>
          )}

      {selecao && (
        <div className="selbar">
          <span>{plural(selecao.size, 'carta selecionada', 'cartas selecionadas')}</span>
          <button type="button" className="btn primary" disabled={!selecao.size} onClick={() => setCriando(true)}>Criar lista</button>
        </div>
      )}

      {criando && (
        <DialogoCriarLista
          deck={lista}
          itens={itens}
          selecao={selecao ?? undefined}
          aoCriar={(novaId) => { setCriando(false); setSelecao(null); navegar(`/lista/${novaId}`) }}
          onFechar={() => setCriando(false)}
        />
      )}
      {exportando && <DialogoExportar dados={dados} lista={lista} onFechar={() => setExportando(false)} />}
      {editando && <DialogoLista modo="editar" lista={lista} navegar={navegar} onFechar={() => setEditando(false)} />}
      {cartaAberta && <DialogoCarta dados={dados} lista={lista} cartaId={cartaAberta} navegar={navegar} onFechar={() => setCartaAberta(null)} />}
    </>
  )
}
