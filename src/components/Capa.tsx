// Imagem da primeira carta da lista, como capa da linha ou do cabeçalho.
import { cartaDe } from '../lib/calc/index.ts'
import type { Dados } from '../lib/modelo.ts'

export function Capa({ dados, listaId, classe }: { dados: Dados; listaId: string; classe: string }) {
  const primeira = dados.itens.find((i) => i.lista_id === listaId)
  const carta = primeira && cartaDe(dados, primeira.carta_id)
  return carta
    ? <img className={classe} src={carta.imagem_url} alt="" loading="lazy" />
    : <span className={classe} />
}
