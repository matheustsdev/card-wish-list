// Catálogo simulado da busca (/api/cartas/busca), usado nos testes de tela e nos E2E.
// As cartas do seed e duas versões extras para gerar ambiguidade. As extras têm ids fictícios.
import type { Carta } from '../../src/lib/modelo.ts'
import { seed } from './seed.ts'

const CDN = 'https://cards.lorcast.io/card/digital/normal/'

export const extras: Carta[] = [
  { carta_id: 'crd_teste_elsa_snow_queen', nome: 'Elsa', versao: 'Snow Queen', colecao: 'The First Chapter', numero: '42', custo: 8, tinta: 'Amethyst', imagem_url: `${CDN}crd_teste_elsa_snow_queen.avif` },
  { carta_id: 'crd_teste_moana', nome: 'Moana', versao: 'Of Motunui', colecao: 'The First Chapter', numero: '117', custo: 5, tinta: 'Ruby', imagem_url: `${CDN}crd_teste_moana.avif` },
]

export const catalogo: Carta[] = [...seed.cartas, ...extras]

const normalizar = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim()

/** Todas as palavras da consulta aparecem em "nome versao". */
export function buscarNoCatalogo(q: string): Carta[] {
  const palavras = normalizar(q).split(' ').filter(Boolean)
  if (!palavras.length) return []
  return catalogo.filter((c) => {
    const texto = normalizar(`${c.nome} ${c.versao}`)
    return palavras.every((p) => texto.split(' ').includes(p))
  })
}
