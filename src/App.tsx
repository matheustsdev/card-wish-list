// Casca da aplicação: navegação, busca, tema, estado dos dados e rodapé de atribuição (Tarefa 04).
// O conteúdo de cada módulo entra nas tarefas 05, 06, 07, 08, 09 e 10.
import { useState } from 'react'
import { DadosProvider } from './lib/dados/contexto.tsx'
import { useDados } from './lib/dados/contextoValor.ts'
import type { Abrir } from './lib/destinos.ts'
import type { Dados } from './lib/modelo.ts'
import { AvisoProvider } from './components/Aviso.tsx'
import { DialogoBusca } from './components/DialogoBusca.tsx'
import { DialogoImportar } from './components/DialogoImportar.tsx'
import { Link, Navegacao } from './components/Navegacao.tsx'
import { Tema } from './components/Tema.tsx'
import { Comparar } from './telas/Comparar.tsx'
import { Decks } from './telas/Decks.tsx'
import { Listas } from './telas/Listas.tsx'
import { Lista } from './telas/Lista.tsx'
import { Referencias } from './telas/Referencias.tsx'
import { Vendedores } from './telas/Vendedores.tsx'
import { MODULOS, moduloDe, useCaminho } from './lib/rota.tsx'

export default function App() {
  return (
    <AvisoProvider>
      <DadosProvider>
        <Casca />
      </DadosProvider>
    </AvisoProvider>
  )
}

/** Conteúdo do módulo da rota. Os módulos ainda sem tela mostram um aviso até a tarefa deles. */
function Conteudo({ dados, caminho, navegar, abrir }: { dados: Dados; caminho: string; navegar: (para: string) => void; abrir: (d: Abrir) => void }) {
  const idLista = /^\/lista\/([^/]+)$/.exec(caminho)?.[1]
  if (idLista !== undefined) return <Lista key={idLista} dados={dados} id={idLista} navegar={navegar} abrir={abrir} />
  const modulo = moduloDe(caminho)
  if (modulo === 'decks') return <Decks dados={dados} navegar={navegar} abrir={abrir} />
  if (modulo === 'listas') return <Listas dados={dados} navegar={navegar} abrir={abrir} />
  if (modulo === 'vendedores') return <Vendedores dados={dados} />
  if (modulo === 'referencias') return <Referencias dados={dados} />
  if (modulo === 'comparar') return <Comparar dados={dados} abrir={abrir} />
  const titulo = MODULOS.find((m) => m.id === modulo)?.nome ?? ''
  return (
    <section>
      <h1>{titulo}</h1>
      <p className="empty">Este módulo chega nas próximas tarefas.</p>
    </section>
  )
}

function Casca() {
  const { caminho, navegar } = useCaminho()
  const { estado, recarregar, erroGravacao, tentarGravarDeNovo } = useDados()
  const idLista = /^\/lista\/([^/]+)$/.exec(caminho)?.[1]
  const listaEhDeck = estado.status === 'pronto' && idLista
    ? (estado.dados.listas.find((l) => l.lista_id === idLista)?.tipo === 'deck')
    : undefined
  const modulo = moduloDe(caminho, listaEhDeck)
  const falhaGravacao = erroGravacao()
  const [dialogo, setDialogo] = useState<Abrir | null>(null)
  // Sem destino pedido pela tela, a busca do cabeçalho usa a lista que está aberta.
  const destinoAtual = idLista ? `lista:${idLista}` : undefined

  return (
    <div className="shell">
      <aside className="side">
        <Link para="/" navegar={navegar} className="brand">
          <svg viewBox="0 0 16 18" aria-hidden="true"><path d="M8 1 15 5v8l-7 4-7-4V5z" fill="var(--accent)" /></svg>
          Card Wish List
        </Link>
        <nav className="nav" aria-label="Principal">
          <Navegacao atual={modulo} navegar={navegar} />
        </nav>
      </aside>

      <header className="top">
        <svg className="mobile-brand" viewBox="0 0 16 18" aria-hidden="true"><path d="M8 1 15 5v8l-7 4-7-4V5z" fill="var(--accent)" /></svg>
        <button type="button" className="search-btn" aria-label="Buscar carta por nome" onClick={() => setDialogo({ tipo: 'busca' })}>
          <svg className="i" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg>
          Buscar carta por nome
        </button>
        <div className="top-right">
          <Tema />
        </div>
      </header>

      <main id="main">
        <div className="wrap">
          {estado.status === 'carregando' && (
            <p role="status" aria-label="Carregando" className="text-muted">Carregando…</p>
          )}

          {estado.status === 'erro' && (
            <div role="alert" className="empty">
              <p>Não foi possível ler os dados. Se o banco estiver pausado por inatividade, ele volta sozinho em alguns minutos.</p>
              <button type="button" className="btn" onClick={recarregar}>Tentar de novo</button>
            </div>
          )}

          {falhaGravacao && (
            <div role="alert" className="empty">
              <p>Não foi possível salvar a última alteração. Nada foi perdido na tela: você pode tentar de novo.</p>
              <button type="button" className="btn" onClick={tentarGravarDeNovo}>Tentar de novo</button>
            </div>
          )}

          {estado.status === 'pronto' && <Conteudo dados={estado.dados} caminho={caminho} navegar={navegar} abrir={setDialogo} />}
          {estado.status === 'pronto' && dialogo?.tipo === 'busca' && (
            <DialogoBusca dados={estado.dados} destinoInicial={dialogo.destino ?? destinoAtual} onFechar={() => setDialogo(null)} />
          )}
          {estado.status === 'pronto' && dialogo?.tipo === 'importar' && (
            <DialogoImportar dados={estado.dados} destinoInicial={dialogo.destino ?? destinoAtual} navegar={navegar} onFechar={() => setDialogo(null)} />
          )}
        </div>

        <footer className="credit">
          Dados e imagens: Lorcast. Não publicado nem aprovado pela Disney ou pela Ravensburger.
        </footer>
      </main>

      <nav className="bottom-nav" aria-label="Principal">
        <Navegacao atual={modulo} navegar={navegar} />
      </nav>
    </div>
  )
}
