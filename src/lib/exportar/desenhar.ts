// Desenha o layout no <canvas>: degradê do protótipo, cartas e etiqueta preta "4x". As imagens vêm por /api/imagem,
// no mesmo domínio, para o canvas não ficar "sujo" e poder gerar o PNG (RNF-02).
import type { Layout } from './layout.ts'

export const urlDaImagem = (original: string) => `/api/imagem?url=${encodeURIComponent(original)}`

/** Carrega todas as imagens. Uma que falhe vira null e sai como um retângulo preto, sem travar a exportação. */
export const carregarImagens = (urls: string[]) => Promise.all(urls.map(async (url) => {
  const img = new Image()
  img.src = urlDaImagem(url)
  try {
    await img.decode()
    return img
  } catch {
    return null
  }
}))

export function desenhar(canvas: HTMLCanvasElement, layout: Layout, imagens: (HTMLImageElement | null)[]) {
  canvas.width = layout.largura
  canvas.height = layout.altura
  const ctx = canvas.getContext('2d')
  if (!ctx) return // jsdom: sem canvas real

  const fundo = ctx.createLinearGradient(0, 0, layout.largura, layout.altura)
  fundo.addColorStop(0, '#e8831f')
  fundo.addColorStop(0.5, '#b98a5e')
  fundo.addColorStop(1, '#6f8a93')
  ctx.fillStyle = fundo
  ctx.fillRect(0, 0, layout.largura, layout.altura)

  layout.cartas.forEach((c, n) => {
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(c.x, c.y, c.largura, c.altura, layout.raio)
    ctx.clip()
    ctx.fillStyle = '#000'
    ctx.fillRect(c.x, c.y, c.largura, c.altura)
    const img = imagens[n]
    if (img) ctx.drawImage(img, c.x, c.y, c.largura, c.altura)
    const e = c.etiqueta
    ctx.beginPath()
    ctx.roundRect(e.x, e.y, e.largura, e.altura, [0, 0, 0, layout.raio])
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.font = `700 ${e.fonte}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(e.texto, e.x + e.largura / 2, e.y + e.altura / 2)
    ctx.restore()
  })
}

/** O PNG sai do próprio canvas da prévia: o arquivo é igual à prévia por construção (RF-25). */
export const paraPng = (canvas: HTMLCanvasElement) => new Promise<Blob>((ok, falha) => {
  canvas.toBlob((b) => (b ? ok(b) : falha(new Error('canvas sem imagem'))), 'image/png')
})
