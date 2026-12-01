// Importar de texto: uma carta por linha, revisão linha a linha e um único lote ao salvar (RF-07, RF-08, D5).
import { useId, useState } from 'react'
import { useAcoes } from '../lib/dados/acoes.ts'
import { gruposDestino } from '../lib/destinos.ts'
import { buscarEmSequencia, buscarCartas, classificar, lerLinhas, pesquisar, podeSalvar, type LinhaRevisao } from '../lib/import/index.ts'
import { nomeCompleto, plural } from '../lib/formato.ts'
import type { Carta, Dados, Lista } from '../lib/modelo.ts'
import { Dialogo } from './Dialogo.tsx'

type Props = { dados: Dados; destinoInicial?: string; navegar: (para: string) => void; onFechar: () => void }

const ROTULO: Record<LinhaRevisao['status'], string> = {
  buscando: 'buscando…',
  encontrada: 'encontrada',
  ambigua: 'escolha a versão',
  nao_encontrada: 'não encontrada',
  erro: 'falha na busca',
}

/** O que a linha mostra. "escolhida" é a ambígua que já tem versão. */
function rotuloDe(l: LinhaRevisao) {
  if (l.valida === false) return 'quantidade inválida'
  if (l.descartada) return 'descartada'
  if (l.status === 'ambigua' && l.carta) return 'escolhida'
  return ROTULO[l.status]
}

export function DialogoImportar({ dados, destinoInicial, navegar, onFechar }: Props) {
  const acoes = useAcoes()
  const idTexto = useId()
  const idDestino = useId()
  const idNovo = useId()
  const grupos = gruposDestino(dados, true)
  const opcoes = grupos.flatMap((g) => g.opcoes)
  const [escolhido, setEscolhido] = useState(destinoInicial ?? 'novo:deck')
  const destino = opcoes.some((o) => o.valor === escolhido) ? escolhido : 'novo:deck'
  const novo = destino.startsWith('novo:')
  const existente = novo ? undefined : dados.listas.find((l) => `lista:${l.lista_id}` === destino)
  const [texto, setTexto] = useState('')
  const [nomeNovo, setNomeNovo] = useState('')
  const [linhas, setLinhas] = useState<LinhaRevisao[] | null>(null)
  const [revisando, setRevisando] = useState(false)

  const deck = destino === 'novo:deck' || existente?.tipo === 'deck'
  const titulo = deck ? 'Importar deck' : 'Importar lista'

  const revisar = async () => {
    const lidas = lerLinhas(texto)
    setLinhas(lidas.map((l) => ({
      quantidade: l.quantidade, nome: l.nome, valida: l.valida, status: l.valida ? 'buscando' : 'nao_encontrada', opcoes: [], carta: null, descartada: false,
    })))
    setMexidas(new Set())
    setRevisando(true)
    // Cada linha mostra o resultado assim que a busca dela volta: são ~0,6 s por carta, e um deck inteiro
    // parado em "buscando…" parece travado. Só linhas ainda em "buscando" mudam, então o que a pessoa já
    // escolheu ou corrigiu enquanto as outras buscas rodavam continua valendo.
    const mostrar = (q: string, r: Carta[] | Error) =>
      setLinhas((ls) => ls && ls.map((l) => (l.status === 'buscando' && l.nome === q ? { ...l, ...classificar(q, r) } : l)))
    await buscarEmSequencia(lidas.filter((l) => l.valida).map((l) => l.nome), (q) =>
      buscarCartas(q).then(
        (r) => { mostrar(q, r); return r },
        (e: unknown) => { mostrar(q, e instanceof Error ? e : new Error('busca falhou')); throw e },
      ))
    setRevisando(false)
  }

  const atualizar = (i: number, f: (l: LinhaRevisao) => LinhaRevisao) =>
    setLinhas((ls) => ls && ls.map((l, j) => (j === i ? f(l) : l)))

  // Linhas que a pessoa corrigiu continuam na tela mesmo depois de encontradas, para ela ver o resultado.
  const [mexidas, setMexidas] = useState<ReadonlySet<number>>(new Set())

  const corrigir = (i: number, nome: string) => {
    const q = nome.trim()
    if (!q) return
    setMexidas((s) => new Set(s).add(i))
    atualizar(i, (l) => ({ ...l, nome: q, status: 'buscando', opcoes: [], carta: null }))
    void pesquisar(q).then((r) => atualizar(i, (l) => ({ ...l, ...r })))
  }

  const ativas = linhas?.filter((l) => !l.descartada) ?? []
  const total = ativas.reduce((soma, l) => soma + l.quantidade, 0)
  const pronto = linhas !== null && podeSalvar(linhas) && (!novo || nomeNovo.trim() !== '')
  // Encontradas de primeira não aparecem: só entram na contagem do aviso. A lista mostra só o que pede ação.
  const comIndice = (linhas ?? []).map((l, i) => ({ l, i }))
  const pendentes = comIndice.filter(({ l, i }) => mexidas.has(i) || (l.status !== 'encontrada' && l.status !== 'buscando'))
  const buscando = comIndice.filter(({ l, i }) => l.status === 'buscando' && !mexidas.has(i)).length
  const encontradas = comIndice.filter(({ l, i }) => l.status === 'encontrada' && !mexidas.has(i)).reduce((s, { l }) => s + l.quantidade, 0)
  const ok = !buscando && pendentes.length === 0
  const aviso = buscando
    ? `Buscando… faltam ${plural(buscando, 'linha', 'linhas')}`
    : ok
      ? `Tudo certo: ${plural(encontradas, 'carta pronta', 'cartas prontas')} para importar`
      : `${plural(encontradas, 'carta encontrada', 'cartas encontradas')}. Resolva as linhas abaixo.`

  const importar = () => {
    if (!linhas || !pronto) return
    const lista: Lista | undefined = novo
      ? { lista_id: crypto.randomUUID(), nome: nomeNovo.trim(), tipo: destino === 'novo:lista' ? 'want' : 'deck', origem_lista_id: null }
      : existente
    if (!lista) return
    const itens = linhas.flatMap((l) => (l.carta && !l.descartada ? [{ carta: l.carta, quantidade: l.quantidade }] : []))
    acoes.importar(lista, novo, itens)
    onFechar()
    navegar(`/lista/${lista.lista_id}`)
  }

  return (
    <Dialogo titulo={titulo} onFechar={onFechar}>
      <div>
        <label htmlFor={idTexto}>Uma carta por linha</label>
        <textarea
          id={idTexto}
          className="field"
          rows={6}
          placeholder={'4 Mickey Mouse - Brave Little Tailor\n2 Elsa'}
          value={texto}
          onChange={(e) => { setTexto(e.target.value); setLinhas(null) }}
        />
      </div>

      <div>
        <label htmlFor={idDestino}>Adicionar em</label>
        <select id={idDestino} className="field" value={destino} onChange={(e) => setEscolhido(e.target.value)}>
          {grupos.map((g) => (
            <optgroup key={g.rotulo} label={g.rotulo}>
              {g.opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.nome}</option>)}
            </optgroup>
          ))}
        </select>
      </div>

      {novo && (
        <div>
          <label htmlFor={idNovo}>{destino === 'novo:deck' ? 'Nome do novo deck' : 'Nome da nova lista'}</label>
          <input id={idNovo} className="field" value={nomeNovo} onChange={(e) => setNomeNovo(e.target.value)} />
        </div>
      )}

      <div className="actions">
        <button type="button" className="btn" disabled={!texto.trim() || revisando} onClick={() => { void revisar() }}>Revisar</button>
      </div>

      {linhas && (
        <p role="status" style={ok ? { color: 'var(--positive)' } : undefined}>
          {ok ? `✓ ${aviso}` : aviso}
        </p>
      )}

      {pendentes.length > 0 && (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {pendentes.map(({ l, i }) => (
            <LinhaItem key={i} linha={l} i={i} atualizar={atualizar} corrigir={corrigir} />
          ))}
        </ul>
      )}

      <div className="dlg-foot">
        <button type="button" className="btn primary" disabled={!pronto} onClick={importar}>
          {`Importar ${plural(total, 'carta', 'cartas')}`}
        </button>
      </div>
    </Dialogo>
  )
}

