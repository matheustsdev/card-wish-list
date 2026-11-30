// Diálogo base sobre o <dialog> nativo. Quem usa monta o componente quando abre e desmonta quando fecha.
import { type ReactNode, useEffect, useId, useRef } from 'react'

type Props = {
  titulo: string
  /** `alertdialog` para confirmações de ação destrutiva. */
  tipo?: 'dialog' | 'alertdialog'
  onFechar: () => void
  children: ReactNode
}

export function Dialogo({ titulo, tipo = 'dialog', onFechar, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const idTitulo = useId()

  useEffect(() => {
    const d = ref.current
    if (!d || d.open) return
    d.showModal()
    // O autoFocus do React roda antes do showModal, com o <dialog> ainda fechado, e se perde; sem isto o foco
    // iria para "Fechar". O primeiro campo do corpo recebe o foco; sem campo, fica o padrão do navegador.
    d.querySelector<HTMLElement>('.dlg-body :is(input, select, textarea):not([disabled], [type=hidden])')?.focus()
  }, [])

  return (
    <dialog ref={ref} role={tipo} aria-labelledby={idTitulo} onClose={onFechar}>
      <div className="dlg-head">
        <h2 id={idTitulo} className="text-base font-semibold">{titulo}</h2>
        <button type="button" className="icon-btn" aria-label="Fechar" onClick={() => ref.current?.close()}>×</button>
      </div>
      <div className="dlg-body">{children}</div>
    </dialog>
  )
}

/** Pede confirmação antes de uma ação. "Cancelar" e Esc fecham sem fazer nada. */
export function Confirmar({ pergunta, acao, aoConfirmar, onFechar }: {
  pergunta: string
  acao: string
  aoConfirmar: () => void
  onFechar: () => void
}) {
  return (
    <Dialogo titulo={pergunta} tipo="alertdialog" onFechar={onFechar}>
      <div className="dlg-foot">
        <button type="button" className="btn" onClick={onFechar}>Cancelar</button>
        <button type="button" className="btn primary danger" onClick={aoConfirmar}>{acao}</button>
      </div>
    </Dialogo>
  )
}
