// Criar, renomear e apagar um deck ou uma lista. Nome vazio não faz nada: o diálogo continua aberto.
import { type FormEvent, useState } from 'react'
import { useAcoes } from '../lib/dados/acoes.ts'
import type { Lista } from '../lib/modelo.ts'
import { Confirmar, Dialogo } from './Dialogo.tsx'

type Props =
  | { modo: 'novo'; tipo: 'deck' | 'want'; navegar: (para: string) => void; onFechar: () => void }
  | { modo: 'editar'; lista: Lista; navegar: (para: string) => void; onFechar: () => void }

export function DialogoLista(props: Props) {
  const acoes = useAcoes()
  const editando = props.modo === 'editar'
  const lista = editando ? props.lista : null
  const deck = editando ? props.lista.tipo === 'deck' : props.tipo === 'deck'
  const [nome, setNome] = useState(lista?.nome ?? '')
  const [confirmando, setConfirmando] = useState(false)
  const { navegar, onFechar } = props

  const titulo = editando
    ? (deck ? 'Editar deck' : 'Editar lista')
    : (deck ? 'Novo deck' : 'Nova lista')
  const rotulo = deck ? 'deck' : 'lista'

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const limpo = nome.trim()
    if (!limpo) return
    if (lista) {
      acoes.renomearLista(lista, limpo)
    } else if (props.modo === 'novo') {
      const id = acoes.criarLista(limpo, props.tipo)
      navegar(`/lista/${id}`)
    }
    onFechar()
  }

  const apagar = () => {
    if (!lista) return
    acoes.apagarLista(lista)
    navegar(deck ? '/decks' : '/listas')
    onFechar()
  }

  return (
    <Dialogo titulo={titulo} onFechar={onFechar}>
      <form onSubmit={enviar}>
        <label className="lab">
          Nome
          <input className="field" name="nome" required autoFocus value={nome} onChange={(e) => setNome(e.target.value)} />
        </label>
        <div className="dlg-foot">
          {lista && (
            <button type="button" className="btn text danger" style={{ marginRight: 'auto' }} onClick={() => setConfirmando(true)}>
              Apagar {rotulo}
            </button>
          )}
          <button type="submit" className="btn primary">
            {editando ? 'Salvar' : `Criar ${rotulo}`}
          </button>
        </div>
      </form>

      {confirmando && lista && (
        <Confirmar
          pergunta={`Apagar ${rotulo} "${lista.nome}"? Essa ação não pode ser desfeita.`}
          acao="Apagar"
          aoConfirmar={apagar}
          onFechar={() => setConfirmando(false)}
        />
      )}
    </Dialogo>
  )
}
