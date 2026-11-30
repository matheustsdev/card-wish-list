// Criar ou editar um vendedor (RF-12). Frete padrão vazio fica sem valor ("—" na tela). Apagar cita o que some junto.
import { type FormEvent, useState } from 'react'
import { useAcoes } from '../lib/dados/acoes.ts'
import { lerValor, plural, valorDeCampo } from '../lib/formato.ts'
import type { Dados, Vendedor } from '../lib/modelo.ts'
import { Confirmar, Dialogo } from './Dialogo.tsx'

type Props = { dados: Dados; vendedor: Vendedor | null; onFechar: () => void }

export function DialogoVendedor({ dados, vendedor, onFechar }: Props) {
  const acoes = useAcoes()
  const [nome, setNome] = useState(vendedor?.nome ?? '')
  const [frete, setFrete] = useState(valorDeCampo(vendedor?.frete_padrao_centavos ?? null))
  const [erro, setErro] = useState<string | null>(null)
  const [confirmando, setConfirmando] = useState(false)

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const limpo = nome.trim()
    if (!limpo) return
    const vazio = frete.trim() === ''
    const centavos = vazio ? null : lerValor(frete)
    if (!vazio && centavos === null) return setErro('Informe um valor válido, como 12,50.')
    acoes.salvarVendedor(vendedor, limpo, centavos)
    onFechar()
  }

  const ofertas = vendedor ? dados.ofertas.filter((o) => o.vendedor_id === vendedor.vendedor_id).length : 0
  const fretes = vendedor ? dados.pacote_fretes.filter((f) => f.vendedor_id === vendedor.vendedor_id).length : 0
  const consequencia = `${plural(ofertas, 'oferta', 'ofertas')} ${ofertas === 1 ? 'some' : 'somem'}${fretes ? ` e ${plural(fretes, 'frete de pacote', 'fretes de pacote')} também` : ''}`

  return (
    <Dialogo titulo={vendedor ? 'Editar vendedor' : 'Novo vendedor'} onFechar={onFechar}>
      <form onSubmit={enviar}>
        <label className="lab">
          Nome
          <input className="field" name="nome" required autoFocus value={nome} onChange={(e) => setNome(e.target.value)} />
        </label>
        <label className="lab">
          Frete padrão (R$)
          <input className="field" type="text" inputMode="decimal" value={frete} onChange={(e) => setFrete(e.target.value)} />
        </label>
        {erro && <p role="alert" style={{ color: 'var(--negative)' }}>{erro}</p>}
        <div className="dlg-foot">
          {vendedor && (
            <button type="button" className="btn text danger" style={{ marginRight: 'auto' }} onClick={() => setConfirmando(true)}>
              Apagar vendedor
            </button>
          )}
          <button type="submit" className="btn primary">Salvar</button>
        </div>
      </form>

      {confirmando && vendedor && (
        <Confirmar
          pergunta={`Apagar ${vendedor.nome}? ${consequencia}.`}
          acao="Apagar"
          aoConfirmar={() => { acoes.apagarVendedor(vendedor); onFechar() }}
          onFechar={() => setConfirmando(false)}
        />
      )}
    </Dialogo>
  )
}
