// Fila de gravação otimista (Tarefa 04).
// Contrato: criarFila(enviar) devolve { adicionar(ops, { desfazer?, refazer? }?), aguardar(), erro(), tentarDeNovo() }.
// Na falha, a fila chama desfazer (a tela volta ao valor salvo). Na nova tentativa, chama refazer e reenvia.
import { describe, expect, it, vi } from 'vitest'
import { ids } from '../../../../e2e/fixtures/seed.ts'
import type { Operacao } from '../../modelo.ts'
import { criarFila } from '../fila.ts'

/** Envio controlado pelo teste: cada chamada fica pendente até `responder`. */
function envioControlado() {
  const chamadas: { ops: Operacao[]; ok: () => void; falha: (e: Error) => void }[] = []
  let emVoo = 0
  let maximoEmVoo = 0
  const enviar = (ops: Operacao[]) => new Promise<void>((ok, falha) => {
    emVoo += 1
    maximoEmVoo = Math.max(maximoEmVoo, emVoo)
    chamadas.push({ ops, ok: () => { emVoo -= 1; ok() }, falha: (e) => { emVoo -= 1; falha(e) } })
  })
  const proxima = async () => { await vi.waitFor(() => { if (!chamadas.length) throw new Error('nada enviado') }); return chamadas.shift()! }
  return { enviar, chamadas, proxima, maximo: () => maximoEmVoo }
}

const obtidas = (n: number): Operacao => ({ tipo: 'upsert', tabela: 'itens', linha: { lista_id: 'rubi', carta_id: ids.maui, quantidade: 3, obtidas: n } })
const outraLinha: Operacao = { tipo: 'upsert', tabela: 'itens', linha: { lista_id: 'rubi', carta_id: ids.elsa, quantidade: 1, obtidas: 1 } }

// UT-41
describe('UT-41 Fila de gravação', () => {
  it('envia um lote por vez, na ordem', async () => {
    const e = envioControlado()
    const fila = criarFila(e.enviar)
    fila.adicionar([obtidas(1)])
    fila.adicionar([outraLinha])
    const primeira = await e.proxima()
    expect(e.chamadas).toHaveLength(0)
    primeira.ok()
    const segunda = await e.proxima()
    segunda.ok()
    await fila.aguardar()
    expect([primeira.ops, segunda.ops, e.maximo()]).toEqual([[obtidas(1)], [outraLinha], 1])
  })

  it('une alterações seguidas da mesma linha na última', async () => {
    const e = envioControlado()
    const fila = criarFila(e.enviar)
    fila.adicionar([obtidas(1)])
    const primeira = await e.proxima()
    fila.adicionar([obtidas(2)])
    fila.adicionar([obtidas(3)])
    fila.adicionar([obtidas(0)])
    primeira.ok()
    const segunda = await e.proxima()
    segunda.ok()
    await fila.aguardar()
    expect(segunda.ops).toEqual([obtidas(0)])
  })

  it('não une alterações de linhas diferentes', async () => {
    const e = envioControlado()
    const fila = criarFila(e.enviar)
    fila.adicionar([obtidas(1)])
    const primeira = await e.proxima()
    fila.adicionar([obtidas(2)])
    fila.adicionar([outraLinha])
    primeira.ok()
    const enviadas: Operacao[] = []
    while (enviadas.length < 2) { const c = await e.proxima(); enviadas.push(...c.ops); c.ok() }
    await fila.aguardar()
    expect(enviadas).toEqual([obtidas(2), outraLinha])
  })
})

// UT-42
describe('UT-42 Falha de gravação', () => {
  it('desfaz a alteração otimista', async () => {
    const e = envioControlado()
    const fila = criarFila(e.enviar)
    const desfazer = vi.fn()
    fila.adicionar([obtidas(1)], { desfazer })
    ;(await e.proxima()).falha(new Error('503'))
    await fila.aguardar()
    expect(desfazer).toHaveBeenCalledTimes(1)
  })

  it('expõe o erro', async () => {
    const e = envioControlado()
    const fila = criarFila(e.enviar)
    fila.adicionar([obtidas(1)])
    ;(await e.proxima()).falha(new Error('503'))
    await fila.aguardar()
    expect(fila.erro()).toBeInstanceOf(Error)
  })

  it('não descarta os lotes seguintes: eles esperam a nova tentativa', async () => {
    const e = envioControlado()
    const fila = criarFila(e.enviar)
    const refazer = vi.fn()
    fila.adicionar([obtidas(1)], { refazer })
    const primeira = await e.proxima()
    fila.adicionar([outraLinha])
    primeira.falha(new Error('503'))
    await fila.aguardar()
    expect(e.chamadas).toHaveLength(0)
    const nova = fila.tentarDeNovo()
    const reenvio = await e.proxima()
    reenvio.ok()
    const seguinte = await e.proxima()
    seguinte.ok()
    await nova
    await fila.aguardar()
    expect([reenvio.ops, seguinte.ops, fila.erro(), refazer.mock.calls.length]).toEqual([[obtidas(1)], [outraLinha], null, 1])
  })
})
