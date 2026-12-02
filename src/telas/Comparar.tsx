// Comparar: um pacote por aba, o mais barato com frete, barras, matriz por carta com fretes editáveis e cobertura (CT-19, E2E-17 a E2E-20).
import { type FormEvent, type ReactNode, useState } from 'react'
import { Confirmar, Dialogo } from '../components/Dialogo.tsx'
import { useAviso } from '../lib/avisoContexto.ts'
import { cartaDe, compararPacote, diferenca, dividirPacote, origensDoDeck } from '../lib/calc/index.ts'
import { useAcoes } from '../lib/dados/acoes.ts'
import type { Abrir } from '../lib/destinos.ts'
import { formatarReais, lerValor, nomeCompleto, plural, valorDeCampo } from '../lib/formato.ts'
import type { Dados, Pacote } from '../lib/modelo.ts'

type Props = { dados: Dados; abrir: (d: Abrir) => void }

const sinal = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '')
const textoDif = (d: number) => (d === 0 ? 'igual à referência' : `${formatarReais(Math.abs(d))} ${d < 0 ? 'abaixo' : 'acima'} da referência`)
const classeDif = (d: number) => (d < 0 ? 'good' : d > 0 ? 'bad' : 'muted')

export function Comparar({ dados, abrir }: Props) {
  const acoes = useAcoes()
  const [escolhido, setEscolhido] = useState<string | null>(null)
  const [novo, setNovo] = useState(false)
  const [apagando, setApagando] = useState(false)
  const pacote = dados.pacotes.find((p) => p.pacote_id === escolhido) ?? dados.pacotes[0]

  const cabecalho = (
    <div className="title-row">
      <div><h1>Comparar preços</h1></div>
      <div className="actions">
        <button type="button" className="btn primary" onClick={() => setNovo(true)}>Novo pacote</button>
      </div>
    </div>
  )
  const dialogoNovo = novo && <DialogoPacote dados={dados} onCriado={setEscolhido} onFechar={() => setNovo(false)} />

  if (!pacote) {
    return (
      <>
        {cabecalho}
        <div className="empty">Nenhum pacote ainda. Crie um a partir de uma lista.</div>
        {dialogoNovo}
      </>
    )
  }

  const k = compararPacote(dados, pacote.pacote_id)
  const nomeDo = (id: string) => dados.vendedores.find((v) => v.vendedor_id === id)?.nome ?? ''
  const melhor = k.vendedores.find((v) => v.vendedor_id === k.maisBarato)
  const itens = dados.pacote_itens.filter((i) => i.pacote_id === pacote.pacote_id)
  const refDe = (cartaId: string) => dados.referencias.find((r) => r.carta_id === cartaId)?.valor_centavos ?? null
  const ofertados = k.vendedores.filter((v) => v.cobertas > 0).sort((a, b) => b.cobertas - a.cobertas || a.total - b.total)
  const maximo = Math.max(k.referencia.total, ...ofertados.map((v) => v.total), 1)
  const pct = (n: number) => `${(n / maximo) * 100}%`

  const barra = (nome: string, total: number, classe: string, nota?: string) => (
    <div className="bar-row" key={nome}>
      <span title={nome}>{nome}</span>
      <div className="bar" aria-hidden="true"><i className={classe} style={{ width: pct(total) }} /><u style={{ left: pct(k.referencia.total) }} /></div>
      <span className="num">{formatarReais(total)}{nota && <><br /><span className="faint">{nota}</span></>}</span>
    </div>
  )

  const traco = <span className="faint">—</span>
  const rodape = (rotulo: ReactNode, ref: ReactNode, celula: (v: (typeof k.vendedores)[number]) => ReactNode, classe?: string) => (
    <tr className={classe}>
      <td>{rotulo}</td>
      <td className="num">{ref}</td>
      {k.vendedores.map((v) => <td key={v.vendedor_id} className="num">{celula(v)}</td>)}
    </tr>
  )

  return (
    <>
      {cabecalho}
      <div className="tabs" role="tablist">
        {dados.pacotes.map((p) => (
          <button key={p.pacote_id} type="button" role="tab" aria-selected={p.pacote_id === pacote.pacote_id} onClick={() => setEscolhido(p.pacote_id)}>
            {p.nome}
          </button>
        ))}
      </div>

      <div className="split">
        <div className="card answer">
          <span>Mais barato, frete incluso</span>
          {melhor ? (
            <>
              <strong>{formatarReais(melhor.total)}</strong>
              <h2>{nomeDo(melhor.vendedor_id)}</h2>
              <p className={classeDif(melhor.contraReferencia)} style={{ marginTop: 4 }}>{textoDif(melhor.contraReferencia)}</p>
            </>
          ) : (
            <>
              <h2 style={{ marginTop: 6 }}>Nenhum vendedor cobre o pacote inteiro</h2>
              <p className="muted" style={{ marginTop: 4 }}>Registre mais ofertas para comparar um total completo.</p>
            </>
          )}
        </div>
        <div className="card">
          <div className="bars">
            {barra('Referência', k.referencia.total, '')}
            {ofertados.map((v) => barra(
              nomeDo(v.vendedor_id), v.total,
              v.vendedor_id === k.maisBarato ? 'top' : v.completo ? '' : 'partial',
              v.completo ? undefined : `${v.cobertas} de ${k.necessario} cartas`,
            ))}
          </div>
          {k.referencia.semReferencia > 0 && (
            <p className="faint" style={{ marginTop: 12 }}>{`${plural(k.referencia.semReferencia, 'carta sem referência fora', 'cartas sem referência fora')} do total de referência.`}</p>
          )}
        </div>
      </div>

      {ofertados.length > 1 && <Divisao dados={dados} pacoteId={pacote.pacote_id} ofertados={ofertados} melhor={melhor} />}

      <div className="card">
        <div className="title-row" style={{ marginBottom: 14 }}>
          <h2>{plural(k.necessario, 'carta', 'cartas')} no pacote</h2>
          <div className="actions">
            <button type="button" className="btn text" onClick={() => abrir({ tipo: 'busca', destino: `pacote:${pacote.pacote_id}` })}>Adicionar carta</button>
            <button type="button" className="btn text danger" onClick={() => setApagando(true)}>Apagar pacote</button>
          </div>
        </div>
        <div className="matrix">
          <table>
            <thead>
              <tr>
                <th>Carta</th>
                <th className="num">Referência</th>
                {dados.vendedores.map((v) => <th key={v.vendedor_id} className="num">{v.nome}</th>)}
              </tr>
            </thead>
            <tbody>
              {itens.map((i) => {
                const carta = dados.cartas.find((c) => c.carta_id === i.carta_id)
                const ref = refDe(i.carta_id)
                const ofertas = dados.ofertas.filter((o) => o.carta_id === i.carta_id)
                const menor = ofertas.length ? Math.min(...ofertas.map((o) => o.valor_centavos)) : null
                return (
                  <tr key={i.carta_id}>
                    <td>
                      <div className="who">
                        {carta && <img className="thumb" src={carta.imagem_url} alt="" loading="lazy" />}
                        <div style={{ minWidth: 0 }}>
                          <b>{carta?.nome ?? i.carta_id}</b>
                          <span className="faint" style={{ display: 'block' }}>{`${i.quantidade}x · ${carta?.versao ?? ''}`}</span>
                        </div>
                      </div>
                    </td>
                    <td className="num">{ref === null ? traco : formatarReais(ref)}</td>
                    {dados.vendedores.map((v) => {
                      const o = ofertas.find((x) => x.vendedor_id === v.vendedor_id)
                      if (!o) return <td key={v.vendedor_id} className="num">{traco}</td>
                      const d = diferenca(o.valor_centavos, ref)
                      return (
                        <td key={v.vendedor_id} className="num">
                          <span className={o.valor_centavos === menor ? 'best' : undefined}>{formatarReais(o.valor_centavos)}</span>
                          <br />
                          <span className="faint">
                            {d.valor === null
                              ? 'sem referência'
                              : `${sinal(d.valor)}${formatarReais(Math.abs(d.valor))}${d.percentual === null ? '' : ` · ${sinal(d.percentual)}${Math.abs(d.percentual).toLocaleString('pt-BR')}%`}`}
                          </span>
                          {o.quantidade < i.quantidade && <><br /><span className="pill warn">{`só ${o.quantidade} de ${i.quantidade}`}</span></>}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              {rodape('Subtotal', formatarReais(k.referencia.subtotal), (v) => (v.cobertas ? formatarReais(v.subtotal) : traco))}
              {rodape(
                'Frete',
                <CampoFrete pacote={pacote} vendedorId={null} valor={pacote.frete_referencia_centavos} rotulo="Frete da referência" />,
                (v) => <CampoFrete pacote={pacote} vendedorId={v.vendedor_id} valor={v.frete} rotulo={`Frete de ${nomeDo(v.vendedor_id)}`} />,
              )}
              {rodape(
                'Total', formatarReais(k.referencia.total),
                (v) => (v.cobertas ? <span className={v.vendedor_id === k.maisBarato ? 'best' : undefined}>{formatarReais(v.total)}</span> : traco),
                'total',
              )}
              {rodape(
                <>Contra a referência<span className="faint" style={{ display: 'block' }}>mesmas cartas</span></>, traco,
                (v) => (v.cobertas
                  ? <span className={classeDif(v.contraReferencia)}>{`${sinal(v.contraReferencia)}${formatarReais(Math.abs(v.contraReferencia))}`}</span>
                  : traco),
              )}
              {rodape('Cobertura', `${k.necessario} de ${k.necessario}`, (v) => (v.completo
                ? `${v.cobertas} de ${k.necessario}`
                : <span className="pill warn">{`${v.cobertas} de ${k.necessario}`}</span>))}
            </tfoot>
          </table>
        </div>
      </div>

      {dialogoNovo}
      {apagando && (
        <Confirmar
          pergunta={`Apagar o pacote "${pacote.nome}"?`}
          acao="Apagar"
          aoConfirmar={() => { acoes.apagarPacote(pacote); setApagando(false); setEscolhido(null) }}
          onFechar={() => setApagando(false)}
        />
      )}
    </>
  )
}

type Comparado = ReturnType<typeof compararPacote>['vendedores'][number]

/** A compra dividida pelo menor total, com um frete por vendedor. Desmarcar um vendedor refaz a divisão sem ele (RF-19a). */
function Divisao({ dados, pacoteId, ofertados, melhor }: { dados: Dados; pacoteId: string; ofertados: Comparado[]; melhor?: Comparado }) {
  const [fora, setFora] = useState<string[]>([])
  const nomeDo = (id: string) => dados.vendedores.find((v) => v.vendedor_id === id)?.nome ?? ''
  const d = dividirPacote(dados, pacoteId, ofertados.map((v) => v.vendedor_id).filter((id) => !fora.includes(id)))
  const economia = melhor && d.faltam === 0 ? melhor.total - d.total : null

  return (
    <section className="card flex flex-col gap-4" aria-labelledby="divisao">
      <div className="title-row">
        <div>
          <h2 id="divisao">Dividir entre vendedores</h2>
          <p>A combinação mais barata, com um frete por vendedor.</p>
        </div>
        {d.compras.length > 0 && (
          <div className="sm:text-right">
            <strong className="text-2xl font-semibold">{formatarReais(d.total)}</strong>
            {melhor && economia !== null && (
              <span className={`block ${classeDif(-economia)}`}>
                {economia === 0
                  ? `Igual a comprar tudo em ${nomeDo(melhor.vendedor_id)}`
                  : `${formatarReais(Math.abs(economia))} a ${economia > 0 ? 'menos' : 'mais'} que tudo em ${nomeDo(melhor.vendedor_id)}`}
              </span>
            )}
          </div>
        )}
      </div>
      <fieldset className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0">
        <legend className="visually-hidden">Vendedores na divisão</legend>
        {ofertados.map(({ vendedor_id: id }) => (
          <label key={id} className="opt">
            <input type="checkbox" checked={!fora.includes(id)} onChange={() => setFora(fora.includes(id) ? fora.filter((x) => x !== id) : [...fora, id])} />
            {nomeDo(id)}
          </label>
        ))}
      </fieldset>
      {d.faltam > 0 && <p><span className="pill warn">{`${plural(d.faltam, 'carta', 'cartas')} sem oferta nesses vendedores`}</span></p>}
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-x-8 gap-y-5 p-0">
        {d.compras.map((c) => (
          <li key={c.vendedor_id} aria-label={nomeDo(c.vendedor_id)}>
            <div className="flex justify-between gap-3">
              <h3 className="m-0 font-semibold">{nomeDo(c.vendedor_id)}</h3>
              <b className="num font-semibold">{formatarReais(c.total)}</b>
            </div>
            <p className="faint">{`${plural(c.quantidade, 'carta', 'cartas')} · ${formatarReais(c.subtotal)} + ${formatarReais(c.frete)} de frete`}</p>
            <ul className="m-0 mt-2 list-none p-0">
              {c.partes.map((p) => {
                const carta = cartaDe(dados, p.carta_id)
                return (
                  <li key={p.carta_id} className="flex justify-between gap-3 border-t border-rule py-1.5">
                    <span>{`${p.quantidade}x ${carta ? nomeCompleto(carta) : p.carta_id}`}</span>
                    <span className="num">{formatarReais(p.quantidade * p.valor_centavos)}</span>
                  </li>
                )
              })}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Frete editável. Grava com Enter ou ao sair; texto inválido avisa e volta ao valor guardado. A chave remonta o campo quando o valor muda. */
function CampoFrete(props: { pacote: Pacote; vendedorId: string | null; valor: number | null; rotulo: string }) {
  return <Campo key={valorDeCampo(props.valor)} {...props} />
}

function Campo({ pacote, vendedorId, valor, rotulo }: { pacote: Pacote; vendedorId: string | null; valor: number | null; rotulo: string }) {
  const acoes = useAcoes()
  const avisar = useAviso()
  const [texto, setTexto] = useState(valorDeCampo(valor))
  const gravar = () => {
    const vazio = texto.trim() === ''
    const centavos = vazio ? null : lerValor(texto)
    if (!vazio && centavos === null) {
      avisar('Informe um valor válido, como 12,50')
      return setTexto(valorDeCampo(valor))
    }
    if (centavos !== valor) acoes.definirFrete(pacote, vendedorId, centavos)
  }
  return (
    <input
      type="text"
      className="field money"
      inputMode="decimal"
      aria-label={rotulo}
      placeholder="—"
      value={texto}
      onChange={(e) => setTexto(e.target.value)}
      onKeyDown={(e) => { if (e.key === 'Enter') gravar() }}
      onBlur={gravar}
    />
  )
}

/** Novo pacote: nome e cartas iniciais. De um deck vem o que falta; de uma lista, tudo (RF-17). */
function DialogoPacote({ dados, onCriado, onFechar }: { dados: Dados; onCriado: (id: string) => void; onFechar: () => void }) {
  const acoes = useAcoes()
  const [nome, setNome] = useState('')
  const [origem, setOrigem] = useState('')

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!nome.trim()) return
    const lista = dados.listas.find((l) => l.lista_id === origem)
    const doLista = dados.itens.filter((i) => i.lista_id === origem)
    const itens = !lista ? [] : lista.tipo === 'deck' ? origensDoDeck(doLista).faltam.itens : doLista
    onCriado(acoes.criarPacote(nome, itens.map((i) => ({ carta_id: i.carta_id, quantidade: i.quantidade }))))
    onFechar()
  }

  return (
    <Dialogo titulo="Novo pacote" onFechar={onFechar}>
      <form onSubmit={enviar}>
        <label className="lab">
          Nome
          <input className="field" required autoFocus value={nome} onChange={(e) => setNome(e.target.value)} />
        </label>
        <label className="lab">
          Cartas iniciais
          <select className="field" value={origem} onChange={(e) => setOrigem(e.target.value)}>
            <option value="">Nenhuma</option>
            {dados.listas.map((l) => (
              <option key={l.lista_id} value={l.lista_id}>{`${l.tipo === 'deck' ? 'O que falta em' : 'Tudo de'} ${l.nome}`}</option>
            ))}
          </select>
        </label>
        <div className="dlg-foot">
          <button type="submit" className="btn primary">Criar pacote</button>
        </div>
      </form>
    </Dialogo>
  )
}
