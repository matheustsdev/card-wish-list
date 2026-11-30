// Registrar a oferta de um vendedor para a carta (RF-13). O campo de quantidade é "Disponível" (D2), não "Quero".
import { type FormEvent, useState } from 'react'
import { useAcoes } from '../lib/dados/acoes.ts'
import { lerValor } from '../lib/formato.ts'
import type { Vendedor } from '../lib/modelo.ts'
import { Link } from './Navegacao.tsx'

export function FormOferta({ cartaId, vendedores, navegar }: { cartaId: string; vendedores: Vendedor[]; navegar: (para: string) => void }) {
  const acoes = useAcoes()
  const [vendedorId, setVendedorId] = useState(vendedores[0]?.vendedor_id ?? '')
  const [valor, setValor] = useState('')
  const [disponivel, setDisponivel] = useState('1')
  const [erro, setErro] = useState<string | null>(null)

  if (vendedores.length === 0) {
    return (
      <p className="muted">
        Ainda não há vendedores. <Link para="/vendedores" navegar={navegar} className="link-btn">Cadastre um vendedor</Link> para registrar ofertas.
      </p>
    )
  }

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const centavos = lerValor(valor)
    const quantidade = Number(disponivel)
    if (centavos === null) return setErro('Informe um valor válido, como 12,50.')
    if (!Number.isInteger(quantidade) || quantidade < 0) return setErro('Informe uma quantidade disponível, com 0 ou mais.')
    setErro(null)
    acoes.salvarOferta(cartaId, vendedorId, centavos, quantidade)
  }

  return (
    <form onSubmit={enviar} className="oferta-form">
      <label className="lab">
        Local
        <select className="field" value={vendedorId} onChange={(e) => setVendedorId(e.target.value)}>
          {vendedores.map((v) => <option key={v.vendedor_id} value={v.vendedor_id}>{v.nome}</option>)}
        </select>
      </label>
      <label className="lab">
        Valor (R$)
        <input className="field" type="text" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} aria-invalid={erro !== null} />
      </label>
      <label className="lab">
        Disponível
        <input className="field" type="number" min={0} step={1} value={disponivel} onChange={(e) => setDisponivel(e.target.value)} />
      </label>
      {erro && <p role="alert" style={{ color: 'var(--negative)' }}>{erro}</p>}
      <div className="dlg-foot">
        <button type="submit" className="btn primary">Salvar oferta</button>
      </div>
    </form>
  )
}
