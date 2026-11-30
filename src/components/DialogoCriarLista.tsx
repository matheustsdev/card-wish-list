// Criar lista a partir de um deck (RF-20, RF-21): nome sugerido pela origem até a pessoa editá-lo, origem sem cartas fica indisponível.
import { type FormEvent, useState } from 'react'
import { origemPadrao, origensDoDeck, type Origem } from '../lib/calc/index.ts'
import { useAcoes } from '../lib/dados/acoes.ts'
import { plural } from '../lib/formato.ts'
import type { Item, Lista } from '../lib/modelo.ts'
import { Dialogo } from './Dialogo.tsx'

const ROTULOS: Record<Origem, { rotulo: string; prefixo: string }> = {
  faltam: { rotulo: 'Só as cartas que faltam', prefixo: 'Faltam' },
  todas: { rotulo: 'Todas as cartas do deck', prefixo: 'Todas' },
  selecionadas: { rotulo: 'Cartas selecionadas', prefixo: 'Seleção' },
}

type Props = { deck: Lista; itens: Item[]; selecao?: Set<string>; aoCriar: (listaId: string) => void; onFechar: () => void }

export function DialogoCriarLista({ deck, itens, selecao, aoCriar, onFechar }: Props) {
  const acoes = useAcoes()
  const origens = origensDoDeck(itens, selecao)
  const [origem, setOrigem] = useState<Origem>(origemPadrao(origens))
  const sugerido = (o: Origem) => `${ROTULOS[o].prefixo}: ${deck.nome}`
  const [nome, setNome] = useState(sugerido(origem))
  const [editado, setEditado] = useState(false)
  const escolhido = origens[origem] ?? origens.todas

  const trocar = (o: Origem) => {
    setOrigem(o)
    if (!editado) setNome(sugerido(o))
  }

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!nome.trim() || escolhido.total === 0) return
    aoCriar(acoes.criarListaDoDeck(deck.lista_id, nome, escolhido.itens))
  }

  return (
    <Dialogo titulo="Criar lista" onFechar={onFechar}>
      <form onSubmit={enviar}>
        <label className="lab">
          Nome da lista
          <input className="field" required value={nome} onChange={(e) => { setNome(e.target.value); setEditado(true) }} />
        </label>
        <fieldset className="sources">
          <legend>{`Cartas de ${deck.nome}`}</legend>
          {(Object.keys(ROTULOS) as Origem[]).map((o) => {
            const trecho = origens[o]
            if (!trecho) return null
            return (
              <label key={o} className={`source${trecho.total ? '' : ' off'}`}>
                <input type="radio" name="origem" value={o} checked={origem === o} disabled={!trecho.total} onChange={() => trocar(o)} />
                <span>{ROTULOS[o].rotulo}</span>
                <span className="muted">{plural(trecho.total, 'carta', 'cartas')}</span>
              </label>
            )
          })}
        </fieldset>
        <div className="dlg-foot">
          <button type="submit" className="btn primary" disabled={escolhido.total === 0}>{`Criar lista com ${plural(escolhido.total, 'carta', 'cartas')}`}</button>
        </div>
      </form>
    </Dialogo>
  )
}
