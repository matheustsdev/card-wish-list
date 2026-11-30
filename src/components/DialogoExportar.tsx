// Gerar imagem de um deck ou lista (RF-23 a RF-25a): colunas de 2 a 12, prévia em <canvas>, baixar ou copiar o PNG.
import { useEffect, useRef, useState } from 'react'
import { useAviso } from '../lib/avisoContexto.ts'
import { carregarImagens, desenhar, paraPng } from '../lib/exportar/desenhar.ts'
import { ajustarColunas, calcularLayout, COLUNAS } from '../lib/exportar/layout.ts'
import { nomeCompleto } from '../lib/formato.ts'
import type { Dados, Lista } from '../lib/modelo.ts'
import { Dialogo } from './Dialogo.tsx'

type Props = { dados: Dados; lista: Lista; onFechar: () => void }

export function DialogoExportar({ dados, lista, onFechar }: Props) {
  const avisar = useAviso()
  const canvas = useRef<HTMLCanvasElement>(null)
  const pronto = useRef<Promise<void>>(Promise.resolve())
  const [colunas, setColunas] = useState<number>(COLUNAS.inicial)
  const itens = dados.itens
    .filter((i) => i.lista_id === lista.lista_id)
    .flatMap((i) => {
      const carta = dados.cartas.find((c) => c.carta_id === i.carta_id)
      return carta ? [{ carta, quantidade: i.quantidade }] : []
    })
  // As imagens carregam uma vez, ao abrir; mudar as colunas só redesenha.
  const [imagens] = useState(() => carregarImagens(itens.map((i) => i.carta.imagem_url)))
  const quantidades = itens.map((i) => i.quantidade).join(',')

  useEffect(() => {
    const alvo = canvas.current
    if (!alvo) return
    const layout = calcularLayout({ colunas, quantidades: quantidades ? quantidades.split(',').map(Number) : [] })
    alvo.width = layout.largura // o tamanho acompanha as colunas na hora; o desenho entra quando as imagens chegam
    alvo.height = layout.altura
    const controle = new AbortController()
    pronto.current = imagens.then((imgs) => { if (!controle.signal.aborted) desenhar(alvo, layout, imgs) })
    return () => controle.abort()
  }, [colunas, quantidades, imagens])

  const png = async () => {
    await pronto.current
    if (!canvas.current) throw new Error('sem prévia')
    return paraPng(canvas.current)
  }

  const baixar = async () => {
    try {
      const url = URL.createObjectURL(await png())
      const a = document.createElement('a')
      a.href = url
      a.download = `${lista.nome}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      avisar('Não foi possível gerar a imagem. Tente de novo.')
    }
  }

  // O ClipboardItem recebe a Promise do PNG ainda dentro do clique, como o Safari exige.
  const copiar = () => {
    const falhou = () => avisar('Não foi possível copiar a imagem. Use "Baixar PNG".')
    try {
      navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]).then(() => avisar('Imagem copiada'), falhou)
    } catch {
      falhou()
    }
  }

  const descricao = itens.map((i) => `${i.quantidade}x ${nomeCompleto(i.carta)}`).join(', ')

  return (
    <Dialogo titulo="Gerar imagem" onFechar={onFechar}>
      <div className="cols" role="group" aria-label="Colunas da grade">
        Colunas:
        <button type="button" aria-label="Menos colunas" disabled={colunas <= COLUNAS.min} onClick={() => setColunas((c) => ajustarColunas(c, -1))}>−</button>
        {/* <span>, não <output>: <output> tem papel "status" e competiria com os avisos */}
        <span className="cols-n">{colunas}</span>
        <button type="button" aria-label="Mais colunas" disabled={colunas >= COLUNAS.max} onClick={() => setColunas((c) => ajustarColunas(c, 1))}>+</button>
      </div>
      <canvas
        ref={canvas}
        role="img"
        aria-label={`Prévia da imagem: ${descricao || 'lista vazia'}`}
        style={{ width: '100%', height: 'auto', borderRadius: 10, display: 'block' }}
      />
      <div className="export-actions">
        <button type="button" className="btn primary" onClick={baixar}>Baixar PNG</button>
        <button type="button" className="btn" onClick={copiar}>Copiar imagem</button>
      </div>
    </Dialogo>
  )
}