function LinhaItem({ linha: l, i, atualizar, corrigir }: {
  linha: LinhaRevisao
  i: number
  atualizar: (i: number, f: (l: LinhaRevisao) => LinhaRevisao) => void
  corrigir: (i: number, nome: string) => void
}) {
  const idVersao = useId()
  const valida = l.valida !== false
  const escolher = (id: string) => {
    const carta: Carta | null = l.opcoes.find((c) => c.carta_id === id) ?? null
    atualizar(i, (x) => ({ ...x, carta }))
  }

  return (
    <li className="kv" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <b>{`${l.quantidade}× ${l.nome}`}</b>{' '}
        <span className="faint">{rotuloDe(l)}</span>
      </div>

      {valida && l.status === 'ambigua' && !l.descartada && (
        <div style={{ width: '100%' }}>
          <label htmlFor={idVersao}>{`Versão de ${l.nome}`}</label>
          <select id={idVersao} className="field" value={l.carta?.carta_id ?? ''} onChange={(e) => escolher(e.target.value)}>
            <option value="">Escolha…</option>
            {l.opcoes.map((c) => <option key={c.carta_id} value={c.carta_id}>{`${nomeCompleto(c)} (${c.colecao})`}</option>)}
          </select>
        </div>
      )}

      {valida && l.status === 'nao_encontrada' && !l.descartada && (
        <div style={{ width: '100%' }}>
          <CorrigirNome nome={l.nome} aoCorrigir={(nome) => corrigir(i, nome)} />
        </div>
      )}

      {valida && l.status === 'erro' && !l.descartada && (
        <button type="button" className="btn" onClick={() => corrigir(i, l.nome)}>Tentar de novo</button>
      )}

      {/* Só linhas sem resposta podem ser descartadas: "Descartar" aparece uma vez por linha pendente. */}
      {!l.descartada && (l.status === 'nao_encontrada' || l.status === 'erro') && (
        <button type="button" className="btn text" onClick={() => atualizar(i, (x) => ({ ...x, descartada: true }))}>Descartar</button>
      )}
      {l.descartada && (
        <button type="button" className="btn text" onClick={() => atualizar(i, (x) => ({ ...x, descartada: false }))}>Incluir de novo</button>
      )}
    </li>
  )
}

/** Campo para corrigir o nome; Enter busca de novo. */
function CorrigirNome({ nome, aoCorrigir }: { nome: string; aoCorrigir: (nome: string) => void }) {
  const id = useId()
  return (
    <>
      <label htmlFor={id}>{`Corrigir ${nome}`}</label>
      <input
        id={id}
        className="field"
        defaultValue={nome}
        onKeyDown={(e) => { if (e.key === 'Enter') aoCorrigir(e.currentTarget.value) }}
      />
    </>
  )
}
