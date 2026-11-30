// Destinos de uma carta: decks, listas e pacotes (RF-05). Na importação entram também "Novo deck" e "Nova lista".
import type { Dados } from './modelo.ts'

export type Opcao = { valor: string; nome: string }
export type Grupo = { rotulo: string; opcoes: Opcao[] }

/** Valores: `lista:<id>` (deck ou lista), `pacote:<id>`, `novo:deck` e `novo:lista`. */
export function gruposDestino(dados: Dados, importacao: boolean): Grupo[] {
  const listas = dados.listas.map((l) => ({ tipo: l.tipo === 'deck' ? 'Decks' : 'Listas', opcao: { valor: `lista:${l.lista_id}`, nome: l.nome } }))
  const grupos: Grupo[] = [
    ...(importacao ? [{ rotulo: 'Novo', opcoes: [{ valor: 'novo:deck', nome: 'Novo deck' }, { valor: 'novo:lista', nome: 'Nova lista' }] }] : []),
    { rotulo: 'Decks', opcoes: listas.filter((l) => l.tipo === 'Decks').map((l) => l.opcao) },
    { rotulo: 'Listas', opcoes: listas.filter((l) => l.tipo === 'Listas').map((l) => l.opcao) },
    ...(importacao ? [] : [{ rotulo: 'Pacotes', opcoes: dados.pacotes.map((p) => ({ valor: `pacote:${p.pacote_id}`, nome: p.nome })) }]),
  ]
  return grupos.filter((g) => g.opcoes.length > 0)
}

/** Diálogo a abrir pela tela. `destino` é o valor pré-selecionado. */
export type Abrir = { tipo: 'busca' | 'importar'; destino?: string }
