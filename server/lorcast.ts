// Busca na API da Lorcast e conversão para o modelo de cartas (UT-48). A resposta externa é validada, nunca confiada.
import type { Carta } from '../src/lib/modelo.ts'

type CartaLorcast = {
  id?: unknown
  name?: unknown
  version?: unknown
  set?: { name?: unknown }
  collector_number?: unknown
  cost?: unknown
  ink?: unknown
  image_uris?: { digital?: { normal?: unknown } }
}

const texto = (v: unknown) => (typeof v === 'string' ? v : '')

function converter(c: CartaLorcast): Carta {
  const imagem = c.image_uris?.digital?.normal
  if (typeof c.id !== 'string' || typeof c.name !== 'string' || typeof imagem !== 'string') {
    throw new Error('carta fora do formato esperado')
  }
  return {
    carta_id: c.id,
    nome: c.name,
    versao: texto(c.version),
    colecao: texto(c.set?.name),
    numero: texto(c.collector_number),
    custo: typeof c.cost === 'number' ? c.cost : null,
    tinta: texto(c.ink),
    imagem_url: imagem,
  }
}

/** Lança erro quando a Lorcast falha ou responde fora do formato; a rota transforma isso em 502. */
export async function buscarNaLorcast(q: string): Promise<Carta[]> {
  // "Nome - Versão" é como as listas escrevem as cartas, mas a Lorcast lê " -Palavra" como exclusão e não acha nada.
  // Hífen dentro de palavra ("Fun-Loving") não é afetado.
  const termo = q.replace(/\s+-\s+/g, ' ')
  const r = await fetch(`https://api.lorcast.com/v0/cards/search?q=${encodeURIComponent(termo)}`)
  if (!r.ok) throw new Error(`lorcast respondeu ${r.status}`)
  const corpo = (await r.json()) as { results?: unknown }
  if (!Array.isArray(corpo.results)) throw new Error('lorcast sem lista de resultados')
  return corpo.results.map((c) => converter(c as CartaLorcast))
}
